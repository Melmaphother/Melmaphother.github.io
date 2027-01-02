import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownToLine, ArrowUpRight, Check, ChevronDown, Copy, Terminal, Github, Menu, Moon, Play, Sun, X } from 'lucide-react';
import { useSiteLanguage } from '../../src/language.js';
import { toggleTheme, useDarkTheme } from '../../src/theme.js';
import { Demo } from './Demo.jsx';
import { Film } from './Film.jsx';
import { Features } from './Features.jsx';
import { Highlights } from './Highlights.jsx';

const repo = 'https://github.com/Melmaphother/TypeWink';
const release = repo + '/releases/tag/v0.1.1';
const download = import.meta.env.DEV && import.meta.env.VITE_TYPEWINK_DMG
  || repo + '/releases/latest/download/TypeWink.dmg';

function Brand() {
  return <a href="#top" className="brand"><img src="/typewink/icon.png" width="44" height="44" alt=""/>TypeWink</a>;
}

function Actions({ t, film }) {
  return <>
    <div className="actions">
      <a className="button primary" href={download}><ArrowDownToLine/>{t('Download for Mac', '下载 Mac 版')}</a>
      {film && <a className="button agent-action" href="#agent-install">
        <Terminal aria-hidden="true"/>{t('Agent-native install','Agent-native 安装')}
      </a>}
      {film ? <a className="button secondary" href="#film" onClick={event=>{
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) film.current.play();
      }}><Play size={17} fill="currentColor"/>{t('Watch the film','观看短片')}</a>
        : <a className="button secondary" href={repo}><Github/>{t('View on GitHub','查看源码')}</a>}
    </div>
    <p className="compat"><a href={release}>v0.1.1</a> <span>·</span> macOS 14+ <span>·</span> Apple Silicon <span>·</span>
      <a href={repo}>{t('Free & open source', '免费开源')} <ArrowUpRight size={13}/></a>
    </p>
  </>;
}

function Header({ lang, setLang, t, dark }) {
  const [open,setOpen] = useState(false);
  return <header onKeyDown={e=>{if(e.key==='Escape') setOpen(false);}}>
    <div className="wrap nav" onClick={e=>{if (e.target.closest('a')) setOpen(false);}}>
      <Brand/>
      <nav id="sections" className={open ? 'open' : ''} aria-label={t('On this page','页内导航')}>
        <a href="#demo">{t('Try it','在线体验')}</a>
        <a href="#features">{t('Features','功能')}</a>
        <a href="#highlights">{t('Highlights','特色')}</a>
        <a href="#faq">{t('FAQ','常见问题')}</a>
      </nav>
      <div className="utilities">
        <button onClick={()=>setLang(lang==='en'?'zh':'en')} aria-label={t('切换至简体中文','Switch to English')}>{t('中','EN')}</button>
        <button onClick={toggleTheme} aria-label={dark?t('Light mode','浅色模式'):t('Dark mode','深色模式')}>
          {dark ? <Sun/> : <Moon/>}
        </button>
        <a className="button secondary small" href={download}>{t('Download', '下载')}</a>
        <button className="mobile-nav" aria-expanded={open} aria-controls="sections" aria-label={t('Menu','菜单')}
          onClick={e=>{
            // Keep Escape within the header in browsers that leave focus on the page.
            e.currentTarget.focus({preventScroll:true});
            setOpen(!open);
          }}>
          {open ? <X/> : <Menu/>}
        </button>
      </div>
    </div>
  </header>;
}

