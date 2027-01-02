import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Globe, Keyboard, PanelLeft, RotateCcw } from 'lucide-react';
import { pauseDelayMs, useInputPreview } from './useInputPreview.js';

const samples = [
  [['Dinner plans', '周末聚餐'], ['What to bring', '准备饮料和水果'], ['Saturday, 6:00 PM', '周六下午 6:00'], ['I’ll bring the drinks.', '饮料我来买。'], ['Could you bring some fruit?', '你带点水果吧。']],
  [['Reading notes', '读书笔记'], ['A favorite chapter', '最喜欢的一章'], ['Friday, 7:30 PM', '周五晚上 7:30'], ['I loved the last chapter.', '我最喜欢最后一章。'], ['I’d read this book again.', '这本书值得再读一遍。']],
  [['This week', '本周安排'], ['Finish the first draft', '写完初稿'], ['Monday, 10:15 AM', '周一上午 10:15'], ['Send the draft to the team this afternoon.', '下午把初稿发给大家。'], ['Finish the draft before lunch.', '午饭前写完初稿。']],
];

function Editor({ initial, t, source, capsLock }) {
  const [value, setValue] = useState(initial);
  const [hint, setHint] = useState(true);
  const [selected, setSelected] = useState(false);
  const input = useRef(null);
  const timer = useRef();
  const composing = useRef(false);
  const mirror = useRef(null);
  const marker = useRef(null);
  const label = useRef(null);
  const onEdit = () => {
    clearTimeout(timer.current);
    setHint(false);
    if (!composing.current) timer.current = setTimeout(() => setHint(true), pauseDelayMs);
  };
  useEffect(() => {
    setHint(true);
    return () => clearTimeout(timer.current);
  }, [source, capsLock]);

  const placeHint = useCallback(() => {
    const text = input.current;
    const point = marker.current;
    const run = mirror.current.firstChild;
    if (!run) return;
    setSelected(text.selectionStart !== text.selectionEnd);
    // An inline marker would break kerning and introduce a wrap opportunity.
    // Measure a collapsed range in the uninterrupted text instead.
    const range = document.createRange();
    range.setStart(run, Math.min(text.selectionEnd, run.length));
    range.collapse(true);
    const rects = range.getClientRects();
    const caret = rects[rects.length - 1];
    const bounds = text.getBoundingClientRect();
    if (!caret || !caret.height) {
      point.hidden = true;
      return;
    }
    const x = caret.left - bounds.left - text.scrollLeft;
    const y = caret.top - bounds.top - text.scrollTop;
    point.hidden = x < -1 || x > bounds.width + 1 || y < -1 || y + caret.height > bounds.height + 1;
    if (point.hidden) return;
    const bubble = label.current;
    const flip = x + bubble.offsetWidth + 6 > bounds.width;
    // Prefer the upper corner. On a wrapped line use free space below
    // when the bubble would cover the previous line of text.
    let below = false;
    if (y >= caret.height && y + caret.height + bubble.offsetHeight + 5 <= bounds.height) {
      const left = x + (flip ? -bubble.offsetWidth - 5 : 5);
      range.selectNodeContents(run);
      const lines = Array.from(range.getClientRects());
      below = lines.some(line => line.bottom <= caret.top + 1 && line.right > bounds.left + left)
        && !lines.some(line => line.top > caret.top + 1);
    }
    point.classList.toggle('below', below);
    point.style.left = x + 'px';
    point.style.top = y + 'px';
    point.style.height = caret.height + 'px';
    point.classList.toggle('flip', flip);
  }, []);
  useLayoutEffect(() => {
    const text = input.current;
    text.setSelectionRange(text.value.length, text.value.length);
    text.addEventListener('selectionchange', placeHint);
    const observer = new ResizeObserver(placeHint);
    observer.observe(text);
    return () => {
      observer.disconnect();
      text.removeEventListener('selectionchange', placeHint);
    };
  }, [placeHint]);
  useLayoutEffect(placeHint, [placeHint, value, source, capsLock, hint]);

  return <div className={'edit-line mode-' + source}>
    <textarea ref={input} aria-label={t('Type here to try TypeWink', '在这里试打')} aria-describedby="demo-instructions" value={value}
      rows={3} maxLength={500} spellCheck="false" autoComplete="off" autoCorrect="off" autoCapitalize="off"
      onChange={e => { setValue(e.target.value); onEdit(); }}
      onScroll={placeHint} onSelect={placeHint} onClick={placeHint}
      onCompositionStart={() => { composing.current = true; onEdit(); }}
      onCompositionEnd={() => { composing.current = false; onEdit(); }} />
    <div className="mirror" ref={mirror} aria-hidden="true">{!value || value.endsWith('\n') ? value+'\u200b' : value}</div>
    <span className="caret" ref={marker} aria-hidden="true" data-on={hint && !selected}>
      <span className="capsule" ref={label}>{capsLock ? '⇪' : source === 1 ? '中' : 'A'}</span>
    </span>
  </div>;
}

export function Demo({ t }) {
  const [note, setNote] = useState(0);
  const defaultMode = t(0, 1);
  const { source, capsLock, current, select } = useInputPreview(defaultMode, 2);
  const [reset, setReset] = useState(0);
  const sample = samples[note];
  return <section id="demo" aria-label={t('Interactive demo', '交互预览')}>
    <div className="window">
      <aside>
        <div className="side-top"><Traffic/><PanelLeft size={18} aria-hidden="true"/></div>
        <b className="side-label">{t('Notes', '备忘录')}</b>
        {samples.map(([name,excerpt], i) => <button key={i} aria-pressed={i === note}
          onClick={() => setNote(i)}>
          <b>{t(...name)}</b><span>{t(...excerpt)}</span>
        </button>)}
      </aside>
      <div className="paper">
        <div className="paper-tools">
          <Traffic/>
          <span className="preview-label"><Globe size={16}/>{t('Input source', '输入法预览')}</span>
          <div className="modes" role="group" aria-label={t('Simulate an input source or Caps Lock', '模拟输入源和大写锁定')}>
            {['English','中文','⇪'].map((name,i) =>
              <button key={i} aria-label={i===2 ? t('Caps Lock','大写锁定') : undefined}
                aria-pressed={current===i} onClick={() => select(i)}>{name}</button>)}
          </div>
          <button className="reset" title={t('Reset demo', '重置演示')} aria-label={t('Reset demo', '重置演示')}
            onClick={() => {setReset(x => x+1);select(defaultMode);setNote(0);}}><RotateCcw size={16}/></button>
        </div>
        <div className="writing">
          <span className="stamp">{t(...sample[2])}</span>
          <h2>{t(...sample[0])}</h2>
          <p>{t(...sample[3])}</p>
          <Editor key={note+'-'+reset} initial={t(...sample[4])} t={t} source={source} capsLock={capsLock}/>
        </div>
        <div className="try" id="demo-instructions"><Keyboard size={17}/>{t('Type on the last line, then pause for 1.2 seconds.', '在最后一行打几个字，停下 1.2 秒试试。')}</div>
      </div>
    </div>
  </section>;
}

function Traffic() {
  return <span className="traffic" aria-hidden="true"><i/><i/><i/></span>;
}
