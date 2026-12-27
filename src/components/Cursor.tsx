import { useEffect, useRef, useState } from 'react';

/**
 * Desktop-only custom cursor: a dot inside a circular pointer.
 *
 * Visibility across light, dark, coloured and image backgrounds:
 * - The dot and the main ring use `mix-blend-mode: difference` with white, so
 *   they invert whatever pixels sit underneath (black on white, white on dark).
 * - A second, non-blended contrast ring adds a dark inner edge and a light
 *   outer edge. At least one of the two always contrasts, even where blending
 *   is limited by a stacking context or an image.
 * - A soft violet tint preserves the Amethyst identity on hover.
 *
 * The cursor is purely decorative, ignores pointer events, stays above
 * content, and is disabled for touch devices and reduced motion. The native
 * cursor is only hidden after this component initializes successfully. Native
 * text-input and selection cursors stay visible over form fields.
 */
export default function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduce) return;

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let rx = x;
    let ry = y;
    let raf = 0;
    let active = true;
    let hovering = false;
    let overTextField = false;
    let visible = true;

    const applyVisibility = () => {
      const show = visible && !overTextField;
      if (dotRef.current) dotRef.current.style.opacity = show ? '1' : '0';
      if (ringRef.current) ringRef.current.style.opacity = show ? '1' : '0';
    };

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
    };
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null;
      hovering = !!t?.closest('a, button, summary, [data-cursor="grow"], label');
      overTextField = !!t?.closest(
        'input, textarea, select, [contenteditable="true"]',
      );
      if (ringRef.current) {
        ringRef.current.dataset.hover = hovering ? 'true' : 'false';
      }
      applyVisibility();
    };
    const onDown = () => ringRef.current?.classList.add('is-down');
    const onUp = () => ringRef.current?.classList.remove('is-down');
    const onLeave = () => {
      visible = false;
      applyVisibility();
    };
    const onEnter = () => {
      visible = true;
      applyVisibility();
    };

    const tick = () => {
      if (!active) return;
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('blur', onLeave);
    window.addEventListener('focus', onEnter);
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);
    raf = requestAnimationFrame(tick);

    // Only hide the native cursor once listeners and the frame loop are ready.
    setEnabled(true);
    document.documentElement.classList.add('has-custom-cursor');

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('focus', onEnter);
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
          background: '#ffffff',
          mixBlendMode: 'difference',
          pointerEvents: 'none',
          zIndex: 1000,
          willChange: 'transform',
          opacity: 0,
          transition: 'opacity .15s ease',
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
          pointerEvents: 'none',
          zIndex: 1000,
          willChange: 'transform',
          opacity: 0,
          transition: 'width .25s ease, height .25s ease, opacity .15s ease',
        }}
      >
        {/* Adaptive blend ring: inverts the pixels underneath. */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 999,
            border: '1.5px solid #ffffff',
            mixBlendMode: 'difference',
            transition: 'background-color .25s ease',
          }}
        />
        {/* Non-blended dual-contrast outline: dark inner edge + light outer edge. */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 999,
            border: '1px solid rgba(0,0,0,0.55)',
            boxShadow: '0 0 0 1px rgba(255,255,255,0.7)',
          }}
        />
        {/* Soft Amethyst tint, kept in normal blend mode. */}
        <div
          className="cursor-ring-tint"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 999,
            background: 'rgba(155,107,255,0)',
            transition: 'background-color .25s ease',
          }}
        />
      </div>
      <style>{`
        [data-hover="true"] .cursor-ring-tint { background: rgba(155,107,255,.18); }
        .is-down { width: 24px !important; height: 24px !important; }
        .is-down .cursor-ring-tint { background: rgba(155,107,255,.34); }
      `}</style>
    </>
  );
}