function AgentInstall({ t }) {
  const [status, setStatus] = useState('idle');
  const text = useRef(null);
  const prompt = t(
    'Read the skill below and use it to install and configure TypeWink 0.1.1 on this Mac. Keep my existing settings, let me handle macOS permissions, and verify that pause hints work.\n\nhttps://raw.githubusercontent.com/Melmaphother/TypeWink/v0.1.1/.agent/skill.md',
    '请阅读下方 Skill，按说明在这台 Mac 上安装和配置 TypeWink 0.1.1。保留已有设置，系统授权由我操作，完成后验证停顿提醒是否正常。\n\nhttps://raw.githubusercontent.com/Melmaphother/TypeWink/v0.1.1/.agent/skill.md'
  );
  useEffect(() => {
    if (status === 'idle') return;
    const timer = setTimeout(() => setStatus('idle'), 3000);
    return () => clearTimeout(timer);
  }, [status]);
  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus('copied');
    } catch {
      if (!text.current) return;
      const selection = window.getSelection();
      selection?.selectAllChildren(text.current);
      setStatus('manual');
    }
  }
  return <section className="wrap agent-install" id="agent-install" aria-labelledby="agent-title">
    <div>
      <h2 id="agent-title">{t('Agent-native installation','Agent-native 安装')}</h2>
      <p>{t('Paste this prompt into a coding agent that can run commands on your Mac. You stay in control of first launch and Accessibility access.',
        '把提示词发给能在这台 Mac 上执行命令的编程助手。它会检查、安装并配置 TypeWink。首次打开确认和辅助功能授权由你完成。')}</p>
    </div>
    <div className="agent-prompt">
      <div className="agent-tools">
        <a href={repo+'/blob/v0.1.1/.agent/skill.md'}><Terminal size={16}/>{t('View skill','查看 Skill')}<ArrowUpRight size={14}/></a>
        <button type="button" onClick={copyPrompt} aria-live="polite">
          {status === 'copied' ? <Check size={15}/> : <Copy size={15}/>}
          {status === 'copied' ? t('Copied','已复制') : status === 'manual' ? t('Copy manually','请手动复制') : t('Copy prompt','复制提示词')}
        </button>
      </div>
      <pre ref={text} tabIndex="0">{prompt}</pre>
    </div>
  </section>;
}

