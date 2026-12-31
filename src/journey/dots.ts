// Pictures made of dots. Each returns where its dots go inside a box of w by h.
// When a picture stands for a number, the number of dots is that number.

export interface Dot { x: number; y: number; r: number; pale?: boolean; accent?: boolean }
export interface Label { x: number; y: number; text: string }
export interface Picture { dots: Dot[]; labels?: Label[] }

/** Exactly n dots in rows that fill the box. */
function grid(n: number, w: number, h: number, fill = 0.32): Dot[] {
  const cols = Math.ceil(Math.sqrt((n * w) / h));
  const rows = Math.ceil(n / cols);
  const step = Math.min(w / cols, h / rows);
  const x0 = (w - step * (cols - 1)) / 2, y0 = (h - step * (rows - 1)) / 2;
  return Array.from({ length: n }, (_, i) => ({
    x: x0 + (i % cols) * step, y: y0 + Math.floor(i / cols) * step, r: step * fill,
  }));
}

/** Fills whatever paint draws, in a 100 by 100 box, with dots. */
function filled(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void, across = 46): Dot[] {
  const size = Math.min(w, h);
  const step = size / across;
  const canvas = document.createElement('canvas');
  const res = 4; // sample points per dot
  canvas.width = Math.ceil((w / step) * res); canvas.height = Math.ceil((h / step) * res);
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  const scale = (across * res) / 100;
  c.translate((canvas.width - 100 * scale) / 2, (canvas.height - 100 * scale) / 2);
  c.scale(scale, scale);
  c.lineCap = c.lineJoin = 'round';
  paint(c);
  const { data } = c.getImageData(0, 0, canvas.width, canvas.height);
  const dots: Dot[] = [];
  for (let y = res / 2; y < canvas.height; y += res) {
    for (let x = res / 2; x < canvas.width; x += res) {
      const at = (Math.floor(y) * canvas.width + Math.floor(x)) * 4;
      if (data[at + 3] > 110) dots.push({ x: (x / res) * step, y: (y / res) * step, r: step * 0.36, accent: data[at] > 128 });
    }
  }
  return dots;
}

/** Black paint gives normal dots, white paint gives accent dots. */
const shape = (body: string, accent = '', line = 0, across?: number) => (w: number, h: number): Picture => ({
  dots: filled(w, h, (c) => {
    const draw = (d: string, color: string) => {
      if (!d) return;
      c.fillStyle = c.strokeStyle = color;
      if (line) { c.lineWidth = line; c.stroke(new Path2D(d)); } else c.fill(new Path2D(d), 'evenodd');
    };
    draw(body, '#000'); draw(accent, '#fff');
  }, across),
});

