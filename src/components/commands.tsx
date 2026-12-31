import { ReactNode } from 'react';
import portrait from '../assets/portfolio1.webp';
import { experienceData, profileData, projectsData, skillsData } from '../api/data';
import { endpoints, request, statusText } from '../api/endpoints';
import { Project } from '../types';
import Json from './Json';
import { ExperienceList, ProjectList, SkillRows } from './Sections';

export type OpenTarget = 'postman' | 'swagger' | 'plain';
export type Theme = 'dark' | 'light';

export interface Context {
  run: (command: string) => void;
  open: (target: OpenTarget, url?: string) => void;
  setTheme: (theme: Theme) => void;
  theme: Theme;
  history: string[];
}

interface Command {
  usage?: string;
  about: string;
  /** Extra words that Tab can complete after the name. */
  args?: string[];
  hidden?: boolean;
  exec: (arg: string, ctx: Context) => ReactNode | Promise<ReactNode>;
}

export const formatDate = (date: Date, year = true) =>
  date.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: year ? 'numeric' : undefined, hour: '2-digit', minute: '2-digit' });

const has = (table: object, key: string) => Object.prototype.hasOwnProperty.call(table, key);

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function Run({ command, ctx, children }: { command: string; ctx: Context; children?: ReactNode }) {
  return <button className="tv-link" onClick={() => ctx.run(command)}>{children ?? command}</button>;
}

const External = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
);

/** The first thing on screen: who this is, in the style of neofetch. */
export function Welcome({ ctx }: { ctx: Context }) {
  const job = experienceData[0];
  const facts: [string, ReactNode][] = [
    ['Role', profileData.title],
    ['Now at', `${job.company}, ${job.period}`],
    ['Stack', 'Java 17, Spring Boot 3, Kafka, AWS'],
    ['Projects', <Run command="projects" ctx={ctx}>{projectsData.length} to look through</Run>],
    ['Email', <a href={`mailto:${profileData.email}`}>{profileData.email}</a>],
  ];
  return (
    <div className="tv-fetch">
      <img src={portrait} width="800" height="871" alt={`Portrait of ${profileData.name}`} />
      <div>
        <h2>{profileData.name}</h2>
        <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p>Type <Run command="help" ctx={ctx} /> to see every command, or pick one below.</p>
      </div>
    </div>
  );
}

function findProject(arg: string): Project | undefined {
  if (/^\d+$/.test(arg)) return projectsData[Number(arg) - 1];
  const wanted = slug(arg);
  return wanted ? projectsData.find((p) => slug(p.title).includes(wanted)) : undefined;
}

/** Every fact in the portfolio as one searchable line each. */
const lines: { from: string; text: string }[] = [
  { from: 'about', text: profileData.summary },
  { from: 'education', text: profileData.education },
  ...experienceData.flatMap((j) => j.highlights.map((text) => ({ from: 'experience', text }))),
  ...skillsData.map((s) => ({ from: 'skills', text: `${s.category}: ${s.items.join(', ')}` })),
];
const projectLines = () => projectsData.flatMap((p, i) =>
  [`${p.title}: ${p.description}`, ...p.architectureDecisions, p.techStack.join(', ')].map((text) => ({ from: `project ${i + 1}`, text })));

function Matches({ word, ctx }: { word: string; ctx: Context }) {
  const found = [...lines, ...projectLines()].filter((l) => l.text.toLowerCase().includes(word.toLowerCase()));
  if (!found.length) return <p>Nothing here mentions "{word}".</p>;
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (
    <ul className="tv-matches">
      {found.map((l, i) => (
        <li key={i}>
          <Run command={l.from} ctx={ctx} />
          <span>{l.text.split(new RegExp(`(${escaped})`, 'gi')).map((part, n) => (n % 2 ? <mark key={n}>{part}</mark> : part))}</span>
        </li>
      ))}
    </ul>
  );
}

const opens: Record<string, string> = {
  postman: 'Postman', swagger: 'Swagger', plain: 'the plain view', github: profileData.github, linkedin: profileData.linkedin,
};

