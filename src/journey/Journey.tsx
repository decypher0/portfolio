import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { experienceData, profileData, projectsData, skillsData } from '../api/data';
import Portrait from './Portrait';
import Buddy, { Ride } from './Buddy';
import DotPicture from './DotPicture';
import Explorer from './Explorer';
import ThemeButton from './ThemeButton';
import { Graph, Lane, buildGraph, xAt } from './graph';
import { useTheme } from './theme';
import { builds, education, projectOrder, projects, skillsInPlainWords, work } from './story';

const job = experienceData[0];
const orderedProjects = projectOrder.flatMap((id) => projectsData.filter((p) => p.id === id));

function Branch({ name, label, lane, scene, pictures, arrived, children }: {
  name: string; label: string; lane: Lane; scene: string; children: ReactNode;
  /** What fills the other half on wide screens: one per commit, in order. The first shows from the start. */
  pictures: { name: string; caption?: string }[];
  /** Replaces the first picture once its commit is reached. */
  arrived?: { name: string };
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
    <section ref={section} className={`jr-branch jr-lane-${lane} jr-is-${name}`} data-branch={name} data-lane={lane} data-scene={scene}>
      <div className="jr-content">
        <p className="jr-label">{label}</p>
        {children}
      </div>
      <div className="jr-aside"><DotPicture {...picture} /></div>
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

        <Branch name="education" label="Education" lane="left" scene="read" pictures={[{ name: '2017' }, { name: 'cap' }]}>
          <div data-commit>
            <h2>{education.start.title}</h2>
            <p className="jr-when">{education.start.when}</p>
          </div>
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
            <p>{work.intro}</p>
          </div>
          {work.moments.map((m) => (
            <div data-commit key={m.title}>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
              {m.race && <Race {...m.race} />}
            </div>
          ))}
        </Branch>

        {orderedProjects.map((p) => (
          <Branch key={p.id} name="projects" label="Project" lane="left" scene={projects[p.id].scene} pictures={[{ name: projects[p.id].pictures[0] }]} arrived={{ name: projects[p.id].pictures[1] }}>
            <div data-commit>
              <h2>{projects[p.id].headline}</h2>
              <p className="jr-when">{p.title}{p.date && `, ${p.date}`}</p>
              <p>{projects[p.id].text}</p>
            </div>
          </Branch>
        ))}

        <Branch name="work" label="Work" lane="right" scene="juggle" pictures={[{ name: 'code' }]}>
          <div data-commit>
            <h2>The tools I work with</h2>
            <dl className="jr-skills">
              {skillsData.map((s) => (
                <div key={s.category}>
                  <dt>{skillsInPlainWords[s.category] ?? s.category}</dt>
                  <dd>{s.items.join(', ')}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Branch>

        <Branch name="learning" label="Learning now" lane="left" scene="robot" pictures={[{ name: 'spark' }, ...builds.map((b) => ({ name: b.steps[b.id === 'proj-4' ? 1 : 2].picture }))]}>
          <div data-commit>
            <h2>Next up, AI</h2>
            <p>I'm learning AI and machine learning, so the systems I build can do more of the thinking. These are two things I've built along the way.</p>
          </div>
          {builds.map((b, i) => (
            <div data-commit key={b.id}>
              <h3>{projectsData.find((p) => p.id === b.id)!.title}</h3>
              <p>{b.summary}</p>
              <button type="button" className="jr-btn jr-explore" onClick={() => explore(i)}>
                Explore {projectsData.find((p) => p.id === b.id)!.title}
              </button>
            </div>
          ))}
        </Branch>

        <section className="jr-today" ref={contact} data-scene="hello">
          <div className="jr-today-node" data-today />
          <h2>That brings us to today.</h2>
          <p>If you'd like to talk about a role, I'd be glad to hear from you.</p>
          <div className="jr-actions">
            <a className="jr-btn" href={`mailto:${profileData.email}`}>Email me</a>
            <a className="jr-btn jr-btn-quiet" href={profileData.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a className="jr-btn jr-btn-quiet" href={`tel:${profileData.phone.replace(/-/g, '')}`}>Call me</a>
          </div>
          <p className="jr-details">{profileData.email}<br />{profileData.phone}</p>
          <p>Curious how it works underneath? <a href="#tech">Open the tech view</a></p>
        </section>
      </main>
      <Explorer index={exploring} onIndex={explore} />
    </div>
  );
}
