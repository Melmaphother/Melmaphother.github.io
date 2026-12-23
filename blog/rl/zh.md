---
title: "LLM 时代强化学习算法的进化：从 PPO 到 Scaling GRPO"
date: "2025-11-01"
cover: ./images/1.png
summary: "梳理 PPO 到 Scaling GRPO 的演进，比较优势估计、重要性采样与训练稳定性。"
keywords: [PPO, GRPO, DAPO, GSPO, Scaling GRPO]
---

**前言**

随着 **DeepSeek-V3.2** 的发布，其 High-Compute 版本 (Speciale) 在 IOI 2025 和 IMO 2025 中展现了统治级的推理能力。技术报告指出，这种能力的飞跃核心驱动力之一是 **Scaling Reinforcement Learning**。

在 LLM Post-training 的演进史中，算法的选择并非随意，而是在**“计算效率”**、**“显存开销”**与**“数学严谨”**之间的权衡。本文不考虑 LLM 具体的架构，聚焦于 **PPO、GRPO、DAPO、GSPO、Scaling GRPO** 这五个核心算法的变迁，剖析它们如何在 **Online RL** 场景下解决探索与利用的难题。

*注：本文暂不讨论 DPO、Rejection Sampling 等离线算法。虽然它们在对齐阶段效率很高，但在激发模型推理能力和探索未知解空间方面，Online RL 具有难以替代的“自我演化”属性。*

## Notation

为了保证下文数学推导的严谨性，我们将所有定义统一置于 **LLM 自回归生成** 的语境下。

- $q$ **(Prompt)**：输入的提示词，从分布 $P(Q)$ 中采样。
- $o$ **(Output)**：模型生成的完整回答序列，长度为 $T$。$o = [o_1, o_2, ..., o_T]$。
- $o_t$ **(Token)**：在时间步 $t$ 生成的 Token，属于词表 $\mathcal{V}$。
- $o_{<t}$ **(History)**：在时间步 $t$ 之前的上下文（包含 $q$ 和已生成的 $o_{1 \dots t-1}$）。
- $\pi_\theta(o_t | q, o_{<t})$：当前正在优化的策略网络 (Policy Model)。
- $\pi_{old}$ **(Old Policy)**：在采样阶段（Rollout）使用的旧策略网络，用于生成数据。
- $\pi_{ref}$ **(Reference Policy)**：参考策略（通常是 SFT 模型），用于计算 KL 散度以防止模型崩坏。

## 第一章：PPO —— 经典 Actor-Critic

*(The Era of Value Modeling)*

PPO (Proximal Policy Optimization) 是深度强化学习的标杆。在 LLM 早期（如 GPT-4 RLHF）是绝对的主流，但也因其复杂的“双塔”结构（Actor + Critic）而显得笨重。

### 1.1 核心算法形式化

PPO 的核心思想是在优化策略的同时，利用 `clip` 操作限制新旧策略的差异，防止参数更新步长过大导致训练塌陷。

目标函数 $\mathcal{J}_{PPO}(\theta)$：

$$
\mathcal{J}_{PPO}(\theta) = \mathbb{E}_{(q, o) \sim \pi_{old}} \left[ \sum_{t=1}^T \min \left(  \rho_t(\theta) \hat{A}_t,  \text{clip}(\rho_t(\theta), 1-\epsilon, 1+\epsilon) \hat{A}_t  \right) \right]
$$

这里涉及两个核心概念：

1. **重要性采样比率 (Importance Sampling Ratio)** $\rho_t$：

   $$
   \rho_t(\theta) = \frac{\pi_\theta(o_t | q, o_{<t})}{\pi_{old}(o_t | q, o_{<t})}
   $$

2. **优势函数 (Advantage)** $\hat{A}_t$：

   $$
   \hat{A}_t = Q(s_t, a_t) - V(s_t)
   $$

   - $Q(s_t, o_t)$ **(Action Value)**：表示在状态 $s_t$ 采取动作 $o_t$ 后，预期未来能拿到的总回报。
   - $V(s_t)$ **(State Value)**：表示在状态 $s_t$ 下（还不知道动作是什么），预期未来能拿到的总回报。
   - **含义**：$Q$ 是具体动作的价值，$V$ 是平均价值。$Q - V$ 就是这个动作比平均水平好多少。
   - **注意**：在 PPO 的实际实现中，我们**并不**直接训练一个 $Q$ 网络，而是利用 $V$ 网络和实际发生的奖励 $r$ 来估计 $Q$（即 $Q \approx r_t + \gamma V_{t+1}$），从而计算优势 $\hat{A}$。

### 1.2 Reward、Value 和 Advantage 的计算细节

- **Reward** $r_t$

  $r_t$ **的分配**： 通常只有在生成结束符 (EOS) 时，Reward Model 才会给出分数。为了防止模型输出乱码，每一步通常会扣除微小的 KL 惩罚。

  $$
  r_t = \begin{cases}   -\beta \log \frac{\pi_\theta(o_t)}{\pi_{ref}(o_t)} & t < T \\  \text{Reward}(q, o) - \beta \log \frac{\pi_\theta(o_t)}{\pi_{ref}(o_t)} & t = T \text{ (主奖励)}  \end{cases}
  $$

