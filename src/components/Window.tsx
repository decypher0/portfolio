interface Props {
  title: string;
  hidden: boolean;
  maximised: boolean;
  onClose: () => void;
  onMinimise: () => void;
  onMaximise: () => void;
  children: React.ReactNode;
}

/** A desktop app window. Hidden windows stay mounted, so they keep what was in them. */
export default function Window({ title, hidden, maximised, onClose, onMinimise, onMaximise, children }: Props) {
  return (
    <section className={`tv-window${maximised ? ' tv-max' : ''}`} aria-label={title} hidden={hidden}>
      <header className="tv-titlebar" onDoubleClick={onMaximise}>
        <div className="tv-controls" onDoubleClick={(e) => e.stopPropagation()}>
          <button className="tv-close" onClick={onClose} aria-label={`Close ${title}`} title="Close" />
          <button className="tv-min" onClick={onMinimise} aria-label={`Minimise ${title}`} title="Minimise" />
          <button className="tv-full" onClick={onMaximise} aria-label={`${maximised ? 'Restore' : 'Maximise'} ${title}`} title={maximised ? 'Restore' : 'Maximise'} />
        </div>
        <h1>{title}</h1>
      </header>
      <div className="tv-window-body">{children}</div>
    </section>
  );
}