function Questions({ t }) {
  const questions = [
    ['sources', t('Does TypeWink switch input sources for me?', 'TypeWink 会自动切换输入法吗？'),
      t('No. Keep using your usual shortcut. TypeWink shows the input source selected in macOS. If you switch languages within an input method, macOS may still report the same source.',
        '不会。你仍然可以用熟悉的快捷键切换输入法。TypeWink 显示的是 macOS 当前选中的输入源。如果在输入法内部切换中英文，系统识别到的输入源可能没有变化。')],
    ['lightweight', t('Can I change when hints appear?', '如何调整提示时间？'),
      t('In TypeWink’s Features menu, choose when hints appear. In Settings → Hint Timing, change the delay after typing stops. The default is 1.2 seconds. Turn on “Hide hints automatically” to show the “Hint duration” slider below the switch. Choose 1 to 30 seconds. The default is 5 seconds. Typing always hides hints immediately.',
        '在 TypeWink 的「功能」菜单中选择提示时机。打开「设置」里的「输入提示」，可以调整暂停输入后的提示延迟，默认是 1.2 秒。开启「自动隐藏提示」后，可以在下方的「提示显示时长」中选择 1 到 30 秒，默认是 5 秒。只要继续打字，提示就会立即消失。')],
    ['repeat', t('Can I turn off hints in specific apps?', '可以只在部分 App 里关闭提示吗？'),
      t('Yes. Add those apps to Excluded Apps. To keep hints but skip them when you switch apps without changing input sources, turn on “Reduce repeated hints” in Hint Timing.',
        '可以。把这些 App 加到「忽略的 App」列表即可。你也可以在「输入提示」中开启「减少重复提示」。这样，切换 App 时只有输入源变了才会提示。')],
    ['design', t('Can I change how hints look?', '可以调整提示框的外观吗？'),
      t('In Appearance, choose a position and size. Turn on “Tint hints by input source” to keep a soft background color for the entire time the hint is visible. Choose each color in Input Sources. The hint uses Liquid Glass on macOS 26 and later, and a translucent background on macOS 14 and 15. Turn on Reduce Transparency in System Settings for a solid background.',
        '在「外观」中选好位置和大小，开启「胶囊颜色跟随输入源」，胶囊显示期间就会始终保留对应的底色。颜色可以在「输入源」中设置。提示框在 macOS 26 及更高版本中采用 Liquid Glass，在 macOS 14 和 15 中使用磨砂背景。打开系统的「减少透明度」后，提示框会改用不透明背景。')],
    ['permissions', t('Why does TypeWink need Accessibility access?', '为什么需要辅助功能权限？'),
      t('TypeWink uses Accessibility to locate the text cursor in other apps. It skips secure fields it can identify. In an empty field with no cursor coordinates, TypeWink can show the hint at the field’s edge without drawing a colored cursor. If the editor exposes neither a usable field nor a cursor, no hint appears. You can revoke access in System Settings at any time.',
        'TypeWink 需要通过辅助功能获取其他 App 中的文字光标位置。遇到能识别的密码框等安全输入区域时，TypeWink 会跳过提示。如果空输入框只提供了边界，TypeWink 会在边缘显示胶囊，不绘制彩色光标。如果无法识别输入框和光标，就不会显示提示。你可以随时在系统设置中撤销授权。')],
    ['privacy', t('Does TypeWink record what I type?', 'TypeWink 会记录输入内容吗？'),
      t('No. TypeWink uses edit notifications and the time since your last interaction to detect pauses. Hints work offline. TypeWink never saves your typing or reads your clipboard. Update checks contact GitHub without sending your text. Text you enter in the demo stays in this browser tab.',
        '不会。TypeWink 根据系统发来的编辑通知和上次操作的时间判断你是否暂停了输入。输入提示可离线使用，不保存输入内容，也不读取剪贴板。检查更新会连接 GitHub，不会发送你输入的文字。你在网页上试打的文字只会保留在当前标签页中。')],
    ['updates', t('How do I update TypeWink?', '如何更新 TypeWink？'),
      t('TypeWink checks GitHub daily by default and asks before installing a new version. Go to About → Software Update to disable automatic checks. You can always choose Check for Updates from the menu bar.',
        'TypeWink 默认每天向 GitHub 检查一次更新，发现新版本后由你确认安装。你可以在「关于 → 软件更新」中关闭自动检查，也可以随时从菜单栏点按「检查更新…」。')],
    ['preferences', t('What does TypeWink save?', 'TypeWink 会保存哪些数据？'),
      t('Your Mac stores your settings, including hint timing, labels, cursor colors, excluded apps, and your update preferences.',
        '提示时间、提示文字、光标颜色、忽略的 App 列表和更新偏好等设置都保存在这台 Mac 上。')],
    ['install',t('How do I install TypeWink?', '如何安装 TypeWink？'),<>
      {t('Download ', '从 ')}<a href={release}>{t('TypeWink 0.1.1 from GitHub Releases','GitHub Releases 下载 TypeWink 0.1.1')}</a>
      {t('. Open the DMG and drag TypeWink to Applications. The app is signed locally and has not been notarized by Apple. ',
        '，打开 DMG，把 TypeWink 拖进「应用程序」。这个版本使用本地签名，尚未经过 Apple 公证。')}
      {t('If macOS can’t verify the developer, check the download source. Only if you trust the app, try opening it once, then choose Open Anyway in System Settings → Privacy & Security. Stop if macOS reports malware or damage. ',
        '如果 macOS 提示无法验证开发者，请先确认下载来源。仅在信任该应用时，尝试打开一次，再到「系统设置 → 隐私与安全性」点按「仍要打开」。如果系统提示文件已损坏或含有恶意软件，请停止安装。')}
      {t('On first launch, follow the setup window to enable Accessibility for TypeWink, then return to the app. ',
        '首次启动时，按引导授予辅助功能权限，再回到 TypeWink。')}
      <a href={repo+'/blob/main/docs/INSTALL.md'+t('','#安装指南')}>{t('Installation guide','安装指南')}</a> ·
      <a href={repo+'/blob/main/docs/BUILD.md'+t('','#从源码构建')}>{t('Build from source','从源码构建')}</a> ·
      <a href={t('https://support.apple.com/en-us/102445','https://support.apple.com/zh-cn/102445')}>{t('Apple’s safety guidance','Apple 安全说明')}</a>
    </>],
    ['icons',t('Can I hide the Dock and menu bar icons?', '能隐藏程序坞和菜单栏图标吗？'),
      t('Yes. Hide either icon independently. If you hide both, open TypeWink from Applications to return to Settings.',
        '可以分别隐藏。两个图标都隐藏后，从「应用程序」重新打开 TypeWink 就能回到设置。')],
  ];
  return <section className="wrap faq" id="faq">
    <h2>{t('FAQ','常见问题')}</h2>
    <div>{questions.map(([id,q,a])=><details id={id} key={id}>
      <summary>{q}<ChevronDown size={19}/></summary>
      <p>{a}{id==='preferences' && <> <a href={repo+'/tree/main/Sources'}>{t('View source','查看源码')}</a></>}</p>
    </details>)}</div>
  </section>;
}

