import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown, ArrowDownLeft, ArrowDownRight, ArrowUp, ArrowUpLeft, ArrowUpRight,
  Play, RotateCcw, X,
} from 'lucide-react';
import { pauseDelayMs, useInputPreview } from './useInputPreview.js';

// The panels stay in the page's normal scroll flow. Only the index sticks.
function useFeatureIndex() {
  const [active, setActive] = useState(0);
  const index = useRef(null);
  const scenes = useRef(null);
  useEffect(() => {
    const rail = index.current;
    const stack = scenes.current;
    let frame;
    function sync() {
      frame = null;
      if (!rail.offsetWidth) return;
      const panels = Array.from(stack.children, panel => panel.getBoundingClientRect());
      // Switch halfway across each gap, with room for the sticky page header.
      const focus = window.innerHeight * 0.45;
      const edges = panels.map(({ top }, i) => i ? (panels[i-1].bottom + top) / 2 : top);
      edges.push(panels.at(-1).bottom);
      const i = Math.min(panels.length - 1, Math.max(0, edges.findLastIndex(y => y <= focus)));
      // Finish the last line while its panel is still on screen.
      const end = i === panels.length - 1 ? panels[i].top + panels[i].height / 2 : edges[i+1];
      const progress = (focus - edges[i]) / (end - edges[i]);
      rail.style.setProperty('--progress', Math.min(1, Math.max(0, progress)));
      setActive(i);
    }
    function requestSync() {
      if (frame == null) frame = requestAnimationFrame(sync);
    }
    const observer = new ResizeObserver(requestSync);
    observer.observe(stack);
    observer.observe(document.body);
    const visible = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener('scroll', requestSync, { passive:true });
        requestSync();
      } else window.removeEventListener('scroll', requestSync);
    });
    visible.observe(stack);
    window.addEventListener('resize', requestSync);
    return () => {
      visible.disconnect();
      observer.disconnect();
      window.removeEventListener('resize', requestSync);
      window.removeEventListener('scroll', requestSync);
      cancelAnimationFrame(frame);
    };
  }, []);
  return { active, index, scenes };
}

function WindowBar({ title }) {
  return <div className="note-bar">
    <span className="traffic" aria-hidden="true"><i/><i/><i/></span>{title}
  </div>;
}

function Cursor({ label, color, position = 2, scale = 1 }) {
  return <span className="note-caret" style={{ backgroundColor:color, '--scale':scale }}>
    {label && <span data-column={position % 3} data-below={position > 2}>{label}</span>}
  </span>;
}

function PauseView({ t }) {
  const [step, setStep] = useState('idle');
  const playing = step === 'typing' || step === 'waiting';
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => setStep(step === 'typing' ? 'waiting' : 'hint'),
      step === 'typing' ? 600 : pauseDelayMs);
    return () => clearTimeout(id);
  }, [step, playing]);
  const steps = [t('Typing', '正在输入'), t('Pause for 1.2 s', '暂停 1.2 秒'), t('Hint appears', '显示提示')];
  const active = ['typing', 'waiting', 'hint'].indexOf(step);
  return <div className="illustration pause">
    <div className="mini-note sketch-glass">
      <WindowBar title={t('Notes', '备忘录')}/>
      <div className="mini-letter">
        {t('See you ', '明天')}{(step === 'waiting' || step === 'hint') && t('tomorrow', '见')}
        <Cursor label={step === 'hint' && t('A','中')} color={t('var(--caret-en)','var(--caret-zh)')}/>
      </div>
    </div>
    <div className="timeline" aria-hidden="true">
      {steps.map((label, i) => <div data-active={i <= active} key={label}>{label}</div>)}
    </div>
    <button className="replay sketch-glass" disabled={playing} onClick={() => setStep('typing')}>
      {step === 'hint' ? <RotateCcw size={15}/> : <Play size={15} fill="currentColor"/>}
      {playing ? t('Playing','播放中') : step === 'hint' ? t('Replay','重播') : t('Play','播放')}
    </button>
  </div>;
}

function SwitchView({ t, lang }) {
  const modes = [
    ['A', 'ABC', 'var(--caret-en)', 'See you tomorrow'],
    ['中', t('WeType','微信输入法'), 'var(--caret-zh)', '明天见'],
    ['あ', t('Hiragana','日语平假名'), '#ae58ed', 'また明日'],
    ['한', t('Korean','韩语'), '#ed466a', '내일 봐요'],
    ['⇪', t('Caps Lock','大写锁定')],
  ];
  const capsIndex = modes.length - 1;
  const { source, current, select } = useInputPreview(lang === 'zh' ? 1 : 0, capsIndex);
  const [label, name] = modes[current];
  const [,, color, phrase] = modes[source];
  const [message, setMessage] = useState({
    previous: '', line: phrase, phase: 'idle', row: 0,
  });
  const { previous, line, phase, row } = message;

  function choose(i) {
    select(i);
    // The switch itself never edits the draft. Caps Lock only changes the indicator.
    setMessage(m => ({ ...m, phase: i === capsIndex ? 'idle' : 'switch' }));
  }

  useEffect(() => {
    if (phase === 'idle') return;
    const start = phase === 'switch';
    // Show the new source first, type at a similar pace across scripts, then wait one idle interval.
    const delay = start ? 700 : phase === 'pause' ? pauseDelayMs : 1150 / phrase.length;
    const timer = setTimeout(() => {
      if (phase === 'pause') {
        setMessage({ ...message, phase: 'idle' });
        return;
      }
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const text = reduce ? phrase : phrase.slice(0, start ? 1 : line.length + 1);
      setMessage({
        previous: start ? line : previous,
        line: text,
        phase: text === phrase ? 'pause' : 'typing',
        row: start ? row + 1 : row,
      });
    }, delay);
    return () => clearTimeout(timer);
  }, [message, phrase]);

  const showHint = phase === 'idle' || phase === 'switch';
  return <div className="illustration switches">
    <div className="mini-note sketch-glass">
      <WindowBar title={t('New Message','新邮件')}/>
      <div key={row} className="mini-letter" data-first={row === 1}>
        {previous && <span className="previous-line">{previous}</span>}
        <span className="active-line">
          {line}<Cursor label={showHint && label} color={showHint ? color : 'currentColor'}/>
        </span>
      </div>
    </div>
    <div className="source-keys" role="group" aria-label={t('Try an input source','试试不同的输入源')}>
      {modes.map(([key, name], i) => <button key={key} className="sketch-glass"
        aria-label={name} title={name} aria-pressed={current === i} onClick={()=>choose(i)}>{key}</button>)}
    </div>
    <span className="source-name" aria-live="polite">{name}</span>
  </div>;
}

