import { RefObject, useEffect } from 'react';

const clamp = (n: number) => Math.max(-1, Math.min(1, n));

/**
 * Reports where the visitor is, relative to an element, as x and y from -1 to 1.
 * With a mouse that is the pointer. On touch it is the last touch, or the scroll direction,
 * and it drifts back to the centre when the visitor stops.
 */
export function useGaze(ref: RefObject<Element>, onLook: (x: number, y: number) => void) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let targetX = 0, targetY = 0, x = 0, y = 0;
    let frame = 0;
    let idle = 0;
    let lastScroll = window.scrollY;
    let mouse: { x: number; y: number } | null = null;

    const step = () => {
      x += (targetX - x) * 0.14;
      y += (targetY - y) * 0.14;
      onLook(x, y);
      const settled = Math.abs(targetX - x) + Math.abs(targetY - y) < 0.002;
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(step); };

    const lookAt = (px: number, py: number) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      targetX = clamp((px - box.left - box.width / 2) / (window.innerWidth * 0.4));
      targetY = clamp((py - box.top - box.height / 2) / (window.innerHeight * 0.4));
      wake();
    };
    const relaxSoon = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => { targetX = 0; targetY = 0; wake(); }, 900);
    };

    const onPointer = (e: PointerEvent) => {
      mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
      lookAt(e.clientX, e.clientY);
      if (!mouse) relaxSoon();
    };
    const onScroll = () => {
      const moved = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (mouse) { lookAt(mouse.x, mouse.y); return; }
      targetX = 0.5;
      targetY = moved >= 0 ? 0.9 : -0.9;
      wake();
      relaxSoon();
    };

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(idle);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [ref, onLook]);
}
