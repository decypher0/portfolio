import { RefObject, useCallback, useEffect, useRef } from 'react';
import { Point, Pose, Prop, Scene, chapters, ride, tricks } from './poses';
import { useGaze } from './useGaze';

/** Written by the page as it scrolls, read by the character on every frame. */
export interface Ride { chapter: string; side: number; wide: boolean; reach: number; visible: boolean; y: number }

const PAUSE_BEFORE_TRICK = 1.8; // seconds without scrolling
const TORSO = 38;

/** Where the elbow or knee goes, bending away from the body. */
function joint(a: Point, b: Point, l1: number, l2: number, out: number): Point {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.1), l1 + l2 - 0.1);
  const len = Math.hypot(dx, dy) || 1;
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const mx = a[0] + (dx / len) * along, my = a[1] + (dy / len) * along;
  const px = (-dy / len) * off, py = (dx / len) * off;
  return px * out + py * 0.3 > 0 ? [mx + px, my + py] : [mx - px, my - py];
}
/** Keeps a hand or foot within reach of its limb. */
function within(a: Point, b: Point, max: number): Point {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return d <= max ? b : [a[0] + ((b[0] - a[0]) * max) / d, a[1] + ((b[1] - a[1]) * max) / d];
}
const f = (n: number) => n.toFixed(2);

function Figure({ halo }: { halo?: boolean }) {
  return (
    <g className={halo ? 'jr-halo' : undefined}>
      <path data-p="legL" className="jr-leg" /><path data-p="legR" className="jr-leg" />
      <path data-p="shoeL" className="jr-shoe" d="M-6 -4h9q5 1 5 6h-16q-2-5 2-6z" />
      <path data-p="shoeR" className="jr-shoe" d="M-6 -4h9q5 1 5 6h-16q-2-5 2-6z" />
      <g data-p="torso">
        <path d="M-15 -32q1-7 9-7h12q8 0 9 7l2 34q-17 5-34 0z" fill="#cf9a5c" />
        <path d="M-7 -39h14l-6 25h-2z" fill="#1f1c4d" />
        <path d="M-7 -39l-4 9 9 17M7 -39l4 9-9 17" fill="none" stroke="#a87538" strokeWidth="1.600" strokeLinejoin="round" />
        <circle cx="0" cy="-6" r="1.300" fill="#a87538" />
      </g>
      <g data-p="head">
        <path d="M43 66h14v14q-7 6-14 0z" fill="#8f5637" />
        <circle cx="26" cy="51" r="5" fill="#9c603f" /><circle cx="74" cy="51" r="5" fill="#9c603f" />
        <path d="M27 40c0-16 46-16 46 0v14c0 15-11 24-23 24S27 69 27 54z" fill="#b0714c" />
        <path d="M27 50c2 6 5 9 9 9 4-3 24-3 28 0 4 0 7-3 9-9v6c0 15-11 24-23 24S27 71 27 56z" fill="#1d1a2e" />
        <path data-p="mouth" d="M-9 0c5 2.500 13 2.500 18 0-1 6-5 8-9 8s-8-2-9-8z" fill="#fff" />
        <path d="M25 44c-4-16 6-29 24-29 17-1 29 9 26 29-2-6-3-10-6-13-10 3-27 2-36-3-4 4-6 9-8 16z" fill="#1d1a2e" />
        <path d="M33 38c4-3 8-3 12-1M55 37c4-2 8-2 12 1" stroke="#1d1a2e" strokeWidth="3" strokeLinecap="round" fill="none" />
        <g className="jr-blink">
          <ellipse cx="39.500" cy="47" rx="6.500" ry="5.800" fill="#fff" /><ellipse cx="60.500" cy="47" rx="6.500" ry="5.800" fill="#fff" />
          <g data-p="eyes"><circle cx="39.500" cy="47" r="3" fill="#17153a" /><circle cx="60.500" cy="47" r="3" fill="#17153a" /></g>
        </g>
      </g>
    </g>
  );
}

const Arms = ({ halo }: { halo?: boolean }) => (
  <g className={halo ? 'jr-halo' : undefined}>
    {['L', 'R'].map((s) => (
      <g key={s}><path data-p={`arm${s}`} className="jr-arm" /><circle data-p={`hand${s}`} r="5.500" fill="#b0714c" /></g>
    ))}
  </g>
);