- **Value** $V(s_t)$

  Critic 网络 $V_\phi$ 需要对每一个 token 位置进行预测，表示**“站在当前** $t$ **时刻，虽然还不知道后续的动作是什么，但是预测这个序列最终能拿多少分（期望回报），也可以理解为平均水平”**。

  $$
  V(s_t) = \begin{cases}   V_\phi(o_t) & t \leq  T \\  0 & t = T + 1  \end{cases}
  $$

  其中序列结束后的状态价值定义为 **0**。这是递归计算的边界条件。

- **TD Error** $\delta_t$

  全称 Temporal Difference Error (时间差分误差)，按道理有了 $r_t$ 和 $V(s_t)$，我们就可以计算 Advantage 了，根据优势函数的广义定义 $\hat{A}_t = Q(s_t, a_t) - V(s_t)$，定义 TD Error $\delta_t$ 为：

  $$
  \delta_t = r_t + \gamma V(s_{t+1}) - V(s_t)
  $$

  其中 $\gamma$ 为 Discount Factor (折扣因子)，范围 $[0, 1]$。它决定了模型看多远。$\gamma=0.99$ 表示模型非常在意未来的收益；$\gamma=0$ 表示模型只在乎眼前的奖励（目光短浅）。

- **GAE (Generalized Advantage Estimation)**

  为了平衡 **Bias (偏差)** 和 **Variance (方差)**，PPO 不直接使用单步的 TD Error ($\delta_t$) 作为优势，而是使用它的**指数加权平均**。

  GAE 本质上是多步 TD Error 的指数加权求和。

  $$
  \hat{A}_t = \sum_{k=0}^{\infty} (\gamma \lambda)^k \delta_{t+k} = \delta_t + (\gamma \lambda)\delta_{t+1} + (\gamma \lambda)^2\delta_{t+2} + \dots
  $$

  *其中 $\delta_t = r_t + \gamma V(s_{t+1}) - V(s_t)$*

  观察 $\hat{A}_t$ 的展开式，如果我们提取出第二项后的公因式 $(\gamma \lambda)$，剩下的部分恰好就是 $\hat{A}_{t+1}$：

  $$
  \hat{A}_t = \delta_t + (\gamma \lambda) \underbrace{\left[ \delta_{t+1} + (\gamma \lambda)\delta_{t+2} + (\gamma \lambda)^2\delta_{t+3} + \dots \right]}_{\text{这正是下一时刻的优势 } \hat{A}_{t+1}}
  $$

  因此，我们可以得到高效的**递归公式**：

  $$
  \hat{A}_t = \delta_t + (\gamma \lambda) \hat{A}_{t+1}
  $$

  > 代码实现技巧：
  >
  > 正因为 $\hat{A}_t$ 依赖于 $\hat{A}_{t+1}$，所以在代码实现中我们通常采用倒序循环（从最后一步 $T$ 往前算到 $0$），这样可以将 $O(T^2)$ 的嵌套求和复杂度降低为 $O(T)$ 的线性复杂度。

**Q1为什么要用 GAE？**

如果只用 $\delta_t$ (即 $\lambda=0$)，优势值的计算完全依赖于下一时刻的 $V$ 值估计。在训练初期 Critic 很不准时，会导致极大的 Bias。GAE 通过引入 $\lambda$ 融合了多步的真实奖励，减少了对 Critic 单步预测的过度依赖。

**Q2: 参数 $\lambda$ (Lambda) 什么含义？**

范围 $[0, 1]$，用于调节对 Critic 和 真实回报 的信任程度：

- $\lambda = 0$ (High Bias, Low Variance)：

  $\hat{A}_t = \delta_t$。只看这一步。方差极小，但偏差大（高度依赖 Critic 的准确性）。

- $\lambda = 1$ (No Bias, High Variance)：

  $\hat{A}_t = \sum \gamma^k r - V_t$。看直到结束的所有奖励。无偏差，但方差大（受随机采样和环境噪声影响严重）。

- $\lambda \approx 0.95$ (折中)：

  既利用了多步奖励校正偏差，又平滑了随机性带来的方差。

#### Toy Example：手算 GAE

假设序列长度 $T=3$，折扣因子 $\gamma=1, \lambda=1$。 场景：模型做一道数学题。

- **Step 1**：写了“解：”，$r_1=0$。Critic 预测 $V(s_1)=0.5$（觉得有一半概率做对）。
- **Step 2**：写了关键公式，$r_2=0$。Critic 预测 $V(s_2)=0.9$（觉得这把稳了）。
- **Step 3**：计算错误，$r_3=-1$（做错了，倒扣分）。$V(s_4)=0$（结束状态价值为0）。

**计算过程（倒序计算）：**

1. **Step 3**： $\delta_3 = r_3 + V(s_4) - V(s_3) = -1 + 0 - 0.9 = -1.9$。 $\hat{A}_3 = \delta_3 = -1.9$。 *(解读：结果比预想的 0.9 差了 1.9 分，巨大惩罚)*
2. **Step 2**： $\delta_2 = r_2 + V(s_3) - V(s_2) = 0 + 0.9 - 0.5 = +0.4$。 $\hat{A}_2 = \delta_2 + \hat{A}_3 = 0.4 - 1.9 = -1.5$。 *(解读：虽然 Step 2 让 Value 提升了（0.5->0.9），被认为是一步好棋（*$\delta_2 > 0$*），但因为最终结果太差，这一步依然要背锅，优势为负)*
3. **Step 1**： $\delta_1 = r_1 + V(s_2) - V(s_1) = 0 + 0.9 - 0.5 = +0.4$。 $\hat{A}_1 = \delta_1 + \hat{A}_2 = 0.4 - 1.5 = -1.1$。 *(解读：虽然 Step 1 也是正向 TD Error，但由于后续链路的崩盘，它最终也被判定为负优势)*

