import { Experience, Profile, Project, SkillCategory } from '../types';
import { ApiResponse } from '../api/endpoints';

/** Makes the figures in a sentence stand out, e.g. "40%", "5K+", "1200ms". */
function Figures({ text }: { text: string }) {
  return <>{text.split(/(\d[\d,.]*(?:%|K\+|\+|ms)+)/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}</>;
}

export function ProfileFacts({ profile }: { profile: Profile }) {
  return (
    <dl className="tv-rows">
      <div>
        <dt>Education</dt>
        <dd>{profile.education}</dd>
      </div>
      <div>
        <dt>Contact</dt>
        <dd className="tv-links">
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <a href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`}>{profile.phone}</a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href={profile.github} target="_blank" rel="noopener noreferrer">GitHub</a>
        </dd>
      </div>
    </dl>
  );
}

export function ExperienceList({ experience }: { experience: Experience[] }) {
  return (
    <div className="tv-entries">
      {experience.map((job) => (
        <article key={job.id} className="tv-entry">
          <header>
            <h3>{job.role}</h3>
            <p>{job.company}</p>
            <p className="tv-soft">{job.period}</p>
          </header>
          <ul>{job.highlights.map((h) => <li key={h}><Figures text={h} /></li>)}</ul>
        </article>
      ))}
    </div>
  );
}

export function SkillRows({ skills }: { skills: SkillCategory[] }) {
  return (
    <dl className="tv-rows">
      {skills.map((s) => (
        <div key={s.category}>
          <dt>{s.category}</dt>
          <dd><ul className="tv-inline">{s.items.map((item) => <li key={item}>{item}</li>)}</ul></dd>
        </div>
      ))}
    </dl>
  );
}

/** Projects without a public link hold "#" as a placeholder. */
const hasLink = (url?: string) => !!url && url !== '#';

export function ProjectList({ projects }: { projects: Project[] }) {
  if (projects.length === 0) return <p className="tv-soft">No projects match this request.</p>;
  return (
    <div className="tv-entries">
      {projects.map((p) => (
        <article key={p.id} className="tv-entry">
          <header>
            <h3>{p.title}</h3>
            {p.date && <p className="tv-soft">{p.date}</p>}
          </header>
          <div>
            <p className="tv-lead"><Figures text={p.description} /></p>
            <ul>{p.architectureDecisions.map((d) => <li key={d}><Figures text={d} /></li>)}</ul>
            <ul className="tv-inline tv-stack" aria-label="Built with">{p.techStack.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="tv-links">
              {hasLink(p.githubLink) && <a href={p.githubLink} target="_blank" rel="noopener noreferrer">Code on GitHub</a>}
              {hasLink(p.liveLink) && <a href={p.liveLink} target="_blank" rel="noopener noreferrer">{p.liveLink!.includes('/releases') ? 'Download' : 'See it live'}</a>}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}

/** Shows an API response the way the profile page would. */
export function Preview({ response }: { response: ApiResponse }) {
  if (response.status !== 200) return <p>{(response.body as { error: string }).error}</p>;
  switch (response.endpoint) {
    case 'profile': {
      const profile = response.body as Profile;
      return <><h3>{profile.name}, {profile.title}</h3><p className="tv-lead">{profile.summary}</p><ProfileFacts profile={profile} /></>;
    }
    case 'experience': return <ExperienceList experience={response.body as Experience[]} />;
    case 'skills': return <SkillRows skills={response.body as SkillCategory[]} />;
    default: return <ProjectList projects={response.body as Project[]} />;
  }
}
