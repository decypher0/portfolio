import { FormEvent, useEffect, useRef, useState } from 'react';
import { ApiResponse, BASE_URL, EndpointId, endpoints, getEndpoint, parseUrl, request, statusText } from '../api/endpoints';
import EndpointMenu from './EndpointMenu';
import Json from './Json';
import { Preview } from './Sections';

const STOPS = ['Client', 'Auth', 'Controller', 'Service', 'Database'];
const STEP_MS = 180;

/** Where a request turns around: bad ones never get past the controller. */
const turnFor = (status: number) => (status === 200 ? STOPS.length - 1 : 2);

/** Fills in the host when only a path was given. */
const fullUrl = (url: string) => (/^https?:/.test(url) ? url : `${BASE_URL}/${url.replace(/^\//, '')}`);

interface Props {
  /** What to load. A new object loads again, even for the same URL. */
  target: { url: string };
}

export default function ClientView({ target }: Props) {
  const [url, setUrl] = useState(fullUrl(target.url));
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [step, setStep] = useState<number | null>(null); // hops made so far, null when idle
  const [turn, setTurn] = useState(STOPS.length - 1);
  const [sending, setSending] = useState(false);
  const [tab, setTab] = useState<'json' | 'preview'>('json');
  const latest = useRef(0);

  const send = async (target: string, animate: boolean) => {
    const id = ++latest.current;
    setSending(true);
    setStep(null);
    const result = await request(target);
    if (id !== latest.current) return;

    const end = turnFor(result.status);
    setTurn(end);
    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setResponse(null);
      for (let hop = 0; hop <= end * 2; hop++) {
        setStep(hop);
        await new Promise((r) => setTimeout(r, STEP_MS));
        if (id !== latest.current) return;
      }
    }
    setStep(end * 2);
    setResponse(result);
    setSending(false);
  };

  // Opening a URL shows its response straight away. Send replays the full trip.
  const load = (next: string) => {
    setUrl(fullUrl(next));
    send(next, false);
  };
  useEffect(() => { load(target.url); }, [target]);

  useEffect(() => () => { latest.current++; }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    send(url, true);
  };

  const { path, query } = parseUrl(url);
  const endpoint = endpoints.find((e) => e.path === path);
  const params = endpoint?.params ?? [];
  const setParam = (name: string, value: string) => {
    if (value) query.set(name, value);
    else query.delete(name);
    const search = query.toString();
    setUrl(`${BASE_URL}${path}${search ? `?${search}` : ''}`);
  };

  const stopState = (i: number) => {
    if (step === null || i > turn) return '';
    if (step >= turn * 2 - i) return 'done';
    return step >= i ? 'out' : '';
  };

  return (
    <div className="tv-split">
      <EndpointMenu current={endpoint?.id ?? null} onChoose={(id: EndpointId) => load(getEndpoint(id).path)} />
      <div className="tv-pane tv-client">
        <form onSubmit={submit}>
          <div className="tv-url">
            <span className="tv-get">GET</span>
            <input id="request-url" aria-label="Request URL" value={url} onChange={(e) => setUrl(e.target.value)} spellCheck="false" autoCapitalize="none" autoComplete="off" />
            <button className="tv-btn" disabled={sending}>Send</button>
          </div>
          {params.length > 0 && (
            <div className="tv-params">
              {params.map((p) => (
                <label key={p.name} htmlFor={`param-${p.name}`}>
                  <span><code>{p.name}</code> {p.description}</span>
                  <input id={`param-${p.name}`} value={query.get(p.name) ?? ''} placeholder={p.example} onChange={(e) => setParam(p.name, e.target.value)} autoComplete="off" autoCapitalize="none" />
                </label>
              ))}
            </div>
          )}
        </form>

        <ol className="tv-trip" aria-label="Path of the request">
          {STOPS.map((stop, i) => <li key={stop} className={stopState(i)}>{stop}</li>)}
        </ol>

        <section className="tv-response" aria-label="Response">
          <div className="tv-response-bar">
            <div className="tv-tabs">
              <button aria-pressed={tab === 'json'} onClick={() => setTab('json')}>JSON</button>
              <button aria-pressed={tab === 'preview'} onClick={() => setTab('preview')}>Preview</button>
            </div>
            <p role="status">
              {response ? (
                <>
                  <span className={response.status === 200 ? 'tv-ok' : 'tv-bad'}>{response.status} {statusText[response.status]}</span>
                  <span>{response.ms} ms</span>
                  <span>{response.bytes > 1024 ? `${(response.bytes / 1024).toFixed(1)} KB` : `${response.bytes} B`}</span>
                </>
              ) : <span>Sending</span>}
            </p>
          </div>
          <div className="tv-response-body">
            {response && (tab === 'json' ? <Json value={response.body} /> : <div className="tv-preview"><Preview response={response} /></div>)}
          </div>
        </section>
      </div>
    </div>
  );
}