### 1.3 关于 PPO 的四个追问

**Q1: 为什么要使用重要性采样 (**$\rho_t$**)？**

- **数学本质**：我们的目标是优化当前策略 $\pi_\theta$ 的期望收益 $\mathbb{E}_{\pi_\theta}[R]$。计算梯度需要从 $\pi_\theta$ 中采样数据。
- **工程困境**：在 On-Policy RL 中，采样很慢。为了提高效率，我们用旧策略 $\pi_{old}$ 采一批数据，然后用这批数据更新 $\pi_\theta$ 多次（Multi-epoch Update）。
- **修正**：此时数据分布不再匹配 ($\pi_{old} \neq \pi_\theta$)。$\rho_t$ 就是一个修正系数（权重），它告诉梯度：“这个样本在 $\pi_{old}$ 里很常见，但在 $\pi_\theta$ 里很罕见，所以它的 Loss 权重应该调低/调高”。

**Q2: “未来”和“未来得分的预期”怎么理解？**

- **未来**：它是**确定性的历史事实**。指从当前时刻 $t$ 开始，一直走到结束，实际拿到的所有奖励之和。
- **未来得分的预期 (Value** $V(s_t)$**)**：它是 **Critic 的主观判断**。指 Critic 站在时刻 $t$，根据过往经验“掐指一算”，觉得平均能拿多少分。
- PPO 的训练过程，就是不断用“真实发生的未来”去打脸 Critic 的“预期”，迫使 Critic 修正预测，同时迫使 Actor 选择那些让 Critic “惊喜”（结果优于预期）的动作。

**Q3: 公式里是** $r_t$ **还是** $r_{t+1}$**？下标怎么理解？**

- 在 Sutton 的经典 RL 教科书中，通常写 $R_{t+1}$，强调“动作 $a_t$ 执行后，环境在下一刻反馈奖励”。
- 但在 LLM 代码实现（如 TRL）和 DeepSeek 论文中，通常标记为 $r_t$。
- **工程视角**：这纯粹是为了**数组下标对齐**。$r_t$ 表示“生成 token $o_t$ 这一步所获得的奖励”。只要逻辑一致，下标 $t$ 还是 $t+1$ 不影响算法本质。

**Q4: 为什么一定要建模** $V$**？为什么不能只用 Reward Model 对每个 token 打分直接作为优势？**

- **Reward Model 的局限**：目前的 RM 通常只能给“完整句子”打分，很难给“半句话”打分（Sparse Reward）。
- **方差困境：即使 RM 能给每一步打分，如果只用 RM 分数（比如 100 分），模型不知道这 100 分是因为题目简单（平均大家都拿 99），还是因为自己发挥好。
- Baseline 的作用**：$V(s)$ 提供了一个 **锚点**。优势 $A = r - V$。
  - $V=99, r=100 \implies A=+1$（表现平平）。
  - $V=50, r=100 \implies A=+50$（超常发挥）。
- **结论**：Critic 是去噪的关键。它过滤掉了环境本身的难易度波动，让模型专注于学习**策略本身的优劣**。

**Q5: 为什么公式里要有 `clip` 和 `min`？**

- **直观理解：** PPO (Proximal Policy Optimization) 的精髓在于**近端约束**。我们允许策略更新，但必须把新旧策略的差异限制在“安全范围”内，防止策略震荡。

- 当优势 $\hat{A} > 0$ 时（这是个好动作）：我们希望 $\pi_\theta(o_t)$ 变大。

  如果 $\rho_t$ 还没涨到 $1+\epsilon$，min 会选择 $\rho_t \hat{A}$，鼓励它继续涨。

  如果 $\rho_t$ 已经涨破了 $1+\epsilon$（比如变成了 1.5），clip 会把它强行按在 $1+\epsilon$。此时 min 选择的是截断后的值（常数）。

- 当优势 $\hat{A} < 0$ 时（这是个坏动作）：我们希望 $\pi_\theta(o_t)$ 变小。

  如果 $\rho_t$ 还没跌到 $1-\epsilon$，min 会选择 $\rho_t \hat{A}$，鼓励它继续跌。

  如果 $\rho_t$ 已经跌破了 $1-\epsilon$（比如变成了 0.5），clip 会把它托在 $1-\epsilon$。注意，因为 $\hat{A}$ 是负数，min 在此时会选择数值更小的项（即截断项）。

## 第二章：GRPO —— 甩掉 Critic

*(DeepSeek-Math / DeepSeek-R1)*

Critic 虽然好，但它通常与 Policy 网络一样大。在 70B 参数 BF16 格式的模型上，为了一个标量预测值，要多维护 140GB 的显存，这在 Scaling 阶段是不可接受的。

DeepSeek 提出的 **GRPO (Group Relative Policy Optimization)**，其核心贡献在于证明了：**对于推理任务，Baseline 不需要网络预测，用统计学估计就够了。**

### 2.1 第一阶段：DeepSeek-Math 时代的 GRPO

GRPO 不再训练 $V(s)$，而是通过**组内采样**来构建 Baseline。

**算法形式化**： 对于同一个 Prompt $q$，从 $\pi_{old}$ 中采样 $G$ 个输出 $\{o_1, o_2, ..., o_G\}$。目标函数如下：