export const commands: Record<string, Command> = {
  help: {
    about: 'list every command',
    exec: (_, ctx) => (
      <>
        <dl className="tv-help">
          {Object.entries(commands).filter(([, c]) => !c.hidden).map(([name, c]) => (
            <div key={name}>
              <dt>{c.usage ? <code>{name} {c.usage}</code> : <Run command={name} ctx={ctx} />}</dt>
              <dd>{c.about}</dd>
            </div>
          ))}
        </dl>
        <p className="tv-soft">Tab completes a command. The up and down arrows bring back earlier ones.</p>
      </>
    ),
  },
  about: { about: 'who I am', exec: () => <p>{profileData.summary}</p> },
  experience: { about: 'where I have worked and what I did', exec: () => <ExperienceList experience={experienceData} /> },
  projects: {
    about: 'what I have built',
    exec: (_, ctx) => (
      <>
        <ol className="tv-projects">
          {projectsData.map((p, i) => (
            <li key={p.id}>
              <span className="tv-soft">{i + 1}</span>
              <div>
                <Run command={`project ${i + 1}`} ctx={ctx}>{p.title}</Run>
                {p.date && <span className="tv-soft"> {p.date}</span>}
                <p>{p.description}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="tv-soft">Choose one, or type project and its number.</p>
      </>
    ),
  },
  project: {
    usage: '<number or name>',
    about: 'one project in detail',
    args: projectsData.map((p) => slug(p.title)),
    exec: (arg, ctx) => {
      const project = findProject(arg);
      if (project) return <ProjectList projects={[project]} />;
      return <p>{arg ? `No project called "${arg}".` : 'Which project?'} Try <Run command="projects" ctx={ctx} /> for the list.</p>;
    },
  },
  skills: {
    usage: '[name]',
    about: 'what I work with, for example: skills kafka',
    args: skillsData.map((s) => s.category.toLowerCase()),
    exec: (arg, ctx) => {
      const word = arg.toLowerCase();
      const found = skillsData.filter((s) => s.category.toLowerCase().includes(word) || s.items.some((i) => i.toLowerCase().includes(word)));
      return found.length ? <SkillRows skills={found} /> : <p>"{arg}" is not on the list. See all <Run command="skills" ctx={ctx} />.</p>;
    },
  },
  education: { about: 'what I studied', exec: () => <p>{profileData.education}</p> },
  contact: {
    about: 'how to reach me',
    exec: () => (
      <dl className="tv-help">
        <div><dt>Email</dt><dd><a href={`mailto:${profileData.email}`}>{profileData.email}</a></dd></div>
        <div><dt>Phone</dt><dd><a href={`tel:${profileData.phone.replace(/[^+\d]/g, '')}`}>{profileData.phone}</a></dd></div>
        <div><dt>LinkedIn</dt><dd><External href={profileData.linkedin}>{profileData.linkedin}</External></dd></div>
        <div><dt>GitHub</dt><dd><External href={profileData.github}>{profileData.github}</External></dd></div>
      </dl>
    ),
  },
  search: {
    usage: '<word>',
    about: 'find a word anywhere, for example: search docker',
    exec: (arg, ctx) => (arg ? <Matches word={arg} ctx={ctx} /> : <p>Search for what? Try <Run command="search kafka" ctx={ctx} />.</p>),
  },
  curl: {
    usage: '<path>',
    about: 'call the API, for example: curl /v1/projects?tech=rust',
    args: endpoints.map((e) => e.path),
    exec: async (arg, ctx) => {
      if (!arg) return <p>Which path? Try <Run command="curl /v1/profile" ctx={ctx} />.</p>;
      const res = await request(arg);
      return (
        <>
          <p className="tv-curl">
            <span className={res.status === 200 ? 'tv-ok' : 'tv-bad'}>{res.status} {statusText[res.status]}</span>
            <span className="tv-soft">{res.ms} ms</span>
            <button className="tv-link" onClick={() => ctx.open('postman', arg)}>Open in Postman</button>
          </p>
          <Json value={res.body} />
        </>
      );
    },
  },
  open: {
    usage: '<postman | swagger | plain | github | linkedin>',
    about: 'open an app or a link',
    args: Object.keys(opens),
    exec: (arg, ctx) => {
      const target = arg.toLowerCase();
      if (!has(opens, target)) return <p>I can open {Object.keys(opens).join(', ')}.</p>;
      if (target === 'postman' || target === 'swagger' || target === 'plain') {
        ctx.open(target);
        return <p>Opening {opens[target]}</p>;
      }
      window.open(opens[target], '_blank', 'noopener,noreferrer');
      return <p>Opening <External href={opens[target]}>{opens[target]}</External></p>;
    },
  },
  theme: {
    usage: '[dark | light]',
    about: 'change the colours',
    args: ['dark', 'light'],
    exec: (arg, ctx) => {
      const next = arg === 'dark' || arg === 'light' ? arg : ctx.theme === 'dark' ? 'light' : 'dark';
      ctx.setTheme(next);
      return <p>Theme set to {next}</p>;
    },
  },
  date: { about: 'the date and time where you are', exec: () => <p>{formatDate(new Date())}</p> },
  history: {
    about: 'what you have typed so far',
    exec: (_, ctx) => <ol className="tv-history">{ctx.history.map((h, i) => <li key={i}><Run command={h} ctx={ctx} /></li>)}</ol>,
  },
  clear: { about: 'empty the screen', exec: () => null },
  sudo: {
    about: '', hidden: true,
    exec: () => <p>Permission granted. Next step: <a href={`mailto:${profileData.email}`}>{profileData.email}</a></p>,
  },
};

const aliases: Record<string, string> = {
  hi: 'help', hello: 'help', ls: 'help', '?': 'help', whoami: 'about', profile: 'about', work: 'experience', grep: 'search', find: 'search', cls: 'clear', email: 'contact',
  '1': 'about', '2': 'experience', '3': 'skills', '4': 'projects',
};

/** Splits a typed line into the command it names and the rest. */
export function parse(raw: string) {
  const [first, ...rest] = raw.trim().split(/\s+/);
  const typed = first.toLowerCase();
  const name = has(aliases, typed) ? aliases[typed] : typed;
  return { typed, name: has(commands, name) ? name : null, arg: rest.join(' ') };
}

const completions = Object.entries(commands)
  .filter(([, c]) => !c.hidden)
  .flatMap(([name, c]) => [name, ...(c.args ?? []).map((a) => `${name} ${a}`)]);

/** The rest of the line being typed, or an empty string. */
export function complete(input: string) {
  const match = input && completions.find((c) => c.length > input.length && c.startsWith(input.toLowerCase()));
  return match ? match.slice(input.length) : '';
}

/** The command that shares the longest start with a mistyped one. */
export function closest(typed: string) {
  for (let n = typed.length - 1; n >= 2; n--) {
    const match = Object.keys(commands).find((c) => !commands[c].hidden && c.startsWith(typed.slice(0, n)));
    if (match) return match;
  }
  return null;
}
