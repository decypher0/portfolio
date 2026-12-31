import { CSSProperties, FormEvent, Fragment, ReactNode, useEffect, useRef, useState } from 'react';
import { ApiResponse, BASE_URL, endpoints, parseUrl, request, statusText } from '../api/endpoints';
import Json from './Json';
import { Preview } from './Sections';
import '../styles/postman.css';

const STOPS = [
  { name: 'Client', color: '#6b7280' },
  { name: 'Auth', color: '#f97316' },
  { name: 'Controller', color: '#3b82f6' },
  { name: 'Service', color: '#a855f7' },
  { name: 'Database', color: '#10b981' },
];
const STEP_MS = 320;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Where a request turns around: bad ones never get past the controller. */
const turnFor = (status: number) => (status === 200 ? STOPS.length - 1 : 2);

/** Fills in the host when only a path was given. */
const fullUrl = (url: string) => (/^https?:/.test(url) ? url : `${BASE_URL}/${url.replace(/^\//, '')}`);

interface Row { key: string; value: string; desc: string }

/** The parameters an endpoint knows, followed by any others in the URL. */
function rowsFor(url: string): Row[] {
  const { path, query } = parseUrl(url);
  const known = endpoints.find((e) => e.path === path)?.params ?? [];
  return [
    ...known.map((p) => ({ key: p.name, value: query.get(p.name) ?? '', desc: p.description })),
    ...[...query].filter(([key]) => !known.some((p) => p.name === key)).map(([key, value]) => ({ key, value, desc: '' })),
  ];
}

function urlWith(url: string, rows: Row[]) {
  const query = new URLSearchParams(rows.filter((r) => r.key && r.value).map((r) => [r.key, r.value])).toString();
  return url.split('?')[0] + (query ? `?${query}` : '');
}