$$
\begin{aligned} \mathcal{J}_{GRPO}(\theta) = &\mathbb{E}_{q \sim P(Q), \{o_i\}_{i=1}^G \sim \pi_{old}} \\ &\left[ \frac{1}{G} \sum_{i=1}^G \frac{1}{|o_i|} \sum_{t=1}^{|o_i|} \left(  \min \left(  \rho_{i,t}(\theta) \hat{A}_{i,t},  \text{clip}(\rho_{i,t}(\theta), 1-\epsilon, 1+\epsilon)\hat{A}_{i,t}  \right)  - \beta \mathbb{D}_{KL}(\pi_\theta || \pi_{ref})  \right) \right] \end{aligned}
$$

这里有三个核心细节：

1. **重要性采样比率** $\rho_{i,t}(\theta)$： 与 PPO 类似，但针对组内每个样本 $i$ 的每个 token $t$ 计算。

   $$
   \rho_{i,t}(\theta) = \frac{\pi_\theta(o_{i,t} | q, o_{i,<t})}{\pi_{old}(o_{i,t} | q, o_{i,<t})}
   $$

2. **优势函数** $\hat{A}_{i,t}$： 使用组内奖励的均值作为 Baseline。对于同一个样本 $i$ 中的所有 token $t$，优势是共享的：

   $$
   \hat{A}_{i,t} = \frac{R_i - \text{mean}(\{R_1, \dots, R_G\})}{\text{std}(\{R_1, \dots, R_G\}) + \epsilon}
   $$

3. **KL 散度** $\mathbb{D}_{KL}$： DeepSeek-Math 采用了一种基于重要性采样的 **无偏估计器**（K3 估计的修正版）：

   $$
   \mathbb{D}_{KL}(\pi_\theta || \pi_{ref}) = \frac{\pi_{ref}(o_{i,t}|q, o_{i,<t})}{\pi_{\theta}(o_{i,t}|q, o_{i,<t})} - \log \frac{\pi_{ref}(o_{i,t}|q, o_{i,<t})}{\pi_{\theta}(o_{i,t}|q, o_{i,<t})} - 1
   $$

   *注：这个 KL 项是作为正则项直接减在 Loss 里的，而不是像 PPO 那样扣在 Reward 里。*

**DeepSeek-Math 的关键结论 (The Nature of RL)**： DeepSeek-Math 论文通过实验揭示了一个极其重要的现象：

> **RL 显著提升了 Maj@K (多路投票准确率)，但并未显著提升 Pass@K (单次通过率)。**

这时候的 DeepSeek 认为，强化学习主要是让模型的**输出分布更加 robust**（虽然这个词好像也不是这个意思），将正确答案从 Top-K 的候选池中“捞”到了 Top-1，而并没有本质上增强模型原本不具备的**基础能力**。

### 2.2 第二阶段：DeepSeek-R1 时代的 GRPO

但是 DeepSeek 在 **DeepSeek-R1** 中迈出了更大的一步。既然 RL 能提升鲁棒性，那么如果奖励信号足够客观且解空间足够大，RL 能否**激发**模型涌现出新的能力？

在 **DeepSeek-R1-Zero** 的实验中，算法依然是 GRPO，但结论被刷新了：

- **不仅是鲁棒性，更是能力的涌现**：在没有 SFT 数据冷启动的情况下，纯 RL 训练（DeepSeek-R1-Zero）不仅提升了准确率，还让模型自发学会了 **Self-Verification** 和 **Backtracking**。
- **Aha Moment**：模型在输出中出现了拟人化的顿悟时刻（"Wait, I made a mistake..."）。这证明了在 RLVR (RL with Verifiable Rewards) 场景下，GRPO 配合 Group Exploration，足以支撑模型在庞大的搜索空间中，自行演化出复杂的思维链 (Chain of Thought)。

### 2.3 关于 GRPO 的两个追问

**Q1: GRPO 的优势函数** $\hat{A}_{i,t}$ **为什么是对所有 token 共享的？有什么好处和缺陷？**

- **共享机制**：在 GRPO 中，优势 $\hat{A}_{i,t}$ 来源于整个序列的最终 Reward $R_i$。这意味着，对于同一个回答 $o_i$ 中的所有 token（无论它是关键推理步骤，还是连接词），它们获得的优势值完全相同。
- **好处：极大地降低了计算复杂度。不需要 Critic 网络对每一步进行打分，省去了 Critic 的训练和推理开销，显存减半。
- **缺陷**：**信用分配模糊**。
  - 如果一个回答最终是错的（$R_i$ 低），那么其中可能包含的几步正确的推理也会被“株连九族”，受到惩罚。
  - 如果一个回答最终是对的，其中包含的废话也会被奖励。
  - *补救*：GRPO 依赖于**大规模采样**和**多步更新**来平滑这种噪声。只要样本量够大，关键步骤出现的频率和相关性会更高，从而被模型学到。

**Q2: KL 散度采用了 K3 估计形式，为什么不使用 K1 和 K2？**

- **K1 估计器** ($\log \frac{\pi_\theta}{\pi_{ref}}$)：
    **无偏但方差大**。这是 KL 散度的朴素定义。虽然无偏，但在比率小于 1 时值为负，且梯度方差极大，容易导致训练不稳定。

