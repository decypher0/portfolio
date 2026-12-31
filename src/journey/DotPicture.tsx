import { useEffect, useRef, useState } from 'react';
import { Brand } from './brands';
import { Label, pictures } from './dots';

const MOST = 5000;
const STRENGTH = [0.65, 0.2, 1]; // normal, pale, accent

/** Draws one of the dot pictures, flies the dots into the next one, and lets the pointer push them. */
export default function DotPicture({ name, caption }: { name: string; caption?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const show = useRef<(name: string) => void>(() => {});
  const [labels, setLabels] = useState<Label[]>([]);
  const current = useRef(name);
  current.current = name;

  useEffect(() => {
    const el = box.current!, cv = canvas.current!, c = cv.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // One flat array per property keeps thousands of dots cheap to move.
    const x = new Float32Array(MOST), y = new Float32Array(MOST), r = new Float32Array(MOST);
    const tx = new Float32Array(MOST), ty = new Float32Array(MOST), tr = new Float32Array(MOST);
    const kind = new Uint8Array(MOST), pace = new Float32Array(MOST).map(() => 0.06 + Math.random() * 0.09);
    let w = 0, h = 0, frame = 0, onScreen = false, first = true;
    let px = -999, py = -999;
    let colors = ['', '', ''];

    const readColors = () => {
      const s = getComputedStyle(el);
      const [line, ink] = ['--line', '--ink'].map((v) => s.getPropertyValue(v).trim());
      colors = [line, line, ink];
    };

    const step = () => {
      frame = 0;
      let moving = false;
      c.clearRect(0, 0, w, h);
      const paths = [new Path2D(), new Path2D(), new Path2D()];
      for (let i = 0; i < MOST; i++) {
        let gx = tx[i], gy = ty[i];
        const dx = gx - px, dy = gy - py, d2 = dx * dx + dy * dy;
        if (d2 < 3600) { const d = Math.sqrt(d2) || 1, push = (60 - d) * 0.45; gx += (dx / d) * push; gy += (dy / d) * push; }
        const k = still ? 1 : pace[i];
        const mx = gx - x[i], my = gy - y[i], mr = tr[i] - r[i];
        if (Math.abs(mx) + Math.abs(my) > 0.15 || Math.abs(mr) > 0.03) moving = true;
        x[i] += mx * k; y[i] += my * k; r[i] += mr * k;
        if (r[i] > 0.15) { const p = paths[kind[i]]; p.moveTo(x[i] + r[i], y[i]); p.arc(x[i], y[i], r[i], 0, 6.2832); }
      }
      paths.forEach((p, i) => { c.fillStyle = colors[i]; c.globalAlpha = STRENGTH[i]; c.fill(p); });
      if (moving && onScreen) wake();
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(step); };

    show.current = (next) => {
      if (!w || !h) return;
      const picture = pictures[next](w, h);
      const n = Math.min(picture.dots.length, MOST);
      for (let i = 0; i < MOST; i++) {
        // Spare dots shrink away onto the picture instead of flying off.
        const d = picture.dots[i < n ? i : i % n];
        tx[i] = d.x; ty[i] = d.y; tr[i] = i < n ? d.r : 0;
        if (i < n) kind[i] = d.accent ? 2 : d.pale ? 1 : 0;
        if (first) { x[i] = w / 2 + (Math.random() - 0.5) * w; y[i] = h / 2 + (Math.random() - 0.5) * h; }
      }
      first = false;
      setLabels(picture.labels ?? []);
      wake();
    };

    const resize = () => {
      w = el.clientWidth; h = el.clientHeight;
      if (!w || !h) return; // hidden on narrow screens
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * ratio; cv.height = h * ratio;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      readColors();
      show.current(current.current);
    };
    const size = new ResizeObserver(resize);
    size.observe(el);
    const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }, { rootMargin: '100px' });
    seen.observe(el);
    const theme = new MutationObserver(() => { readColors(); wake(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.fonts?.ready.then(resize);

    const onMove = (e: PointerEvent) => {
      if (!onScreen || still) return;
      const b = el.getBoundingClientRect();
      px = e.clientX - b.left; py = e.clientY - b.top;
      if (px > -70 && py > -70 && px < w + 70 && py < h + 70) wake();
      else if (px !== -999) { px = py = -999; wake(); }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect(); seen.disconnect(); theme.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  useEffect(() => { show.current(name); }, [name]);

  return (
    <figure className="jr-dots">
      <div className="jr-dots-box" ref={box}>
        <canvas ref={canvas} aria-hidden="true" />
        {labels.map((l, i) => <span key={l.text} className={l.brand ? 'jr-service' : undefined} style={{ left: l.x, top: l.y, animationDelay: `${0.25 + i * 0.07}s` }}>{l.brand && <Brand name={l.text} />}{l.text}</span>)}
      </div>
      {caption && <figcaption key={caption}>{caption}</figcaption>}
    </figure>
  );
}
