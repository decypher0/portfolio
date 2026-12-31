import { FormEvent, useEffect, useRef, useState } from 'react';
import { ApiResponse, BASE_URL, Endpoint, EndpointId, endpoints, request, statusText } from '../api/endpoints';
import { experienceData, profileData, projectsData, skillsData } from '../api/data';
import EndpointMenu from './EndpointMenu';
import Json from './Json';

const examples = {
  profile: profileData,
  experience: experienceData.slice(0, 1),
  skills: skillsData.slice(0, 2),
  projects: projectsData.slice(0, 1),
};

function EndpointDoc({ endpoint }: { endpoint: Endpoint }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    const query = new URLSearchParams(Object.entries(values).filter(([, v]) => v)).toString();
    setResponse(await request(`${endpoint.path}${query ? `?${query}` : ''}`));
    setSending(false);
  };

  return (
    <section id={endpoint.id} className="tv-doc">
      <div>
        <h2>{endpoint.title}</h2>
        <p className="tv-doc-path"><span className="tv-get">GET</span> {endpoint.path}</p>
        <p>{endpoint.description}</p>
        <form onSubmit={submit}>
          {endpoint.params.length > 0 && <h3>Query parameters</h3>}
          {endpoint.params.map((p) => (
            <label key={p.name} htmlFor={`doc-${endpoint.id}-${p.name}`} className="tv-doc-param">
              <span><code>{p.name}</code> <span className="tv-soft">{p.type}, optional</span></span>
              <span>{p.description}</span>
              <input
                id={`doc-${endpoint.id}-${p.name}`}
                placeholder={p.example}
                value={values[p.name] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [p.name]: e.target.value }))}
                autoComplete="off"
                autoCapitalize="none"
              />
            </label>
          ))}
          <button className="tv-btn" disabled={sending}>Try it</button>
        </form>
        <h3>Returns {endpoint.returns === 'array' ? 'a list of objects' : 'one object'}</h3>
        <dl className="tv-fields">
          {endpoint.fields.map(([name, type]) => <div key={name}><dt>{name}</dt><dd>{type}</dd></div>)}
        </dl>
      </div>
      <figure className="tv-doc-response">
        <figcaption role="status">
          {response ? (
            <>
              <span>Live response</span>
              <span className={response.status === 200 ? 'tv-ok' : 'tv-bad'}>{response.status} {statusText[response.status]}</span>
            </>
          ) : <><span>Example response</span><span className="tv-ok">200 OK</span></>}
        </figcaption>
        <Json value={response ? response.body : examples[endpoint.id]} />
      </figure>
    </section>
  );
}

export default function DocsView() {
  const [current, setCurrent] = useState<EndpointId>('profile');
  const pane = useRef<HTMLDivElement>(null);

  // Mark the endpoint being read in the menu.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setCurrent(e.target.id as EndpointId); }),
      { root: pane.current, rootMargin: '-25% 0px -74% 0px' },
    );
    pane.current?.querySelectorAll('.tv-doc').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const choose = (id: EndpointId) => {
    const el = document.getElementById(id);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (el) pane.current?.scrollTo({ top: el.offsetTop, behavior: reduced ? 'instant' : 'smooth' });
    setCurrent(id);
  };

  return (
    <div className="tv-split">
      <EndpointMenu current={current} onChoose={choose} />
      <div className="tv-pane" ref={pane}>
        <header className="tv-doc-intro">
          <h2>Portfolio API</h2>
          <p className="tv-lead">Four read-only endpoints that describe my work. No key needed.</p>
          <p><span className="tv-soft">Base URL</span> <code>{BASE_URL}</code></p>
        </header>
        {endpoints.map((e) => <EndpointDoc key={e.id} endpoint={e} />)}
      </div>
    </div>
  );
}
