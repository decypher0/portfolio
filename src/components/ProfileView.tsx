import portrait from '../assets/portfolio1.webp';
import { experienceData, profileData, projectsData, skillsData } from '../api/data';
import { EndpointId, getEndpoint } from '../api/endpoints';
import { ExperienceList, ProfileFacts, ProjectList, SkillRows } from './Sections';
import Terminal from './TerminalLanding';

interface Props {
  goTo: (id: EndpointId) => void;
  openClient: (id: EndpointId) => void;
  openDocs: () => void;
}

export default function ProfileView({ goTo, openClient, openDocs }: Props) {
  const section = (id: EndpointId, content: React.ReactNode) => (
    <section id={id} className="tv-section">
      <div className="tv-section-head">
        <h2>{getEndpoint(id).title}</h2>
        <button className="tv-link" onClick={() => openClient(id)}>
          <span className="tv-get">GET</span> {getEndpoint(id).path}
        </button>
      </div>
      {content}
    </section>
  );

  return (
    <>
      <section id="profile" className="tv-hero">
        <div className="tv-hero-text">
          <h1>{profileData.name}</h1>
          <p className="tv-role">{profileData.title}</p>
          <p className="tv-lead">{profileData.summary}</p>
        </div>
        <img src={portrait} width="800" height="871" alt={`Portrait of ${profileData.name}`} />
        <Terminal goTo={goTo} openClient={openClient} openDocs={openDocs} />
      </section>
      <div className="tv-section"><ProfileFacts profile={profileData} /></div>
      {section('experience', <ExperienceList experience={experienceData} />)}
      {section('skills', <SkillRows skills={skillsData} />)}
      {section('projects', <ProjectList projects={projectsData} />)}
    </>
  );
}