- **K2 估计器** ($\frac{1}{2}(\log \frac{\pi_\theta}{\pi_{ref}})^2$)：
    **低方差但有偏**。这是基于 $f$-散度近似的二次形式（恒为正）。虽然显著降低了方差，但引入了偏差，仅在 $\pi_\theta$ 和 $\pi_{ref}$ 非常接近时才近似成立。

- **K3 估计器** ($\frac{\pi_{ref}}{\pi_{\theta}} - \log \frac{\pi_{ref}}{\pi_{\theta}} - 1$)：
    **无偏且低方差（最佳选择）**。
    它在 K1 的基础上加入了一个期望为 0 的项 $(\frac{\pi_{ref}}{\pi_{\theta}} - 1)$。这既消除了 K2 的偏差，又利用负相关性抵消了 K1 的高方差，保证了恒正性 $(x - 1 - \log x \geq 0)$。

## 第三章：DAPO —— 业界复现

*(ByteDance / Tsinghua AIR)*

GRPO 虽然在 DeepSeek 手中大放异彩，但字节在复现时（特别是在 Qwen-32B 上）常常遭遇 **“熵坍塌 (Entropy Collapse)”** 和 **“训练不稳定”**。字节提出的 **DAPO (Decoupled Clip and Dynamic sampling Policy Optimization)** 论文，针对 GRPO 提出了**五大改进**。

### 3.1 DAPO 的五大改进

DAPO 的目标函数形式化如下：

$$
\begin{aligned} \mathcal{J}_{DAPO}(\theta) = &\mathbb{E}_{q \sim P(Q), \{o_i\}_{i=1}^G \sim \pi_{old}} \\ &\left[ \frac{1}{\sum_{i=1}^G |o_i|} \sum_{i=1}^G \sum_{t=1}^{|o_i|} \min \left( \rho_{i,t}(\theta) \hat{A}_{i,t}, \text{clip}(\rho_{i,t}(\theta), 1-\epsilon_{low}, 1+\epsilon_{high})\hat{A}_{i,t} \right) \right] \end{aligned}
$$

**改进一：Remove KL Divergence (移除 KL 散度项)**

- **原因**：KL 惩罚的初衷是让模型不要偏离参考模型（通常是 SFT 模型）。但在 Long-CoT 的推理任务中，我们的目标是让模型探索出 SFT 模型**不具备**的复杂推理路径。此时，如果强行用 KL 把模型拉回 SFT 的分布，反而限制了模型的“进化”和探索能力。因此 DAPO 大胆移除了这一项。

**改进二：Clip-Higher (提升截断上限)**

- **问题**：传统 PPO/GRPO 使用对称截断 $\epsilon=0.2$。对于低概率的“探索性”Token，其概率提升空间被锁死。
- **改进**：解耦截断范围，**调高上限** $\epsilon_{high} > \epsilon_{low}$ (例如 $\epsilon_{high}=0.28, \epsilon_{low}=0.2$)。这允许那些虽然初始概率低、但被证明有效的 Token 获得更大的更新幅度，强行撑开探索空间，防止熵坍塌。

**改进三：Dynamic Sampling (动态采样)**

- **问题**：随着模型变强，很多 Batch 中所有 $G$ 个样本可能全部做对（Reward 全为 1）或全部做错。此时组内标准差为 0，优势 $\hat{A}=0$，导致**梯度消失**。
- **改进**：在训练前过滤掉那些全对或全错的 Prompt。如果 Batch 不满，则**动态继续采样**，直到填满包含有效梯度（组内有对有错）的样本。

**改进四：Token-level Policy Gradient Loss (Token 级 Loss)**

- **问题**：GRPO 的公式中包含 $\frac{1}{G} \sum \frac{1}{|o_i|} \sum L_{i,t}$，本质上是对 **样本级 (Sample-level)** 求平均。这意味着无论思维链多长，其权重都被 $1/|o_i|$ 稀释了。
- **改进**：改为 **Token-level** 求和（见公式最前方的 $\frac{1}{\sum |o_i|}$）。让每个 Token 在梯度中拥有平等的地位，赋予长推理过程更大的权重，同时能更严厉地惩罚长篇胡言乱语。

**改进五：Overlong Reward Shaping (超长奖励重塑)**

- **问题**：RL 训练通常有最大长度限制。被截断的样本如果直接给负分，会引入噪声（因为截断前逻辑可能是对的）。
- **改进**：引入**软惩罚 (Soft Punishment)**。在达到硬截断之前（如 Max Len - Cache Len 区间），随着长度增加逐渐施加惩罚，引导模型学会自我控制长度。

## 第四章：GSPO —— 回归序列本质

*(Qwen Team: Qwen3 / Qwen2.5-Math)*

在 DeepSeek 引领 GRPO 浪潮的同时，Qwen 团队在训练大规模 MoE（Mixture-of-Experts）模型时发现，GRPO 存在严重的**训练不稳定性**。这促使他们重新审视 GRPO 的数学根基，并提出了 **GSPO (Group Sequence Policy Optimization)**。GSPO 的核心论点非常犀利：**GRPO 在 Token 级别应用重要性采样是理论上的误用**。

### 4.1 GRPO 的理论缺陷：Token 级采样的误用

GRPO 的梯度估计依赖于 Token 级的重要性比率：

$$
w_{i,t}(\theta) = \frac{\pi_\theta(o_{i,t} | q, o_{i,<t})}{\pi_{old}(o_{i,t} | q, o_{i,<t})}
$$