const REQUEST_HEADERS: Row[] = [
  { key: 'Accept', value: 'application/json', desc: 'The API always answers in JSON' },
  { key: 'Host', value: BASE_URL.replace(/^https?:\/\//, ''), desc: 'Filled in from the URL' },
];

function Table({ rows, onChange, keysLocked }: { rows: Row[]; onChange?: (index: number, field: keyof Row, value: string) => void; keysLocked?: number }) {
  return (
    <div className="pm-table" role="table">
      <div role="row"><b role="columnheader">Key</b><b role="columnheader">Value</b><b role="columnheader">Description</b></div>
      {rows.map((row, i) => (
        <div key={i} role="row">
          {(['key', 'value', 'desc'] as const).map((field) => {
            const fixed = !onChange || (i < (keysLocked ?? 0) && field !== 'value');
            return (
              <span key={field} role="cell">
                {fixed ? row[field] : (
                  <input
                    value={row[field]} aria-label={`${row.key || 'New parameter'} ${field}`}
                    placeholder={{ key: 'Key', value: 'Value', desc: 'Description' }[field]}
                    onChange={(e) => onChange(i, field, e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck="false"
                  />
                )}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Tabs<T extends string>({ tabs, current, onChoose }: { tabs: { id: T; count?: number }[]; current: T; onChoose: (id: T) => void }) {
  return (
    <div className="pm-tabs">
      {tabs.map((t) => (
        <button type="button" key={t.id} aria-pressed={current === t.id} onClick={() => onChoose(t.id)}>
          {t.id}{t.count ? <small>{t.count}</small> : null}
        </button>
      ))}
    </div>
  );
}

/** `target` is a request sent here from another app. A new object loads again, even for the same URL. */
export default function ClientView({ target }: { target: { url: string } | null }) {
  const [url, setUrl] = useState(BASE_URL + endpoints[0].path);
  const [rows, setRows] = useState<Row[]>(() => rowsFor(url));
  const [devMode, setDevMode] = useState(false);
  const [reqTab, setReqTab] = useState<'Params' | 'Authorization' | 'Headers' | 'Body'>('Params');
  const [resTab, setResTab] = useState<'Body' | 'Cookies' | 'Headers'>('Body');
  const [format, setFormat] = useState<'raw' | 'visual'>('raw');
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [step, setStep] = useState<number | null>(null); // hops made so far, null when no trip is showing
  const [turn, setTurn] = useState(STOPS.length - 1);
  const [sending, setSending] = useState(false);
  const latest = useRef(0);

  const load = (next: string) => {
    latest.current++; // drops any request still on its way
    setUrl(next);
    setRows(rowsFor(next));
    setResponse(null);
    setStep(null);
    setSending(false);
  };

  const send = async (to: string, animate: boolean) => {
    const id = ++latest.current;
    setSending(true);
    setResponse(null);
    const result = await request(to);
    if (id !== latest.current) return;
    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const end = turnFor(result.status);
      setTurn(end);
      for (let hop = 0; hop <= end * 2; hop++) {
        setStep(hop);
        await pause(hop === end * 2 ? STEP_MS * 2 : STEP_MS);
        if (id !== latest.current) return;
      }
    }
    setStep(null);
    setResponse(result);
    setSending(false);
  };

  useEffect(() => {
    if (!target) return;
    const next = fullUrl(target.url);
    load(next);
    send(next, false);
  }, [target]);

  useEffect(() => () => { latest.current++; }, []);

  const endpoint = endpoints.find((e) => e.path === parseUrl(url).path);
  const known = endpoint?.params.length ?? 0;
  const blank = { key: '', value: '', desc: '' };
  const shownRows = devMode || rows.length === 0 ? [...rows, blank] : rows;

  const changeRow = (index: number, field: keyof Row, value: string) => {
    const next = index < rows.length ? rows.map((r, i) => (i === index ? { ...r, [field]: value } : r)) : [...rows, { ...blank, [field]: value }];
    setRows(next);
    setUrl(urlWith(url, next));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!sending) send(url, !devMode);
  };

  const outward = (i: number) => step !== null && step >= i && i <= turn;
  const returned = (i: number) => step !== null && i <= turn && step >= turn * 2 - i;
  const responseHeaders: Row[] = response ? [
    { key: 'Content-Type', value: 'application/json; charset=utf-8', desc: '' },
    { key: 'Content-Length', value: String(response.bytes), desc: '' },
  ] : [];
  const size = response && (response.bytes > 1024 ? `${(response.bytes / 1024).toFixed(2)} KB` : `${response.bytes} B`);

  const requestPane: Record<typeof reqTab, ReactNode> = {
    Params: <><h3>Query Params</h3><Table rows={shownRows} onChange={rows.length || devMode ? changeRow : undefined} keysLocked={known} /></>,
    Authorization: <p>No auth. This API is public and read-only.</p>,
    Headers: <><h3>Headers</h3><Table rows={REQUEST_HEADERS} /></>,
    Body: <p>This request does not have a body.</p>,
  };

  const responsePane: Record<typeof resTab, ReactNode> = {
    Body: response && (
      <>
        <div className="pm-format">
          <button aria-pressed={format === 'raw'} onClick={() => setFormat('raw')}>Raw JSON</button>
          <button aria-pressed={format === 'visual'} onClick={() => setFormat('visual')}>Visual Preview</button>
        </div>
        <div className="pm-output">{format === 'raw' ? <Json value={response.body} /> : <div className="pm-visual"><Preview response={response} /></div>}</div>
      </>
    ),
    Cookies: <p>No cookies were sent back.</p>,
    Headers: <Table rows={responseHeaders} />,
  };

  return (
    <div className="pm">
      <aside>
        <h2>Collections</h2>
        <nav aria-label="Requests">
          {endpoints.map((e) => (
            <button key={e.id} aria-current={endpoint?.id === e.id ? 'true' : undefined} onClick={() => load(BASE_URL + e.path)}>
              <span className="pm-get">GET</span>Get {e.title}
            </button>
          ))}
        </nav>
      </aside>

      <div className="pm-work">
        <form className="pm-request" onSubmit={submit}>
          <div className="pm-head">
            <h2>API Client</h2>
            <label>
              Developer Mode
              <input type="checkbox" role="switch" checked={devMode} onChange={(e) => setDevMode(e.target.checked)} />
            </label>
          </div>
          <div className="pm-url">
            <span className="pm-get">GET</span>
            <input
              id="request-url" aria-label="Request URL" value={url} readOnly={!devMode}
              onChange={(e) => { setUrl(e.target.value); setRows(rowsFor(e.target.value)); }}
              autoComplete="off" autoCapitalize="none" spellCheck="false"
            />
            <button className="pm-send" disabled={sending}>{sending ? 'Sending...' : 'Send'}</button>
          </div>
          <Tabs tabs={[{ id: 'Params' }, { id: 'Authorization' }, { id: 'Headers', count: REQUEST_HEADERS.length }, { id: 'Body' }]} current={reqTab} onChoose={setReqTab} />
          <div className="pm-request-pane">{requestPane[reqTab]}</div>
        </form>

        <section className="pm-response" aria-label="Response">
          {step === null && (
            <div className="pm-meta">
              <Tabs tabs={[{ id: 'Body' }, { id: 'Cookies' }, { id: 'Headers', count: responseHeaders.length }]} current={resTab} onChoose={setResTab} />
              {response && (
                <p role="status">
                  <span>Status: <b className={response.status === 200 ? '' : 'pm-bad'}>{response.status} {statusText[response.status]}</b></span>
                  <span>Time: <b>{response.ms} ms</b></span>
                  <span>Size: <b>{size}</b></span>
                </p>
              )}
            </div>
          )}
          <div className="pm-body">
            {step !== null ? (
              <div className="pm-pipeline" role="img" aria-label="The request travels from the client through auth, controller and service to the database, and back">
                {STOPS.map((stop, i) => (
                  <Fragment key={stop.name}>
                    {i > 0 && <span className={`pm-track${outward(i) ? ' out' : ''}${returned(i - 1) ? ' back' : ''}`} style={{ '--c': stop.color } as CSSProperties} />}
                    <span className={`pm-node${returned(i) ? ' back' : outward(i) ? ' out' : ''}`} style={{ '--c': stop.color } as CSSProperties}>{stop.name}</span>
                  </Fragment>
                ))}
              </div>
            ) : response ? responsePane[resTab] : (
              <p className="pm-empty">{sending ? 'Sending...' : 'No response data yet. Click Send.'}</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