/** Held or worn things. Each is drawn around its own (0, 0) and hidden until a pose asks for it. */
const Things = () => (
  <>
    <g data-prop="umbrella">
      <path d="M0 6V-76" className="jr-dark-part" strokeWidth="3" strokeLinecap="round" />
      <path d="M-52 -58a52 40 0 0 1 104 0q-9-8-17 0-9-8-18 0-8-7-17 0-9-7-17 0-9-8-18 0-8-8-17 0z" fill="#5b34e6" />
      <path d="M-17 -58q0-28 17-40 17 12 17 40-8-7-17 0-9-7-17 0z" fill="#7a59f0" />
    </g>
    {[0, 1, 2, 3].map((i) => <path key={i} data-prop={`drop${i}`} d="M0 -5q5 7 0 9-5-2 0-9z" fill="#4a8fd6" />)}
    <g data-prop="board">
      <path d="M-14 24l-7 56M14 24l7 56" stroke="#8a5a2b" strokeWidth="4" strokeLinecap="round" />
      <rect x="-31" y="-24" width="62" height="49" rx="4" fill="#1f5b4d" stroke="#8a5a2b" strokeWidth="4" />
      <path d="M-20 -10l4 4 7-8M-20 7l4 4 7-8M-2 -8h20M-2 9h14" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <g data-prop="robot">
      <path d="M0 -20v-9" className="jr-dark-part" strokeWidth="3" /><circle cy="-31" r="4" fill="#f0a43a" />
      <rect x="-20" y="-20" width="40" height="31" rx="10" fill="#c2307f" /><rect x="-14" y="-13" width="28" height="16" rx="7" fill="#17153a" />
      <circle cx="-6" cy="-5" r="3" fill="#8df0e0" /><circle cx="6" cy="-5" r="3" fill="#8df0e0" />
      <path d="M-9 14h18l-4 9h-10z" fill="#8f1f5b" /><path d="M-5 27h10M-3 32h6" stroke="#f0a43a" strokeWidth="3" strokeLinecap="round" />
    </g>
    <g data-prop="car">
      <path d="M-54 -13q0-15 17-17l14-1q4 9 24 9t17-9h5l6-13h4l-3 14q23 1 25 17v5q0 4-5 4h-99q-5 0-5-4z" fill="#e0523f" />
      <path d="M-54 -14h108" stroke="#b83a2a" strokeWidth="3" /><circle cx="50" cy="-20" r="4" fill="#ffe08a" />
      <circle cx="-31" cy="-4" r="11" fill="#17153a" /><circle cx="32" cy="-4" r="11" fill="#17153a" />
      <circle cx="-31" cy="-4" r="4.500" fill="#d9d5ee" /><circle cx="32" cy="-4" r="4.500" fill="#d9d5ee" />
    </g>
    <g data-prop="book">
      <path d="M0 -6q-10-5-24-3l-2 16q14-2 26 4 12-6 26-4l-2-16q-14-2-24 3z" fill="#5b34e6" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M0 -9q-9-4-20-3l-2 15q12-1 22 4 10-5 22-4l-2-15q-11-1-20 3z" fill="#fff" stroke="#d9d0fb" strokeWidth="1" />
      <path d="M0 -8v14M-16 -7q6-1 11 1M-17 -2q6-1 12 2M5 -6q5-2 11-1M5 0q6-3 12-2" stroke="#a99af0" strokeWidth="1.600" strokeLinecap="round" fill="none" />
    </g>
    <g data-prop="laptop">
      <rect x="-19" y="-13" width="38" height="23" rx="3.500" fill="#dfe1ec" stroke="#8d90a8" strokeWidth="1.800" /><rect x="-23" y="9" width="46" height="4.500" rx="2.200" fill="#8d90a8" />
      <path d="M-5 -6l-5 5 5 5M5 -6l5 5-5 5M1.500 -7l-3 12" fill="none" stroke="#5b34e6" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <g data-prop="cup">
      <path d="M-8 -11h15v11q0 6-6 6h-3q-6 0-6-6z" fill="#fff" stroke="#17153a" strokeWidth="2" /><path d="M7 -8q7 0 6 5t-7 4" fill="none" stroke="#17153a" strokeWidth="2" />
      <path d="M-4 -16q-3-4 0-8t0-8M3 -16q-3-4 0-8t0-8" fill="none" stroke="#a7a3c4" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g data-prop="cap">
      <path d="M-13 -1v8q13 7 26 0v-8z" className="jr-cap-under" /><path d="M0 -13l30 10L0 7l-30-10z" className="jr-cap-top" />
      <path d="M0 -3l22 4v11" fill="none" stroke="#f0a43a" strokeWidth="2.500" /><circle cx="22" cy="14" r="3" fill="#f0a43a" />
    </g>
    <rect data-prop="ball0" x="-7" y="-7" width="14" height="14" rx="3" fill="#5b34e6" />
    <circle data-prop="ball1" r="8" fill="#e0523f" strokeDasharray="10 40" stroke="#fff" strokeWidth="2" />
    <path data-prop="ball2" d="M0 -9l9 16h-18z" fill="#0b8576" stroke="#0b8576" strokeWidth="3" strokeLinejoin="round" />
    {['{ }', '</>', ';', '( )'].map((s, i) => <text key={s} data-prop={`code${i}`} className="jr-code">{s}</text>)}
  </>
);