Qwen 团队指出，重要性采样的基本原理是通过**对分布进行多次采样并加权平均**来修正分布偏差。然而，在 GRPO 中，对于每一个具体的 $o_{i,<t}$ 历史，我们只采样了**一个** next-token $o_{i,t}$。

这意味着 $w_{i,t}$ 是基于单次采样计算的，它无法起到“分布修正”的作用，反而引入了极大的方差。这种高方差噪声会随着序列长度 $T$ 的增加而累积，并在 `clip` 截断机制下被进一步放大，最终导致训练崩溃。

### 4.2 GSPO 核心算法：序列级重要性采样

既然 Reward 是针对**整个序列 (Sequence)** 给予的，那么优化目标和重要性比率也应当回归到**序列级别**。GSPO 提出了基于序列似然的 Importance Ratio $s_i(\theta)$：

$$
s_i(\theta) = \left( \frac{\pi_\theta(o_i | q)}{\pi_{old}(o_i | q)} \right)^{\frac{1}{|o_i|}} = \exp \left( \frac{1}{|o_i|} \sum_{t=1}^{|o_i|} \log \frac{\pi_\theta(o_{i,t} | q, o_{i,<t})}{\pi_{old}(o_{i,t} | q, o_{i,<t})} \right)
$$

注意这里引入了 $1/|o_i|$ 进行长度归一化，以防止长序列的概率数值过小导致下溢或方差失控。

**GSPO 目标函数**：

$$
\mathcal{J}_{GSPO}(\theta) = \mathbb{E} \left[ \frac{1}{G} \sum_{i=1}^G \min \left( s_i(\theta) \hat{A}_i, \text{clip}(s_i(\theta), 1-\epsilon, 1+\epsilon)\hat{A}_i \right) \right]
$$

**根本区别**：

- **GRPO**：截断 (Clip) 发生在 Token 级别。每个 Token 根据自己的概率变化决定是否被 Clip。
- **GSPO**：截断 (Clip) 发生在 Sequence 级别。如果整个序列的生成概率相对于旧策略变化过大，则整个序列的更新被截断。

### 4.3 解决 MoE 训练的“专家抖动”难题

GSPO 的最大实战价值体现在 MoE 模型的训练上。

- **问题**：在 MoE 模型中，相同的输入在不同的训练步数下可能会路由（Route）到不同的专家（Experts）。这导致 $\pi_\theta$ 和 $\pi_{old}$ 激活的专家网络可能不同。对于 GRPO 这种 Token 级算法，专家路由的微小变化会导致单个 Token 的概率 $\pi(o_t)$ 剧烈波动，引发梯度爆炸。为此，GRPO 甚至需要引入 "Routing Replay"（路由重放）这种高成本的工程补丁来强制锁定专家。
- **GSPO 的解法**：序列的总概率 $\pi(o_i)$ 对具体的专家路由路径不敏感。只要模型作为一个整体的语言建模能力保持稳定，序列概率 $s_i(\theta)$ 就是平滑的。因此，GSPO **无需 Routing Replay** 即可稳定训练超大规模 MoE 模型（如 Qwen3）。

### 4.4 关于 GSPO 的权衡与反思

**Q1: GSPO 将整个序列视为一个整体，是否牺牲了 Token 级的细粒度控制？**

- **权衡 (Trade-off)**：是的。在 GSPO 中，一个序列内的所有 Token 共享相同的重要性权重 $s_i(\theta)$。这意味着我们失去了一部分“微操”能力（即区分序列中哪一步推理更偏离旧策略）。
- **收益 (Gain)**：换来的是极致的稳定性。对于推理类任务（CoT），逻辑是连贯的，将序列视为最小原子单位往往比纠结于单个连词的概率变化更符合任务本质。对于多轮对话等需要细粒度控制的场景，论文也提出了 `GSPO-token` 变体作为补充。

**Q2: 为什么 GSPO 的截断比例 (Clipping Fraction) 高达 15%，远超 GRPO 的 0.13%？**

- **数据澄清**：在 Qwen3 的实验中，GSPO 的 Token 级截断比例约为 **15% (0.15)**，而 GRPO 仅为 **0.13% (0.0013)**。两者相差两个数量级。
- **现象解读**：这是一个反直觉的现象。通常认为 Clip 比例高意味着很多数据被“浪费”了。但 Qwen 团队认为，GRPO 极低的 Clip 比例恰恰说明其 Token 级 Importance Ratio 充满了**高频随机噪声**。这些噪声看似没有触发 Clip，但实际上并没有提供有效的梯度方向。
- **GSPO 的优势**：高达 15% 的截断率表明，算法真正捕捉到了那些显著偏离旧策略的样本，并有效地通过 Clip 限制了它们的影响。这证明了信号的**有效性**，而非浪费。GSPO 过滤的是“真正的偏离”，而 GRPO 往往被噪声淹没。



## 第五章：DeepSeek-V3.2 —— Scaling GRPO

*(The Final Piece of the Puzzle)*

面对 Scaling Up 过程中的数值不稳定性，DeepSeek-V3.2 技术报告给出了一份“Scaling GRPO”的最终答卷。它没有推翻 GRPO，而是针对观察到的问题，进行了数学修正。

### 5.1 修正一：无偏 KL 估计 (Unbiased KL Estimate)

传统的 KL 散度近似计算（如 K3 估计器）在 $\pi_\theta \ll \pi_{ref}$ 时（即当前策略与参考策略差异巨大时），梯度会有偏且方差极大，导致训练发散。

