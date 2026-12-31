import { CSSProperties, PointerEvent, useRef, useState } from 'react';

interface Props {
  title: string;
  /** Colours the title bar to match the app. */
  look: string;
  /** Place in the stack, from 0 at the back. */
  depth: number;
  front: boolean;
  hidden: boolean;
  /** Each app opens a little further along, so windows don't cover each other exactly. */
  shift: number;
  onFocus: () => void;
  onClose: () => void;
  onMinimise: () => void;
  children: React.ReactNode;
}

const KEEP_VISIBLE = 120; // how much of a window stays on the desktop at the right, in px
const TITLEBAR = 40;

/** A macOS-style window: drag it by the title bar, resize it from the corner. Hidden windows keep their contents. */
export default function Window({ title, look, depth, front, hidden, shift, onFocus, onClose, onMinimise, children }: Props) {
  const [moved, setMoved] = useState({ x: 0, y: 0 });
  const [maximised, setMaximised] = useState(false);
  const drag = useRef<{ x: number; y: number; minX: number; maxX: number; minY: number; maxY: number } | null>(null);
  const frame = useRef<HTMLElement>(null);

  const startDrag = (e: PointerEvent<HTMLElement>) => {
    if (maximised || e.button !== 0 || (e.target as Element).closest('button')) return;
    const win = frame.current!.getBoundingClientRect();
    const desk = frame.current!.parentElement!.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      x: e.clientX - moved.x,
      y: e.clientY - moved.y,
      minX: moved.x + desk.left - win.left, // the close button is on the left, so that edge stays on screen
      maxX: moved.x + desk.right - win.left - KEEP_VISIBLE,
      minY: moved.y + desk.top - win.top,
      maxY: moved.y + desk.bottom - win.top - TITLEBAR,
    };
  };
  const onDrag = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    setMoved({
      x: Math.min(d.maxX, Math.max(d.minX, e.clientX - d.x)),
      y: Math.min(d.maxY, Math.max(d.minY, e.clientY - d.y)),
    });
  };
  const endDrag = () => { drag.current = null; };

  return (
    <section
      ref={frame}
      className={`tv-window tv-look-${look}${front ? ' tv-front' : ''}${maximised ? ' tv-max' : ''}`}
      style={{ zIndex: depth + 1, '--x': `${moved.x}px`, '--y': `${moved.y}px`, '--shift': shift } as CSSProperties}
      aria-label={title}
      hidden={hidden}
      onPointerDownCapture={() => { if (!front) onFocus(); }}
      onFocusCapture={() => { if (!front) onFocus(); }}
    >
      <header className="tv-titlebar" onPointerDown={startDrag} onPointerMove={onDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onDoubleClick={() => setMaximised(!maximised)}>
        <div className="tv-controls" onDoubleClick={(e) => e.stopPropagation()}>
          <button className="tv-close" onClick={onClose} aria-label={`Close ${title}`} title="Close" />
          <button className="tv-min" onClick={onMinimise} aria-label={`Minimise ${title}`} title="Minimise" />
          <button className="tv-full" onClick={() => setMaximised(!maximised)} aria-label={`${maximised ? 'Restore' : 'Maximise'} ${title}`} title={maximised ? 'Restore' : 'Maximise'} />
        </div>
        <h1>{title}</h1>
      </header>
      <div className="tv-window-body">{children}</div>
    </section>
  );
}
