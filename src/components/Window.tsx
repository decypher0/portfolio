import { CSSProperties, PointerEvent, useLayoutEffect, useRef, useState } from 'react';
import { FiMaximize2, FiMinimize2, FiMinus, FiX } from 'react-icons/fi';
import { dismiss, genie, launch, place, resizeFrom } from './windowMotion';

interface Props {
  title: string;
  /** The app's look: colours the title bar and finds its dock icon. */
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
  const leaving = useRef(false); // closing or minimising has started
  const wasHidden = useRef(false);
  const before = useRef<Keyframe | null>(null); // place before maximising or restoring
  const resized = useRef({ width: '', height: '' }); // size set by dragging the corner

  // Grow out of the dock when opened, and pour back out of it when restored.
  useLayoutEffect(() => {
    const win = frame.current!;
    if (hidden) {
      wasHidden.current = true;
      return;
    }
    leaving.current = false;
    win.getAnimations().forEach((a) => a.cancel());
    const motion = wasHidden.current ? genie(win, look, 'out') : launch(win, look);
    if (motion) motion.onfinish = () => motion.cancel();
    return () => motion?.cancel();
  }, [hidden, look]);

  const leave = (motion: Animation | null, done: () => void) => {
    if (!motion) return done();
    leaving.current = true;
    motion.onfinish = done;
  };
  const close = () => { if (!leaving.current) leave(dismiss(frame.current!), onClose); };
  const minimise = () => { if (!leaving.current) leave(genie(frame.current!, look, 'in'), onMinimise); };

  const toggleMaximised = () => {
    const { style } = frame.current!;
    before.current = place(frame.current!);
    if (!maximised) resized.current = { width: style.width, height: style.height };
    style.width = maximised ? resized.current.width : '';
    style.height = maximised ? resized.current.height : '';
    setMaximised(!maximised);
  };
  useLayoutEffect(() => {
    if (before.current) resizeFrom(frame.current!, before.current);
    before.current = null;
  }, [maximised]);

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
      <header className="tv-titlebar" onPointerDown={startDrag} onPointerMove={onDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onDoubleClick={toggleMaximised}>
        <div className="tv-controls" onDoubleClick={(e) => e.stopPropagation()}>
          <button className="tv-close" onClick={close} aria-label={`Close ${title}`} title="Close"><FiX /></button>
          <button className="tv-min" onClick={minimise} aria-label={`Minimise ${title}`} title="Minimise"><FiMinus /></button>
          <button className="tv-full" onClick={toggleMaximised} aria-label={`${maximised ? 'Restore' : 'Maximise'} ${title}`} title={maximised ? 'Restore' : 'Maximise'}>{maximised ? <FiMinimize2 /> : <FiMaximize2 />}</button>
        </div>
        <h1>{title}</h1>
      </header>
      <div className="tv-window-body">{children}</div>
    </section>
  );
}