V3.2 引入了基于重要性采样的无偏估计公式。对于第 $i$ 个样本的第 $t$ 个 token，无偏 KL 计算严格定义如下：

$$
\mathbb{D}_{KL}(\pi_\theta(o_{i,t}) \| \pi_{ref}(o_{i,t})) = \frac{\pi_\theta(o_{i,t}|q, o_{i,<t})}{\pi_{old}(o_{i,t}|q, o_{i,<t})} \left( \frac{\pi_{ref}(o_{i,t}|q, o_{i,<t})}{\pi_{\theta}(o_{i,t}|q, o_{i,<t})} - \log \frac{\pi_{ref}(o_{i,t}|q, o_{i,<t})}{\pi_{\theta}(o_{i,t}|q, o_{i,<t})} - 1 \right)
$$

这个公式利用重要性采样对 KL 进行了校正。与 K3 估计器不同，该估计器的梯度是无偏的，消除了系统性估计误差，从而让训练在模型分布剧烈变化时依然保持稳定。

### 5.2 修正二：Off-Policy 序列掩码 (Masking)

为了效率，RL 训练通常是一次采样，多次更新 (Multi-step Updates)。随着更新次数增加，数据会变得严重 Off-Policy。DeepSeek-V3.2 引入了一个二值掩码 $M_{i,t}$，直接作用于 Scaling GRPO 的最终目标函数：

$$
\mathcal{J}_{GRPO}(\theta) = \mathbb{E} \left[ \frac{1}{G} \sum_{i=1}^G \frac{1}{|o_i|} \sum_{t=1}^{|o_i|} M_{i,t} \left( \min \left( \rho_{i,t} \hat{A}_{i,t}, \text{clip}(\rho_{i,t}, 1-\epsilon, 1+\epsilon) \hat{A}_{i,t} \right) - \beta \mathbb{D}_{KL}(\pi_\theta || \pi_{ref})_t \right) \right]
$$

其中 $\rho_{i,t} = \frac{\pi_{\theta}(o_{i,t}|...)}{\pi_{old}(o_{i,t}|...)}$ 为重要性采样比率。

掩码 $M_{i,t}$ 的逻辑是丢弃那些“离谱的负样本”：

$$
M_{i,t} = \begin{cases}  0 & \text{if } \mathbb{D}_{KL}(\pi_{old} || \pi_\theta) > \delta \text{ and } \hat{A}_{i,t} < 0 \\ 1 & \text{otherwise} \end{cases}
$$

**核心逻辑：** 如果一个样本已经严重偏离了当前策略（KL 很大），并且它还是个负样本（$\hat{A} < 0$），那就把它 Mask 掉。因为从过度偏离的错误中学习只会引入噪声，模型应该更多地从“成功的探索”或“在策略分布内（On-Policy）的错误”中学习。

### 5.3 修正三：保持采样掩码 (Keep Sampling Mask)

这是 V3.2 报告中最晦涩但也最精彩的一个点，解决的是 Top-p 采样与 RL 训练的数学冲突。

**冲突点 (Action Space Mismatch)：**

- **推理时 (Rollout)：** 开启 top_p 后，词表尾部的低概率词被 Mask 掉了（概率归零）。$\pi_{old}$ 是在截断后的子空间里归一化的。
- **训练时 (Train)：** $\pi_\theta$ 通常是在全词表空间计算 Softmax 的。

这导致重要性采样比率 $\rho$ 的分母和分子基准不同，梯度估计是歪的。

**解决方案：** “存下当时的 Mask！” 在训练计算 $\pi_\theta$ 时，强制应用推理时一模一样的 Mask。把那些被 top_p 截断的词的 Logits 设为 $-\infty$，然后再做 Softmax。这确保了 $\pi_\theta$ 和 $\pi_{old}$ 在完全一致的动作子空间中竞争，修复了数学上的不一致性。

### 5.4 修正四：保持路由 (Keep Routing) —— MoE 训练的定海神针

这与上文 GSPO 提到的 MoE 训练难题（专家抖动）遥相呼应。DeepSeek 团队同样发现了：由于推理框架和训练框架的实现差异，或者是 RL 训练过程中参数的微小更新，会导致对于同一个 Input，MoE 模型在 Rollout 和 Train 阶段激活的专家（Experts）不一致。

这种“路由不一致”会导致 $\pi_{old}$ 和 $\pi_\theta$ 激活的参数子空间发生剧烈漂移，进而引发 Off-Policy 灾难。

**DeepSeek 的解法 (Keep Routing)：** 简单而暴力。直接记录推理（Rollout）时走的专家路径，在训练时强制锁定走完全一样的路径，强迫模型去优化那些真正被使用过的专家参数。

**对比总结：** 面对 MoE 训练的不稳定性，Qwen (GSPO) 选择了“避其锋芒”，通过转战序列级优化来规避 Token 级路由抖动的影响；而 DeepSeek (Scaling GRPO) 选择了“直面问题”，通过工程手段强制锁定路由路径。两种思路殊途同归，都保证了大规模 MoE 模型 RL 训练的稳定性。

## 第五章：DeepSeek-V3.2 —— Scaling GRPO

*(The Final Piece of the Puzzle)*

面对 Scaling Up 过程中的数值不稳定性，DeepSeek-V3.2 技术报告给出了一份**“Scaling GRPO”**的最终答卷。它没有推翻 GRPO，而是针对观察到的问题，进行了**数学修正**。

