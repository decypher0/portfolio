import { useCallback, useEffect, useRef } from 'react';
import Cutout from './Cutout';
import { useGaze } from './useGaze';
import type { World, character } from './worlds/character';

type Look = { canvas: HTMLElement; art?: Awaited<ReturnType<typeof character>> };

const WORLDS: World[] = ['3d', '2d', 'sketch', 'bricks'];
const PHOTO_MS = 3500, WORLD_MS = 4200, GLITCH_MS = 480;

/** Jagged strips of two pictures swap places, with a cyan and a magenta edge. */
function glitch(from: HTMLElement, to: HTMLElement, t: number) {
  const next: string[] = [], last: string[] = [];
  for (let y = 0; y < 100;) {
    const h = 4 + Math.random() * 13;
    (Math.random() < t ? next : last).push(`0% ${y}%,100% ${y}%,100% ${y + h}%,0% ${y + h}%,0% ${y}%`);
    y += h;
  }
  const cut = (strips: string[]) => (strips.length ? `polygon(0% 0%,${strips.join(',0% 0%,')},0% 0%)` : 'inset(100%)');
  for (const [el, strips] of [[to, next], [from, last]] as const) {
    el.style.clipPath = cut(strips);
    el.style.translate = `${((Math.random() - 0.5) * 9).toFixed(1)}% 0`;
    el.style.filter = 'drop-shadow(-5px 0 0 #18d8e8) drop-shadow(5px 0 0 #ff3d94)';
  }
}
const show = (el: HTMLElement, on: boolean) => { el.style.visibility = on ? 'visible' : 'hidden'; };
const settle = (el: HTMLElement) => { el.style.clipPath = el.style.translate = el.style.filter = ''; };

/**
 * The main portrait. It starts as the real photo, then jumps between a 3D, a 2D, a pencil and a toy-brick Gaurav.
 * The worlds load after the page, one at a time. Without WebGL, or with reduced motion, the photo stays.
 */
export default function Portrait() {
  const box = useRef<HTMLButtonElement>(null);
  const gaze = useRef({ x: 0, y: 0 });
  const jump = useRef(() => {});
  useGaze(box, useCallback((x: number, y: number) => { gaze.current = { x, y }; }, []));

  useEffect(() => {
    const el = box.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let gone = false, seen = true, frame = 0, shape = -1, slow = 0, before = 0, light = false;
    let shown: Look = { canvas: el.querySelector('img')! }, leaving: Look | null = null;
    let index = -1, switchedAt = 0, due = performance.now() + PHOTO_MS, wanted = false;
    const ready: (Look | undefined)[] = [];
    let building = false, broken = false;

    const prepare = async (i: number) => {
      if (building || broken || ready[i]) return;
      building = true;
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      el.querySelector('.jr-cutout')!.append(canvas);
      try {
        const { character: build } = await import('./worlds/character');
        const art = await build(canvas, WORLDS[i]);
        if (light) art.lighten();
        if (gone) art.dispose(); else ready[i] = { canvas, art };
      } catch {
        broken = true; // no WebGL here: stay with what we have
        canvas.remove();
      }
      building = false;
    };

    const finish = () => {
      if (!leaving) return;
      settle(leaving.canvas); settle(shown.canvas);
      show(leaving.canvas, false);
      leaving = null;
    };
    const hop = (now: number) => {
      let next = (index + 1) % WORLDS.length;
      if (!ready[next] && broken) next = 0; // only some worlds could be built
      const look = ready[next];
      if (!look || look === shown) return;
      finish();
      leaving = shown; shown = look; index = next; shape = -1; wanted = false;
      shown.art!.size();
      show(shown.canvas, true);
      switchedAt = now; due = now + WORLD_MS;
    };

    const paint = (look: Look, now: number) => {
      if (!look.art) return;
      const t = now / 1000, blink = t % 3.7;
      look.art.blink(blink < 0.16 ? Math.sin((blink / 0.16) * Math.PI) : 0);
      look.art.look(gaze.current.x, gaze.current.y);
      look.art.draw(t);
    };
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      if (!building && !ready[(index + 1) % WORLDS.length]) void prepare((index + 1) % WORLDS.length);
      if (now > due || wanted) hop(now);
      paint(shown, now);
      if (leaving) {
        paint(leaving, now);
        const t = (now - switchedAt) / GLITCH_MS, s = Math.floor(t * 9);
        if (t >= 1) finish();
        else if (s !== shape) { shape = s; glitch(leaving.canvas, shown.canvas, t); }
      }
      // too heavy for this device? draw fewer pixels
      if (!light && shown.art && !leaving && !building && now - before < 250) {
        slow = Math.max(0, slow + (now - before > 26 ? 1 : -0.5));
        if (slow > 40) { light = true; ready.forEach((r) => r?.art?.lighten()); }
      }
      before = now;
    };
    const run = () => {
      const on = seen && !document.hidden;
      if (on && !frame) { due = Math.max(due, performance.now() + 1500); frame = requestAnimationFrame(step); }
      if (!on && frame) { cancelAnimationFrame(frame); frame = 0; finish(); }
    };

    jump.current = () => { wanted = true; };
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    const resize = () => shown.art?.size();
    const start = () => { watch.observe(el); document.addEventListener('visibilitychange', run); window.addEventListener('resize', resize); };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });

    return () => {
      gone = true;
      jump.current = () => {};
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener('load', start);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', run);
      ready.forEach((r) => { r?.art?.dispose(); });
      el.querySelectorAll('canvas').forEach((c) => c.remove());
      const photo = el.querySelector('img');
      if (photo) { settle(photo); show(photo, true); }
    };
  }, []);

  return (
    <button ref={box} type="button" className="jr-portrait" aria-label="Portrait of Gaurav. Show it in another style." onClick={() => jump.current()}>
      <Cutout />
    </button>
  );
}
