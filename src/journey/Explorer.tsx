import { useEffect, useRef, useState } from 'react';
import { projectsData } from '../api/data';
import DotPicture from './DotPicture';
import { builds } from './story';

/** A closer look at one of his own projects: what it does, step by step, and where to get it. */
export default function Explorer({ index, onIndex }: { index: number | null; onIndex: (i: number | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const open = index !== null;

  useEffect(() => {
    if (open) { dialog.current?.showModal(); document.documentElement.style.overflow = 'hidden'; }
    else dialog.current?.close();
    return () => { document.documentElement.style.overflow = ''; };
  }, [open]);
  useEffect(() => setStep(0), [index]);

  const build = builds[index ?? 0];
  const project = projectsData.find((p) => p.id === build.id)!;
  const at = build.steps[Math.min(step, build.steps.length - 1)];

  return (
    <dialog ref={dialog} className="jr-explorer" aria-label={project.title} onClose={() => onIndex(null)}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}>
      {open && (
        <div className="jr-explorer-in">
          <header>
            <nav aria-label="Projects">
              {builds.map((b, i) => (
                <button key={b.id} type="button" aria-current={i === index ? 'true' : undefined} onClick={() => onIndex(i)}>
                  {projectsData.find((p) => p.id === b.id)!.title}
                </button>
              ))}
            </nav>
            <button type="button" className="jr-close" onClick={() => onIndex(null)}>Close</button>
          </header>
          <div className="jr-explorer-body">
            <DotPicture name={at.picture} />
            <div>
              <h2>{build.headline}</h2>
              <p>{build.text}</p>
              <ol>
                {build.steps.map((s, i) => (
                  <li key={s.title}>
                    <button type="button" aria-expanded={i === step} onClick={() => setStep(i)}>{s.title}</button>
                    {i === step && <p>{s.text}</p>}
                  </li>
                ))}
              </ol>
              <p className="jr-made">Made with {project.techStack.join(', ')}</p>
              <div className="jr-actions">
                <a className="jr-btn" href={project.liveLink} target="_blank" rel="noopener noreferrer">{build.action}</a>
                <a className="jr-btn jr-btn-quiet" href={project.githubLink} target="_blank" rel="noopener noreferrer">See the code</a>
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