function StyleView({ t }) {
  const [position, move] = useState(2);
  const [size, resize] = useState(1);
  const positions = [
    [ArrowUpLeft, t('Upper left','左上方')], [ArrowUp,t('Above','正上方')], [ArrowUpRight,t('Upper right','右上方')],
    [ArrowDownLeft,t('Lower left','左下方')], [ArrowDown,t('Below','正下方')], [ArrowDownRight,t('Lower right','右下方')],
  ];
  return <div className="illustration customize">
    <div className="style-preview">
      <div className="mini-note sketch-glass">
        <WindowBar title={t('Try It Out','预览')}/>
        <div className="mini-letter">{t('Type here','在这里打字')}
          <Cursor label={t('A','中')} position={position} scale={[0.85,1,1.25][size]} color={t('var(--caret-en)','var(--caret-zh)')}/>
        </div>
      </div>
    </div>
    <div className="style-option" role="group" aria-label={t('Position','位置')}>
      <strong>{t('Position','位置')}</strong>
      <div className="position-pad sketch-glass">
        {positions.map(([Icon, title], i) => <button key={title} title={title} aria-label={title}
          aria-pressed={position === i} onClick={()=>move(i)}><Icon/></button>)}
      </div>
    </div>
    <div className="style-option" role="group" aria-label={t('Size','大小')}>
      <strong>{t('Size','大小')}</strong>
      <div className="size-options sketch-glass">
        {[t('Small','小'),t('Medium','标准'),t('Large','大')].map((title,i) =>
          <button key={title} aria-pressed={size === i} onClick={()=>resize(i)}>{title}</button>)}
      </div>
    </div>
  </div>;
}

export function Features({ t, lang, dark }) {
  const { active, index, scenes } = useFeatureIndex();
  const [zoom, setZoom] = useState(null);
  const features = [
    { id:'pause', title:t('When you pause','暂停输入'), View:PauseView,
      copy:t('You’ll see one hint per pause. Adjust the delay or set the hint to disappear after a few seconds.',
        '每次停顿只提示一次。你可以调整提示延迟，也可以让提示在几秒后自动隐藏。'),
      link:t('View timing settings','查看提示设置') },
    { id:'sources', title:t('When you switch','切换输入法或 App'), View:SwitchView,
      copy:t('Switch input sources, apps, or text fields to see which input source is active. With Caps Lock on, the hint shows ⇪.',
        '切换输入法、App 或输入框时，光标旁会显示当前输入法。大写锁定开启时显示 ⇪。'),
      link:t('View input sources','查看输入源设置') },
    { id:'style', title:t('Make it yours','自定义外观'), View:StyleView,
      copy:t('Choose from six positions and three sizes. Customize each label and cursor color. The hint can share the same tint.',
        '提示框有六种位置和三种大小可选。可为每个输入源设置文字和光标颜色，也可让胶囊底色随之变化。'),
      link:t('View appearance settings','查看外观设置') },
  ];
  const settings = i => <button className="learn" aria-haspopup="dialog" onClick={()=>setZoom(features[i].id)}>
    {features[i].link}<ArrowUpRight size={17}/>
  </button>;
  return <section className="wrap showcase" id="features">
    <h2>{t('There when you pause.','输入法提示，')}<br/><span>{t('Gone when you type.', '就在光标旁。')}</span></h2>
    <div className="features">
      <div className="feature-list" ref={index}>
        <div className="choices">
          {features.map(({id,title,copy},i) => <button key={id} aria-current={active===i?'step':undefined}
            onClick={()=>scenes.current.children[i].scrollIntoView({block:'center'})}
            aria-controls={'scene-'+id}>
            <small>0{i+1}</small><strong>{title}</strong>
            <span className="description" aria-hidden={active!==i}><span>{copy}</span></span>
          </button>)}
        </div>
        {settings(active)}
      </div>
      <div className="feature-scenes" ref={scenes}>
        {features.map(({id,title,copy,View},i) => <article key={id} id={'scene-'+id} aria-label={title}>
          <div className="scene-caption"><h3><small>0{i+1}</small>{title}</h3><p>{copy}</p></div>
          <View key={id === 'sources' ? lang : id} t={t} lang={lang}/>
          {settings(i)}
        </article>)}
      </div>
    </div>
    {zoom && <dialog ref={el=>{if(el && !el.open) el.showModal();}} aria-label={t('TypeWink settings','TypeWink 设置')}
      onClick={()=>setZoom(null)} onClose={()=>setZoom(null)}>
      <button aria-label={t('Close','关闭')}><X size={20}/></button>
      <img width="1560" height="1320" src={'/typewink/'+zoom+'-'+lang+(dark?'-dark':'-light')+'.png?v=11'} alt={features.find(f=>f.id===zoom).title}/>
    </dialog>}
  </section>;
}
