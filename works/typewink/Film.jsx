import React, { useImperativeHandle, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';

export function Film({ ref, t }) {
  const player = useRef(null);
  const [status, setStatus] = useState('idle');
  const title = t('TypeWink in action', 'TypeWink 使用演示');
  const source = t('/typewink/film.mp4?v=11', '/typewink/film.zh.mp4?v=11');
  const poster = t('/typewink/film.webp', '/typewink/film.zh.webp');
  const [activePoster, setActivePoster] = useState(poster);
  const replay = status === 'ended';
  const failed = status === 'error';

  // Both entry points play the same inline video. A link to #film alone
  // should never start playback or download the movie.
  function play() {
    const video = player.current;
    // Pick the language on play or replay so switching the page language
    // mid-film never interrupts playback or loads a second soundtrack.
    if (video.getAttribute('src') !== source || video.error) video.src = source;
    // Updating the poster mid-playback can pause video in WebKit.
    setActivePoster(poster);
    setStatus('active');
    video.play().catch(error => {
      if (error.name !== 'AbortError') setStatus('error');
    });
  }
  useImperativeHandle(ref, () => ({ play }));

  return <section className="wrap film" id="film" aria-label={title}>
    <video ref={player} width="1920" height="1080" playsInline preload="none"
      poster={status === 'active' ? activePoster : poster} controls={status === 'active'}
      aria-label={t('Wait, did I switch back? See how TypeWink shows your input source beside the cursor while you think, switch apps or click back into a text field.',
        '我刚才切回中文了吗？停下来想一想、切换 App 或点回输入框时，TypeWink 会在光标旁显示当前输入法。')}
      onError={()=>setStatus('error')}
      onEnded={event=>{
        event.currentTarget.currentTime = 0;
        setStatus('ended');
      }}>
      <track kind="captions" src="/typewink/film.en.vtt?v=11" srcLang="en" label="English"/>
      <track kind="captions" src="/typewink/film.zh.vtt?v=11" srcLang="zh-Hans" label="简体中文"/>
    </video>
    {status !== 'active' && <button className="film-play" onClick={play}
      aria-label={failed ? t('Retry video','重新加载短片') : replay ? t('Replay film','重播短片') : t('Play film with music, 36 seconds','播放带配乐的短片，36 秒')}>
      <span>{replay || failed ? <RotateCcw/> : <Play fill="currentColor"/>}</span>
      <small>{failed ? t('Retry','重新加载') : replay ? t('Replay','重播') : '0:36'}</small>
    </button>}
  </section>;
}
