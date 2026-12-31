import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { experienceData, profileData, projectsData } from '../api/data';
import Portrait from './Portrait';
import Buddy, { Ride } from './Buddy';
import DotPicture from './DotPicture';
import Builder from './Builder';
import { Brand } from './brands';
import Explorer from './Explorer';
import Toolbox from './Toolbox';
import ThemeButton from './ThemeButton';
import { Graph, Lane, buildGraph, xAt } from './graph';
import { useTheme } from './theme';
import { builds, carResale, education, papers, resumes, work } from './story';

const job = experienceData[0];
const project = (id: string) => projectsData.find((p) => p.id === id)!;

function Branch({ name, label, lane, scene, pictures = [{ name: 'spark' }], arrived, aside, children }: {
  name: string; label: string; lane: Lane; scene: string; children: ReactNode;
  /** What fills the other half on wide screens: one per commit, in order. The first shows from the start. */
  pictures?: { name: string; caption?: string }[];
  /** Replaces the first picture once its commit is reached. */
  arrived?: { name: string };
  /** Something to show there instead of pictures. */
  aside?: ReactNode;
}) {
  const section = useRef<HTMLElement>(null);
  const [passed, setPassed] = useState(0);
  useEffect(() => {
    // The page announces commits as the line reaches them.
    const el = section.current!;
    const count = () => setPassed(el.querySelectorAll('.jr-passed').length);
    el.addEventListener('commits', count);
    return () => el.removeEventListener('commits', count);
  }, []);
  const picture = passed && arrived ? arrived : pictures[Math.min(Math.max(0, passed - 1), pictures.length - 1)];
  return (
    <section ref={section} className={`jr-branch jr-lane-${lane} jr-is-${name}${pictures.length > 3 ? ' jr-stats' : ''}`} data-branch={name} data-lane={lane} data-scene={scene}>
      <div className="jr-content">
        <p className="jr-label">{label}</p>
        {children}
      </div>
      <div className="jr-aside">{aside ?? <DotPicture {...picture} />}</div>
    </section>
  );
}