### 5.1 修正一：无偏 KL 估计 (Unbiased KL Estimate)

传统的 KL 散度近似计算（如 K3 估计器）在 $\pi_\theta \ll \pi_{ref}$ 时（即当前策略与参考策略差异巨大时），梯度会有偏且方差极大，导致训练发散。

V3.2 引入了基于重要性采样的无偏估计公式：

$$
\mathbb{D}_{KL}(\pi_\theta || \pi_{ref}) \approx \frac{\pi_{ref}(o_t)}{\pi_{old}(o_t)} \left( \log \frac{\pi_{ref}(o_t)}{\pi_{old}(o_t)} - \log \rho_t(\theta) + \rho_t(\theta) - 1 \right)
$$

这个公式利用 $\rho_t(\theta)$ 对 KL 进行了校正，消除了系统性偏差，让训练在模型分布剧烈变化时（Scaling 阶段常见）依然保持稳定。

### 5.2 修正二：Off-Policy 序列掩码 (Masking)

为了效率，RL 训练通常是一次采样，多次更新 (Multi-step Updates)。随着更新次数增加，数据会变得严重 Off-Policy。

V3.2 引入了一个二值掩码 $M_{i,t}$，**直接丢弃那些过度偏离的负样本**：

$$
M_{i,t} = \mathbb{I} \left( \mathbb{D}_{KL}(\pi_{old} || \pi_\theta) < \delta \lor \hat{A}_{i,t} > 0 \right)
$$

**核心逻辑**：如果一个样本已经严重偏离了当前策略（KL 很大），**并且**它还是个负样本（$\hat{A} < 0$），那就把它 Mask 掉，不要学了。因为从离谱的错误中学习只会引入噪声，模型应该更多地从“成功的探索”中学习。

### 5.3 修正三：保持采样掩码 (Keep Sampling Mask)

这是 V3.2 报告中最晦涩但也最精彩的一个点，解决的是 **Top-p 采样与 RL 训练的数学冲突**。

- **冲突点 (Action Space Mismatch)**：
  - **推理时 (Rollout)**：开启 `top_p` 后，词表尾部的低概率词被 **Mask** 掉了（概率归零）。$\pi_{old}$ 是在**截断后的子空间**里归一化的。
  - **训练时 (Train)**：$\pi_\theta$ 通常是在**全词表空间**计算 Softmax 的。
  - 这导致重要性采样比率 $\rho_t(\theta) = \frac{\pi_\theta}{\pi_{old}}$ 的分母和分子基准不同，梯度估计是歪的。
- **解决方案**： **“存下当时的 Mask！”** 在训练计算 $\pi_\theta$ 时，**强制应用推理时一模一样的 Mask**。把那些被 `top_p` 截断的词的 Logits 设为 $-\infty$，然后再做 Softmax。这确保了 $\pi_\theta$ 和 $\pi_{old}$ 在完全一致的动作子空间中竞争，修复了数学上的不一致性。

### 5.4 修正四：保持路由 (Keep Routing) —— MoE 训练的定海神针

这与上文 **GSPO** 提到的 MoE 训练难题（专家抖动）遥相呼应。DeepSeek 团队同样发现了：由于推理框架和训练框架的实现差异，或者是 RL 训练过程中参数的微小更新，会导致对于同一个 Input，MoE 模型在 Rollout 和 Train 阶段激活的专家（Experts）不一致。

这种“路由不一致”会导致 $\pi_{old}$ 和 $\pi_\theta$ 激活的参数子空间发生剧烈漂移，进而引发 Off-Policy 灾难。

- **DeepSeek 的解法 (Keep Routing)**：简单而暴力。直接记录推理（Rollout）时走的专家路径，在训练时**强制锁定**走完全一样的路径，强迫模型去优化那些真正被使用过的专家参数。
- **对比总结**：面对 MoE 训练的不稳定性，**Qwen (GSPO)** 选择了“避其锋芒”，通过转战序列级优化来规避 Token 级路由抖动的影响；而 **DeepSeek (Scaling GRPO)** 选择了“直面问题”，通过工程手段强制锁定路由路径。两种思路殊途同归，都保证了大规模 MoE 模型 RL 训练的稳定性。

## 结语

从 PPO 到 Scaling GRPO，我们可以看到一条清晰的演进路线：

1. **PPO** $\to$ **GRPO**：做减法。去掉笨重的 Critic，利用 Group Statistics 解决计算瓶颈，并发现 RL 主要提升鲁棒性 (Maj@K)。
2. **GRPO** $\to$ **DAPO**：做反思。质疑 Sample-level Loss 的合理性，通过 Token-level Loss 和 Clip-Higher 解决长链推理的权重与探索问题，并移除了束缚探索的 KL 项。
3. **GRPO** $\to$ **GSPO**：做回归。指出 Token 级重要性采样的理论缺陷，回归序列级优化本质，彻底解决了 MoE 训练的稳定性问题。
4. **GRPO** $\to$ **Scaling GRPO**：做修正。通过无偏 KL、Off-Policy Mask、Keep Sampling Mask 以及 Keep Routing，全方位修补大规模训练中的**数值稳定性**与**数学假设一致性**漏洞。

Scaling RL 不仅仅是堆算力，更是对算法细节极致严谨的追求。无论是 DeepSeek 的 Scaling GRPO 还是 Qwen 的 GSPO，都证明了只有修好了这些微小的数学漏洞，模型才能在数万步的强化学习中，由量变引起质变。