const text = (value: string) => (w: number, h: number): Picture => ({
  dots: filled(w, h, (c) => {
    c.font = '700 40px "Familjen Grotesk", sans-serif';
    c.font = `700 ${(40 * (w / Math.min(w, h)) * 96) / c.measureText(value).width}px "Familjen Grotesk", sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(value, 50, 52);
  }, 40),
});

const tools = ['Zoom', 'DocuSign', 'Vertex Tax', 'Survey Sparrow', 'Verisk'];
function connected(w: number, h: number): Picture {
  const dots: Dot[] = [], labels: Label[] = [];
  const size = Math.min(w, h);
  const blob = (cx: number, cy: number, radius: number, accent: boolean) => {
    for (let i = 0; i < radius * radius * 0.055; i++) {
      const d = Math.sqrt(i / (radius * radius * 0.055)) * radius, a = i * 2.39996;
      dots.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: 1.9, accent });
    }
  };
  blob(w / 2, h / 2, size * 0.13, true);
  tools.forEach((name, i) => {
    const a = (i / tools.length) * Math.PI * 2 - Math.PI / 2;
    const cx = w / 2 + Math.cos(a) * Math.min(w * 0.38, size * 0.52), cy = h / 2 + Math.sin(a) * size * 0.35;
    blob(cx, cy, size * 0.075, false);
    for (let k = 0.3; k < 0.8; k += 0.045) dots.push({ x: w / 2 + (cx - w / 2) * k, y: h / 2 + (cy - h / 2) * k, r: 1.7 });
    labels.push({ x: cx, y: cy + size * 0.075 + 16, text: name });
  });
  return { dots, labels };
}

export const pictures: Record<string, (w: number, h: number) => Picture> = {
  2017: text('2017'), 2022: text('2022'), 2023: text('2023'),
  cap: shape('M50 22L98 43 50 64 2 43zM22 56l28 13 28-13v17q-28 16-56 0z', 'M88 47h4v22h-4zM85 69h10v10h-10z'),
  crowd: (w, h) => ({ dots: grid(5000, w, h) }),
  signins: (w, h) => ({ dots: grid(500, w, h).map((d, i) => ({ ...d, accent: i === 312 })) }),
  waiting: (w, h) => ({ dots: grid(1200, w, h).map((d, i) => ({ ...d, pale: i >= 720 })) }),
  connected,
  umbrella: shape('M4 50a46 40 0 0 1 92 0q-8-8-15 0-8-8-16 0-7-8-15 0-7-8-15 0-8-8-16 0-7-8-15 0z', 'M48 46h4v36q0 10-10 10t-10-10h4q0 6 6 6t6-6z'),
  school: shape('M50 12L92 34v5H8v-5zM16 45h9v32h-9zM36 45h9v32h-9zM55 45h9v32h-9zM75 45h9v32h-9zM8 82h84v7H8z', 'M50 20a6 6 0 1 0 .1 0z'),
  car: shape('M4 62q0-13 14-15l12-2 14-15q3-3 8-3h18q5 0 8 4l10 14q8 2 8 11v8q0 4-4 4h-5a11 11 0 0 0-22 0H37a11 11 0 0 0-22 0H8q-4 0-4-4zM42 45h15V34h-5q-3 0-5 3zM62 45h18l-7-9q-1-2-4-2h-7z', 'M26 60a8 8 0 1 0 .1 0zM76 60a8 8 0 1 0 .1 0z'),
  code: shape('M30 28L10 50l20 22M70 28l20 22-20 22', 'M57 20L43 80', 8),
  spark: shape('M42 14q5 31 34 36-29 5-34 36-5-31-34-36 29-5 34-36z', 'M80 12q2 13 14 15-12 2-14 15-2-13-14-15 12-2 14-15zM80 62q2 10 11 12-9 2-11 12-2-10-11-12 9-2 11-12z'),
  // The steps inside each project
  pack: shape('M8 34h84v52H8zM42 34v20h16V34zM16 14h68l8 14H8z', 'M46 34h8v14h-8z'),
  send: shape('M4 26h30v30H4zM0 60h38v6H0zM66 26h30v30H66zM62 60h38v6H62z', 'M40 38h12v-7l12 11-12 11v-7H40z'),
  review: shape('M42 10a32 32 0 1 0 .1 0zM42 20a22 22 0 1 1-.1 0zM66 60l26 26-7 7-26-26z', 'M29 41l5-5 6 6 12-13 5 5-17 18z'),
  run: shape('M50 6a44 44 0 1 0 .1 0zM40 30l32 20-32 20z'),
  pick: shape('M8 14h84v18H8zM8 41h84v18H8zM8 68h84v18H8z', 'M70 45h12v10H70z'),
  chat: shape('M18 12h64q10 0 10 10v36q0 10-10 10H46L26 88V68h-8Q8 68 8 58V22q0-10 10-10zM30 35a5 5 0 1 0 .1 0zM50 35a5 5 0 1 0 .1 0zM70 35a5 5 0 1 0 .1 0z'),
  file: shape('M20 6h42l20 20v68H20zM30 44v6h42v-6zM30 58v6h42v-6zM30 72v6h26v-6z', 'M62 6l20 20H62z'),
};
