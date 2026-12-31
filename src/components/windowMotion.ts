/** macOS-style window movement. Each function returns the animation, or null when the visitor prefers less motion. */

const SIDE_POINTS = 10;
const NECK = 0.025; // half the width of the funnel where it enters the dock, as a share of the window

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const dockIcon = (app: string) => document.querySelector<HTMLElement>(`.tv-app-${app} i`);

/** The window's outline as a funnel towards `x`. `narrow` says how far a point at height t (0 top, 1 bottom) is drawn in. */
function funnel(x: number, narrow: (t: number) => number) {
  const points: string[] = [];
  const add = (from: number, to: number, t: number) => points.push(`${(from + (to - from) * narrow(t)) * 100}% ${t * 100}%`);
  for (let i = 0; i <= SIDE_POINTS; i++) add(0, x - NECK, i / SIDE_POINTS);
  for (let i = SIDE_POINTS; i >= 0; i--) add(1, x + NECK, i / SIDE_POINTS);
  return `polygon(${points.join(', ')})`;
}

/** The genie effect: the bottom narrows towards the dock icon, then the rest is pulled in after it. */
export function genie(win: HTMLElement, app: string, direction: 'in' | 'out') {
  const icon = dockIcon(app);
  if (reduced() || !icon) return null;
  const w = win.getBoundingClientRect();
  const d = icon.getBoundingClientRect();
  const x = Math.min(1 - NECK, Math.max(NECK, (d.left + d.width / 2 - w.left) / w.width));
  return win.animate(
    [
      { transform: 'none', clipPath: funnel(x, () => 0) },
      { transform: 'none', clipPath: funnel(x, (t) => t * t * (3 - 2 * t)), offset: 0.4 },
      { transform: `translateY(${d.top - w.top}px) scaleY(${d.height / w.height})`, clipPath: funnel(x, () => 1) },
    ],
    { duration: 520, easing: 'ease-in-out', fill: 'both', direction: direction === 'in' ? 'normal' : 'reverse' },
  );
}

/** Opening: the window grows out of its dock icon while the icon bounces. */
export function launch(win: HTMLElement, app: string) {
  const icon = dockIcon(app);
  if (reduced() || !icon) return null;
  const w = win.getBoundingClientRect();
  const d = icon.getBoundingClientRect();
  icon.animate(
    [0, -22, 0, -10, 0].map((y) => ({ transform: `translateY(${y}px)`, easing: y ? 'ease-in' : 'ease-out' })),
    { duration: 700 },
  );
  return win.animate(
    [
      { transform: `translate(${d.left - w.left}px, ${d.top - w.top}px) scale(${d.width / w.width}, ${d.height / w.height})`, opacity: 0 },
      { opacity: 1, offset: 0.4 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  );
}

/** Closing: the window shrinks slightly and fades. */
export function dismiss(win: HTMLElement) {
  if (reduced()) return null;
  const { width, height } = win.getBoundingClientRect();
  return win.animate(
    [{ transform: 'none', opacity: 1 }, { transform: `translate(${width * 0.05}px, ${height * 0.05}px) scale(0.9)`, opacity: 0 }],
    { duration: 180, easing: 'ease-in', fill: 'forwards' },
  );
}

/** Where a window sits on the desktop, ready to be used as a keyframe. */
export function place(win: HTMLElement): Keyframe {
  const w = win.getBoundingClientRect();
  const desk = win.parentElement!.getBoundingClientRect();
  return { left: `${w.left - desk.left}px`, top: `${w.top - desk.top}px`, width: `${w.width}px`, height: `${w.height}px`, translate: '0px 0px' };
}

/** Maximising and restoring: the window resizes from its old place to its new one. */
export function resizeFrom(win: HTMLElement, before: Keyframe) {
  return reduced() ? null : win.animate([before, place(win)], { duration: 300, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' });
}
