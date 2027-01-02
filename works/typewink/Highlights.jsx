import React from 'react';
import { ArrowRight, ArrowUpRight, Check, ClipboardX, Keyboard, LockKeyhole, WifiOff } from 'lucide-react';

function QuestionLink({ id, children }) {
  return <a className="learn" href={'#'+id} onClick={event=>{
    // A second visit to the same fragment doesn't trigger hashchange.
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      document.getElementById(id).open = true;
    }
  }}>
    {children}<ArrowRight size={16}/>
  </a>;
}

function PrivacyView({ t }) {
  const rows = [[Keyboard,t('Typed text','输入内容'),t('Never logged','不记录')],
    [ClipboardX,t('Clipboard','剪贴板'),t('Never read','不读取')],
    [WifiOff,t('Network','网络'),t('Offline','离线运行')]];
  return <div className="local-panel sketch-glass">
    <span className="local-lock"><LockKeyhole/></span>
    {rows.map(([Icon,label,status])=><div className="local-row" key={label}>
      <Icon/>{label}<span><Check/>{status}</span>
    </div>)}
  </div>;
}

export function Highlights({ t, repo }) {
  return <section className="benefits" id="highlights">
    <div className="wrap">
      <h2>{t('Built for macOS', '专为 macOS 设计')}</h2>
      <div className="benefit-list">
        <article>
          <div className="benefit-art native" aria-hidden="true">
            {['light','dark'].map(mode => <div className={'sample-window '+mode} key={mode}>
              <span className="traffic"><i/><i/><i/></span>
              <span className="sample-text">{t('Hello','你好')}<i/></span>
            </div>)}
          </div>
          <h3>{t('Native appearance','原生外观')}</h3>
          <p>{t('Hints and Settings match your Mac’s appearance. You can also choose Light or Dark in TypeWink.',
            '提示框和设置窗口默认跟随系统外观。也可以单独为 TypeWink 选择浅色或深色。')}</p>
          <QuestionLink id="design">{t('Hint appearance','了解外观设置')}</QuestionLink>
        </article>
        <article>
          <div className="benefit-art private" aria-hidden="true"><PrivacyView t={t}/></div>
          <h3>{t('Works offline','本地运行')}</h3>
          <p>{t('TypeWink runs on your Mac without a network connection. It never saves what you type or reads your clipboard.',
            '无需联网，也不用注册账号。TypeWink 不记录输入内容，也不读取剪贴板。')}</p>
          <QuestionLink id="privacy">{t('Privacy details','查看隐私说明')}</QuestionLink>
        </article>
        <article>
          <div className="benefit-art lightweight" aria-hidden="true">
            <img src="/typewink/icon.png" width="120" height="120" alt=""/>
          </div>
          <h3>{t('Lightweight','资源占用低')}</h3>
          <p>{t('TypeWink is about 2.4 MiB to download. It responds to macOS events instead of constantly checking the cursor position.',
            '安装包约 2.4 MiB。TypeWink 根据系统通知判断输入状态，无需持续查询光标位置。')}</p>
          <a className="learn" href={repo+'/blob/main/docs/PERFORMANCE.md'}>{t('See measurements','查看性能实测')}<ArrowUpRight size={16}/></a>
        </article>
      </div>
    </div>
  </section>;
}
