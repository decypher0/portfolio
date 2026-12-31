// Turns the page layout into a Git-style graph. Sections with data-branch leave the main line
// at their top and rejoin it at their bottom. Everything runs downwards, so scrolling can
// reveal the whole drawing with one growing rectangle.

export type Lane = 'main' | 'left' | 'right';
export interface Segment { y0: number; y1: number; x0: number; x1: number; color: string }
export interface Dot { x: number; y: number; color: string; el: HTMLElement }
export interface Graph {
  width: number; height: number; start: number; end: number;
  lines: { d: string; color: string }[];
  dots: Dot[];
  route: Segment[];
  scenes: { y: number; name: string }[];
  wide: boolean;
  reach: number;      // from a branch to the main line, in the character's own units
  clearance: number;  // how far below the photo the character first appears
}

/** Must match the .jr-buddy sizes in journey.css, which are 150 units tall. */
const BUDDY_SCALE = { wide: 165 / 150, narrow: 86 / 150 };

/** Defined for light and dark in journey.css. */
const COLORS: Record<string, string> = Object.fromEntries(
  ['main', 'education', 'work', 'projects', 'learning', 'papers'].map((name) => [name, `var(--line-${name})`]),
);

const curve = (s: Segment) => {
  const mid = (s.y0 + s.y1) / 2;
  return `M${s.x0} ${s.y0}C${s.x0} ${mid} ${s.x1} ${mid} ${s.x1} ${s.y1}`;
};

export function xAt(route: Segment[], y: number): { x: number; color: string } {
  const s = route.find((r) => y <= r.y1) ?? route[route.length - 1];
  if (y <= s.y0 || s.x0 === s.x1) return { x: s.x0, color: s.color };
  const goal = Math.min(1, (y - s.y0) / (s.y1 - s.y0));
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) {
    const t = (lo + hi) / 2;
    if (1.5 * t * (1 - t) + t ** 3 < goal) lo = t; else hi = t;
  }
  return { x: s.x0 + (s.x1 - s.x0) * (3 * lo * lo - 2 * lo ** 3), color: s.color };
}

export function buildGraph(root: HTMLElement): Graph | null {
  const width = root.clientWidth;
  const height = root.offsetHeight;
  const top = root.getBoundingClientRect().top;
  const wide = width >= 900;
  const spread = wide ? Math.min(170, width * 0.12) : 0;
  const lanes: Record<Lane, number> = wide
    ? { main: width / 2, left: width / 2 - spread, right: width / 2 + spread }
    : { main: 24, left: 43, right: 62 };
  const twigAt = (x: number) => (wide ? (x + lanes.main) / 2 : lanes.right);
  const bend = wide ? 130 : 80;

  const origin = root.querySelector('.jr-disc');
  const today = root.querySelector('[data-today]');
  if (!origin || !today) return null;
  const start = origin.getBoundingClientRect().bottom - top;
  const todayBox = today.getBoundingClientRect();
  const end = todayBox.top + todayBox.height / 2 - top;

  const straightFrom = start + bend;
  const first: Segment = { y0: start, y1: straightFrom, x0: width / 2, x1: lanes.main, color: COLORS.main };
  const lines = [{ d: `${curve(first)}V${end}`, color: COLORS.main }];
  const route: Segment[] = [first];
  let y = straightFrom;

  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-branch]'));
  let workOpened = false;
  sections.forEach((section) => {
    const box = section.getBoundingClientRect();
    const color = COLORS[section.dataset.branch!];
    const x = lanes[section.dataset.lane as Lane];
    const y0 = box.top - top, y1 = box.bottom - top;
    const out: Segment = { y0, y1: y0 + bend, x0: lanes.main, x1: x, color };
    const back: Segment = { y0: y1 - bend, y1, x0: x, x1: lanes.main, color };
    route.push({ y0: y, y1: y0, x0: lanes.main, x1: lanes.main, color: COLORS.main });
    route.push(out);
    let from = out.y1;
    // A twig leaves the branch towards the main line and comes back to it.
    section.querySelectorAll<HTMLElement>('[data-twig]').forEach((twig) => {
      const area = twig.getBoundingClientRect();
      const t0 = area.top - top, t1 = area.bottom - top, turn = bend * 0.6;
      const tx = twigAt(x), tone = COLORS[twig.dataset.twig!];
      const away: Segment = { y0: t0, y1: t0 + turn, x0: x, x1: tx, color: tone };
      const home: Segment = { y0: t1 - turn, y1: t1, x0: tx, x1: x, color: tone };
      route.push({ y0: from, y1: t0, x0: x, x1: x, color }, away, { y0: away.y1, y1: home.y0, x0: tx, x1: tx, color: tone }, home);
      lines.push({ d: `${curve(away)}V${home.y0}`, color: tone }, { d: curve(home), color: tone });
      from = t1;
    });
    route.push({ y0: from, y1: back.y0, x0: x, x1: x, color }, back);
    y = y1;
    lines.push({ d: `${curve(out)}V${back.y0}`, color }, { d: curve(back), color });
    // The job is still going, so its line keeps running beside everything until today.
    if (section.dataset.branch === 'work' && !workOpened) {
      workOpened = true;
      const join: Segment = { y0: end - bend, y1: end, x0: x, x1: lanes.main, color };
      lines.push({ d: `M${x} ${out.y1}V${join.y0}`, color }, { d: curve(join), color });
    }
  });
  route.push({ y0: y, y1: end, x0: lanes.main, x1: lanes.main, color: COLORS.main });

  const dots = Array.from(root.querySelectorAll<HTMLElement>('[data-commit]')).map((el) => {
    const section = el.closest<HTMLElement>('[data-branch]')!;
    const twig = el.closest<HTMLElement>('[data-twig]');
    const x = lanes[section.dataset.lane as Lane];
    const heading = (el.querySelector('h2, h3') ?? el).getBoundingClientRect();
    return {
      el,
      x: twig ? twigAt(x) : x,
      y: heading.top - top + Math.min(heading.height / 2, wide ? 26 : 18),
      color: COLORS[twig?.dataset.twig ?? section.dataset.branch!],
    };
  });

  const scenes = Array.from(root.querySelectorAll<HTMLElement>('[data-scene]')).map((el) => {
    const isSection = el.tagName === 'SECTION';
    return { name: el.dataset.scene!, y: el.getBoundingClientRect().top - top + (isSection ? bend * 0.7 : 0) };
  });
  const scale = wide ? BUDDY_SCALE.wide : BUDDY_SCALE.narrow;

  return {
    width, height, start, end, lines, dots, route, scenes, wide,
    reach: spread / scale, clearance: 150 * scale + 10,
  };
}