function Race({ before, after }: { before: number; after: number }) {
  const [run, setRun] = useState(0);
  const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} seconds`;
  return (
    <div className="jr-race">
      <div key={run} className={run ? 'jr-race-bars jr-rerun' : 'jr-race-bars'}>
        <span>Before</span><i><b style={{ animationDuration: `${before}ms` }} /></i><span>{seconds(before)}</span>
        <span>After</span><i><b style={{ animationDuration: `${after}ms`, width: `${(after / before) * 100}%` }} /></i><span>{seconds(after)}</span>
      </div>
      <button type="button" onClick={() => setRun(run + 1)}>Run it again</button>
    </div>
  );
}

export default function Journey() {
  const root = useRef<HTMLDivElement>(null);
  const reveal = useRef<SVGRectElement>(null);
  const mini = useRef<HTMLDivElement>(null);
  const ride = useRef<Ride>({ chapter: 'hello', side: 1, wide: true, reach: 170, visible: false, y: 0 });
  const contact = useRef<HTMLElement>(null);
  const [exploring, setExploring] = useState<number | null>(null);
  const explore = useCallback((i: number | null) => setExploring(i), []);
  const [theme, toggleTheme] = useTheme();
  const [graph, setGraph] = useState<Graph | null>(null);

  // Redraw whenever text wraps differently: resize, font load, zoom.
  useLayoutEffect(() => {
    const el = root.current!;
    const measure = () => setGraph(buildGraph(el));
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!graph) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = root.current!.getBoundingClientRect().top;
      const y = Math.min(graph.end, window.innerHeight * 0.55 - top);
      reveal.current?.setAttribute('height', String(Math.max(0, y)));
      graph.dots.forEach((dot) => {
        const on = y >= dot.y;
        if (dot.el.classList.contains('jr-passed') === on) return;
        dot.el.classList.toggle('jr-passed', on);
        dot.el.closest('[data-branch]')?.dispatchEvent(new Event('commits'));
      });
      root.current!.querySelectorAll('[data-dot]').forEach((node, i) => {
        node.classList.toggle('jr-dot-on', y >= graph.dots[i].y);
      });
      root.current!.classList.toggle('jr-arrived', y >= graph.end - 1);
      if (mini.current) {
        const at = xAt(graph.route, y);
        mini.current.style.transform = `translate(${at.x}px, ${y}px)`;
        mini.current.style.color = at.color;
        const visible = y > graph.start + graph.clearance;
        mini.current.classList.toggle('jr-mini-on', visible);
        const chapter = graph.scenes.filter((s) => s.y <= y).pop()?.name ?? 'hello';
        // The free space is on the far side of the text, which is where the tricks happen.
        const side = graph.wide && at.x <= graph.width / 2 ? 1 : -1;
        ride.current = { chapter, side, wide: graph.wide, reach: graph.reach, visible, y };
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); };
  }, [graph]);

  return (
    <div className="jr jr-journey" ref={root}>
      <header className="jr-bar">
        <a href="#" className="jr-bar-name">{profileData.name}</a>
        <nav>
          <button type="button" onClick={() => contact.current?.scrollIntoView({ block: 'center' })}>Contact</button>
          <a href="#tech">Tech view</a>
          <ThemeButton theme={theme} toggle={toggleTheme} />
        </nav>
      </header>

      {graph && (
        <svg className="jr-graph" width={graph.width} height={graph.height} aria-hidden="true">
          <defs><clipPath id="jr-reveal"><rect ref={reveal} x="0" y="0" width={graph.width} height="0" /></clipPath></defs>
          <g className="jr-lines jr-lines-ahead">{graph.lines.map((l, i) => <path key={i} d={l.d} style={{ stroke: l.color }} />)}</g>
          <g className="jr-lines" clipPath="url(#jr-reveal)">{graph.lines.map((l, i) => <path key={i} d={l.d} style={{ stroke: l.color }} />)}</g>
          {graph.dots.map((d, i) => (
            <circle key={i} data-dot className="jr-dot" cx={d.x} cy={d.y} r="9" style={{ color: d.color }} />
          ))}
        </svg>
      )}
      <div className="jr-mini" ref={mini}><Buddy ride={ride} /></div>

      <main>
        <section className="jr-hero">
          <h1>Hi, I'm Gaurav.</h1>
          <Portrait />
          <div className="jr-hero-text">
            <p className="jr-hero-lead">I build the part of an app you never see.</p>
            <p>Scroll down and follow the line. Each branch is a chapter of how I got here.</p>
          </div>
        </section>

        <Branch name="education" label="Education" lane="left" scene="read" pictures={[{ name: '2017' }, ...papers.map(() => ({ name: 'file' })), { name: 'cap' }]}>
          <div data-commit>
            <h2>{education.start.title}</h2>
            <p className="jr-when">{education.start.when}</p>
          </div>
          {papers.length > 0 && (
            <div className="jr-twig" data-twig="papers">
              <p className="jr-label">Published papers</p>
              {papers.map((p) => (
                <div data-commit key={p.title}>
                  <h3>{p.link ? <a href={p.link} target="_blank" rel="noopener noreferrer">{p.title}</a> : p.title}</h3>
                  <p className="jr-when">{p.where}, {p.when}</p>
                  {p.about && <p>{p.about}</p>}
                </div>
              ))}
            </div>
          )}
          <div data-commit data-scene="graduate">
            <h3>{education.end.title}</h3>
            <p className="jr-when">{education.end.when}</p>
            <p>{education.end.text}</p>
          </div>
        </Branch>

        <Branch name="work" label="Work" lane="right" scene="type" pictures={[{ name: '2022' }, ...work.moments.map((m) => ({ name: m.picture, caption: m.caption }))]}>
          <div data-commit>
            <h2>I joined {job.company}</h2>
            <p className="jr-when">{job.role}, {job.period.replace(' - ', ' to ').replace('Present', 'today')}</p>
          </div>
          {work.moments.map((m) => (
            <div data-commit key={m.title}>
              <h3 className={m.figure && 'jr-stat'}>{m.figure && <b>{m.figure}</b>} {m.title}</h3>
              {m.note && <p>{m.note}</p>}
              {m.race && <Race {...m.race} />}
              {m.services && <ul className="jr-services">{m.services.map((s) => <li key={s}><Brand name={s} />{s}</li>)}</ul>}
            </div>
          ))}
        </Branch>

        <Branch name="projects" label="Project" lane="left" scene="drive" pictures={[{ name: 'car' }]}>
          <div data-commit>
            <h2>{carResale.headline}</h2>
            <p className="jr-when">{project(carResale.id).title}</p>
            <p>{carResale.text}</p>
          </div>
        </Branch>
        {builds.map((b, i) => (
          <Branch key={b.id} name="projects" label="Project" lane="left" scene={b.scene} pictures={[{ name: b.pictures[0] }]} arrived={{ name: b.pictures[1] }}>
            <div data-commit>
              <h2>{b.headline}</h2>
              <p className="jr-when">{project(b.id).title}, {project(b.id).date}</p>
              <p>{b.summary}</p>
              <button type="button" className="jr-btn jr-explore" onClick={() => explore(i)}>Explore {project(b.id).title}</button>
            </div>
          </Branch>
        ))}

        <Branch name="work" label="Work" lane="right" scene="juggle" aside={<Builder />}>
          <div data-commit>
            <h2>The tools I work with</h2>
            <Toolbox />
            <div className="jr-narrow"><Builder /></div>
          </div>
        </Branch>

        <Branch name="learning" label="AI" lane="left" scene="type" pictures={[{ name: 'spark' }]}>
          <div data-commit>
            <h2>Building with AI</h2>
            <p>Alongside backend work, I build with machine learning and language models, from spotting patterns in data to chatbots that answer from your own documents.</p>
            <a className="jr-btn jr-explore" href={import.meta.env.BASE_URL + resumes[1].file} download>Get my AI engineer resume</a>
          </div>
        </Branch>

        <section className="jr-today" ref={contact} data-scene="hello">
          <div className="jr-today-node" data-today />
          <h2>That brings us to today.</h2>
          <p>If you'd like to talk about a role, I'd be glad to hear from you.</p>
          <div className="jr-actions">
            <a className="jr-btn" href={`mailto:${profileData.email}`}>Email me</a>
            <a className="jr-btn jr-btn-quiet" href={profileData.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a className="jr-btn jr-btn-quiet" href={profileData.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
          <div className="jr-actions" id="resume">
            {resumes.map((r) => <a key={r.file} className="jr-btn jr-btn-quiet" href={import.meta.env.BASE_URL + r.file} download>{r.title} (PDF)</a>)}
          </div>
          <p className="jr-details">{profileData.email}</p>
          <p>Curious how it works underneath? <a href="#tech">Open the tech view</a></p>
        </section>
      </main>
      <Explorer index={exploring} onIndex={explore} />
    </div>
  );
}
