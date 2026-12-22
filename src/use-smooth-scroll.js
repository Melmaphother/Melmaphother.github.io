import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

export function useSmoothScroll({ allowNestedScroll = false } = {}) {
  useEffect(() => {
    const desktopScroll = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    );
    let lenis;

    function syncScroll() {
      lenis?.destroy();
      lenis = undefined;
      if (!desktopScroll.matches) return;

      lenis = new Lenis({
        lerp: 0.11,
        wheelMultiplier: 0.95,
        smoothWheel: true,
        syncTouch: false,
        autoRaf: true,
        anchors: true,
        allowNestedScroll,
      });
    }

    syncScroll();
    desktopScroll.addEventListener('change', syncScroll);
    return () => {
      desktopScroll.removeEventListener('change', syncScroll);
      lenis?.destroy();
    };
  }, [allowNestedScroll]);
}