/** A small drawn Gaurav who rides the line, acts out each chapter, and plays tricks when the visitor pauses. */
export default function Buddy({ ride: state }: { ride: RefObject<Ride> }) {
  const svg = useRef<SVGSVGElement>(null);
  const gaze = useRef<Point>([0, 0]);
  const requested = useRef(false);
  const look = useCallback((x: number, y: number) => { gaze.current = [x, y]; }, []);
  useGaze(svg, look);

  useEffect(() => {
    const el = svg.current!;
    const parts: Record<string, Element[]> = {};
    el.querySelectorAll('[data-p]').forEach((n) => { (parts[n.getAttribute('data-p')!] ??= []).push(n); });
    const things = new Map(Array.from(el.querySelectorAll<SVGElement>('[data-prop]')).map((n) => [n.dataset.prop!, n]));
    const thread = el.querySelector('.jr-thread')!;
    const body = Array.from(el.querySelectorAll('.jr-body'));
    const set = (name: string, attr: string, value: string) => parts[name].forEach((n) => n.setAttribute(attr, value));
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let now: Pose | null = null;
    const shown = new Map<string, Required<Prop>>();

    const draw = (goal: Pose, blend: number) => {
      const from = now ?? goal;
      const mix = (a: number, b: number, k = blend) => a + (b - a) * k;
      const pair = (a: Point, b: Point): Point => [mix(a[0], b[0]), mix(a[1], b[1])];
      const root = goal.quick ? 1 : blend;
      now = {
        ...goal,
        x: mix(from.x, goal.x, root), y: mix(from.y, goal.y, root), rot: mix(from.rot, goal.rot, root),
        hipX: mix(from.hipX, goal.hipX), hipY: mix(from.hipY, goal.hipY), lean: mix(from.lean, goal.lean),
        head: mix(from.head, goal.head), mouth: mix(from.mouth, goal.mouth), sit: mix(from.sit, goal.sit),
        handL: pair(from.handL, goal.handL), handR: pair(from.handR, goal.handR),
        footL: pair(from.footL, goal.footL), footR: pair(from.footR, goal.footR),
        look: pair(from.look ?? gaze.current, goal.look ?? gaze.current),
      };
      const p = now;
      const a = (p.lean * Math.PI) / 180;
      const onTorso = (x: number, y: number): Point =>
        [p.hipX + x * Math.cos(a) - y * Math.sin(a), p.hipY + x * Math.sin(a) + y * Math.cos(a)];

      body.forEach((n) => n.setAttribute('transform', `translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.rot)})`));
      set('torso', 'transform', `translate(${f(p.hipX)} ${f(p.hipY)}) rotate(${f(p.lean)})`);
      const neck = onTorso(0, -TORSO);
      set('head', 'transform', `translate(${f(neck[0])} ${f(neck[1])}) rotate(${f(p.lean * 0.5 + p.head)}) scale(.92) translate(-50 -77)`);
      set('eyes', 'transform', `translate(${f(p.look![0] * 3.4)} ${f(p.look![1] * 2.8)})`);
      set('mouth', 'transform', `translate(50 64) scale(1 ${f(p.mouth)})`);

      const hands: Point[] = [];
      ([['L', -1, p.handL, p.footL], ['R', 1, p.handR, p.footR]] as const).forEach(([s, out, handGoal, footGoal]) => {
        const shoulder = onTorso(out * 14, -TORSO + 7);
        const hand = within(shoulder, handGoal, 41);
        const elbow = joint(shoulder, hand, 21, 21, out);
        hands.push(hand);
        set(`arm${s}`, 'd', `M${shoulder.map(f)}L${elbow.map(f)}L${hand.map(f)}`);
        set(`hand${s}`, 'cx', f(hand[0])); set(`hand${s}`, 'cy', f(hand[1]));
        const hip: Point = [p.hipX + out * 7, p.hipY];
        const thigh = 22 - 14 * p.sit;
        const foot = within(hip, footGoal, thigh + 22);
        const knee = joint(hip, foot, thigh, 22, out);
        set(`leg${s}`, 'd', `M${hip.map(f)}L${knee.map(f)}L${foot.map(f)}`);
        set(`shoe${s}`, 'transform', `translate(${foot.map(f)}) scale(${out} 1)`);
      });

      things.forEach((node, name) => {
        const want = goal.props[name];
        const had = shown.get(name);
        if (!want && !had) return;
        const target = want
          ? { r: 0, s: 1, o: 1, ...want }
          : { ...had!, s: 0 };
        // Things arrive in place and grow, rather than sliding in from where they were last.
        const next = had
          ? { ...target, s: mix(had.s, target.s) }
          : { ...target, s: still ? 1 : 0 };
        if (had && want && !goal.quick) { next.x = mix(had.x, target.x, Math.min(1, blend * 2)); next.y = mix(had.y, target.y, Math.min(1, blend * 2)); }
        if (!want && next.s < 0.03) { shown.delete(name); node.setAttribute('visibility', 'hidden'); return; }
        shown.set(name, next);
        node.setAttribute('visibility', 'visible');
        node.setAttribute('opacity', f(next.o));
        node.setAttribute('transform', `translate(${f(next.x)} ${f(next.y)}) rotate(${f(next.r)}) scale(${f(next.s)})`);
      });

      if (goal.thread) {
        const t = (p.rot * Math.PI) / 180;
        const local: Point = goal.thread.from === 'feet' ? [0, -4] : goal.thread.x >= 0 ? hands[1] : hands[0];
        const x = p.x + local[0] * Math.cos(t) - local[1] * Math.sin(t);
        const y = p.y + local[0] * Math.sin(t) + local[1] * Math.cos(t);
        const g = goal.thread.grown;
        thread.setAttribute('d', `M${f(x)} ${f(y)}L${f(mix(x, goal.thread.x, g))} ${f(mix(y, goal.thread.y, g))}`);
      }
      thread.setAttribute('visibility', goal.thread ? 'visible' : 'hidden');
    };

    let frame = 0, last = performance.now(), lastY = state.current!.y;
    let paused = 0, speed = 0, clock = 0;
    let trick = '', trickTime = 0;
    let bag: string[] = [];

    const nextTrick = (wide: boolean) => {
      // Go through every trick in a random order before repeating one.
      if (!bag.length) {
        const all = Object.keys(tricks).filter((k) => wide || !tricks[k].wideOnly);
        bag = all.map((k) => [Math.random(), k] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
        if (bag[0] === trick) bag.reverse();
      }
      return bag.shift()!;
    };

    let playing = false;
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      const s = state.current!;
      const moved = s.y - lastY;
      lastY = s.y;
      if (!s.visible) { paused = 0; playing = false; return; }

      speed += ((dt ? moved / dt / 1000 : 0) - speed) * 0.18;
      clock += dt;
      paused = Math.abs(moved) > 0.5 ? 0 : paused + dt;
      const scene: Scene = { ...s, speed: Math.max(-1, Math.min(1, speed / 2)) };

      if (paused === 0) playing = false;
      if (!playing && (paused > PAUSE_BEFORE_TRICK || requested.current)) {
        playing = true; trick = nextTrick(s.wide); trickTime = 0;
      }
      requested.current = false;

      let pose: Pose;
      if (playing) {
        trickTime += dt;
        pose = tricks[trick].act(trickTime, scene);
        if (trickTime > tricks[trick].seconds) { playing = false; paused = -0.8; }
      } else if (Math.abs(speed) > 1.3) pose = ride(clock, scene);
      else pose = (chapters[s.chapter] ?? chapters.hello)(clock, scene);
      if (!playing) pose.lean += scene.speed * 8;
      el.dataset.doing = playing ? trick : s.chapter;
      draw(pose, 1 - Math.exp(-dt * 13));
    };

    if (still) {
      // No motion wanted: hold one pose per chapter and change it only as the page scrolls.
      const hold = () => {
        const s = state.current!;
        now = null;
        el.dataset.doing = s.chapter;
        for (let i = 0; i < 2; i++) draw((chapters[s.chapter] ?? chapters.hello)(1, { ...s, speed: 0 }), 1);
      };
      const later = () => requestAnimationFrame(() => requestAnimationFrame(hold));
      hold();
      window.addEventListener('scroll', later, { passive: true });
      return () => window.removeEventListener('scroll', later);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state]);

  return (
    <svg ref={svg} viewBox="-50 -150 100 150" className="jr-buddy" aria-hidden="true" onClick={() => { requested.current = true; }}>
      <path className="jr-thread" visibility="hidden" />
      <rect className="jr-deck" x="-34" y="-1" width="68" height="9" rx="4.500" />
      <g className="jr-body"><Figure halo /><Arms halo /></g>
      <g className="jr-body"><Figure /></g>
      <g className="jr-things"><Things /></g>
      <g className="jr-body"><Arms /></g>
    </svg>
  );
}