function App() {
  const language = useSiteLanguage(['TypeWink — Know before you type.', 'TypeWink — 落笔之前，心中有数。']);
  const { lang, t } = language;
  const dark = useDarkTheme();
  const film = useRef(null);
  useLayoutEffect(() => {
    for (const tag of document.querySelectorAll('meta[data-zh-content]')) {
      tag.dataset.enContent ??= tag.content;
      tag.content = t(tag.dataset.enContent, tag.dataset.zhContent);
    }
  }, [lang]);
  useLayoutEffect(() => {
    // Fragment targets are created by React after the initial HTML has loaded.
    const target = () => document.getElementById(location.hash.slice(1));
    function revealQuestion() {
      const item = target();
      if (item?.matches('.faq details')) {
        item.open = true;
        item.scrollIntoView({ block:'start' });
      }
    }
    const initial = target();
    if (initial?.matches('.faq details')) initial.open = true;
    if (initial && !window.scrollY) initial.scrollIntoView({ behavior:'instant', block:'start' });
    window.addEventListener('hashchange', revealQuestion);
    return () => window.removeEventListener('hashchange', revealQuestion);
  }, []);

  return <>
    <Header {...language} dark={dark}/>
    <main>
      <section className="hero">
        <div className="intro wrap">
          <h1>{t('Know before you ', '落笔之前，')}<em>{t('type.', '心中有数。')}</em></h1>
          <p className="lead">
            <strong>{t('See your input source at a glance.', '中文还是英文？看光标就知道。')}</strong>
            <span>{t('Pause for 1.2 seconds to see a hint beside the cursor. Start typing and it disappears.', '暂停输入 1.2 秒后，光标旁会显示当前输入法。继续打字时，提示自动隐藏。')}</span>
          </p>
          <Actions t={t} film={film}/>
        </div>
        <Demo key={lang} t={t}/>
      </section>
      <Film ref={film} t={t}/>
      <Features t={t} lang={lang} dark={dark}/>
      <Highlights t={t} repo={repo}/>
      <AgentInstall key={lang} t={t}/>
      <Questions t={t}/>
      <section className="ending">
        <img loading="lazy" src="/typewink/icon.png" width="100" height="100" alt=""/>
        <h2>{t('Get TypeWink for Mac', '下载 TypeWink')}</h2>
        <Actions t={t}/>
      </section>
    </main>
    <footer className="wrap">
      <Brand/><a href="/works/">{t('More works', '更多作品')} <ArrowUpRight size={14}/></a>
      <a href={repo}>GitHub</a><a href={repo+'/releases'}>{t('Releases', '版本记录')}</a><a href={repo+'/blob/main/LICENSE'}>MIT</a>
      <a href="/">{t('Daoyu Wang', '王道宇')}</a>
    </footer>
  </>;
}
// Resolve the preloaded font before the first layout, without waiting for a slow network.
async function mount() {
  const font = document.fonts.load('600 1em Jakarta');
  await Promise.race([font.catch(() => {}), new Promise(resolve => setTimeout(resolve, 100))]);
  createRoot(document.getElementById('root')).render(<App/>);
}
mount();
