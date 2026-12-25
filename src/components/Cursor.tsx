import { useEffect, useRef, useState } from 'react';

/**
 * Desktop-only custom cursor. It is purely decorative, ignores pointer events,
 * and is disabled for touch devices and reduced-motion users. The native cursor
 * only hides while this component is active.
 */
export default function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduce) return;
    setEnabled(true);
    document.documentElement.classList.add('has-custom-cursor');

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let rx = x;
    let ry = y;
    let raf = 0;
    let active = true;
    let hovering = false;

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
    };
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null;
      hovering = !!t?.closest('a, button, summary, [data-cursor="grow"], input, select, textarea, label');
      if (ringRef.current) {
        ringRef.current.dataset.hover = hovering ? 'true' : 'false';
      }
    };
    const onDown = () => ringRef.current?.classList.add('is-down');
    const onUp = () => ringRef.current?.classList.remove('is-down');
    const onLeave = () => {
      if (dotRef.current) dotRef.current.style.opacity = '0';
      if (ringRef.current) ringRef.current.style.opacity = '0';
    };
    const onEnter = () => {
      if (dotRef.current) dotRef.current.style.opacity = '1';
      if (ringRef.current) ringRef.current.style.opacity = '1';
    };

    const tick = () => {
      if (!active) return;
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      if (dotRef.current) dotRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      if (ringRef.current) ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);
    raf = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          width: 6,
          height: 6,
          borderRadius: 999,
          background: '#a5f3fc',
          pointerEvents: 'none',
          zIndex: 100,
          willChange: 'transform',
        }}
      />
      <div
        ref={ringRef}
        data-hover="false"
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          width: 34,
          height: 34,
          borderRadius: 999,
          border: '1.5px solid rgba(196,181,253,0.7)',
          pointerEvents: 'none',
          zIndex: 100,
          willChange: 'transform',
          transition: 'width .25s ease, height .25s ease, background-color .25s ease, border-color .25s ease',
        }}
      />
      <style>{`
        [data-hover="true"] { width: 56px !important; height: 56px !important; background: rgba(155,107,255,.14); border-color: rgba(165,243,252,.85); }
        .is-down { width: 24px !important; height: 24px !important; background: rgba(155,107,255,.3); }
      `}</style>
    </>
  );
}
