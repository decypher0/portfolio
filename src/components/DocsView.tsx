import { useState } from 'react';
import { FiChevronDown, FiLock, FiUnlock } from 'react-icons/fi';
import { ApiResponse, BASE_URL, Endpoint, endpoints, request, statusText } from '../api/endpoints';
import '../styles/swagger.css';

/** The endpoint's fields as an OpenAPI schema. */
function schemaOf({ fields, returns }: Endpoint) {
  const properties = Object.fromEntries(fields.map(([name, type]) => {
    if (type === 'string[]') return [name, { type: 'array', items: { type: 'string' } }];
    if (type === 'url') return [name, { type: 'string', format: 'uri' }];
    return [name, { type: 'string', ...(type.includes('optional') && { nullable: true }) }];
  }));
  const object = { type: 'object', properties };
  return returns === 'array' ? { type: 'array', items: object } : object;
}

function Operation({ endpoint }: { endpoint: Endpoint }) {
  const [expanded, setExpanded] = useState(false);
  const [trying, setTrying] = useState(false);
  const [sending, setSending] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ url: string; response: ApiResponse } | null>(null);

  const execute = async () => {
    setSending(true);
    const query = new URLSearchParams(Object.entries(values).filter(([, v]) => v)).toString();
    const url = `${BASE_URL}${endpoint.path}${query ? `?${query}` : ''}`;
    setResult({ url, response: await request(url) });
    setSending(false);
  };

  const cancel = () => {
    setTrying(false);
    setResult(null);
    setValues({});
  };

  return (
    <div className="sw-op">
      <button className="sw-summary" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span className="sw-method">GET</span>
        <span className="sw-path">{endpoint.path}</span>
        <span className="sw-desc">{endpoint.description}</span>
        <FiChevronDown aria-hidden="true" />
      </button>

      {expanded && (
        <div className="sw-op-body">
          <div className="sw-section">
            <h4>{endpoint.params.length ? 'Parameters' : 'No parameters'}</h4>
            {trying
              ? <button className="sw-cancel" onClick={cancel}>Cancel</button>
              : <button className="sw-try" onClick={() => setTrying(true)}>Try it out</button>}
          </div>

          {endpoint.params.length > 0 && (
            <table>
              <thead><tr><th className="sw-name">Name</th><th>Description</th></tr></thead>
              <tbody>
                {endpoint.params.map((p) => (
                  <tr key={p.name}>
                    <td><b>{p.name}</b><code>{p.type}</code><small>(query)</small></td>
                    <td>
                      <label htmlFor={`sw-${endpoint.id}-${p.name}`}>{p.description}</label>
                      <input
                        id={`sw-${endpoint.id}-${p.name}`} disabled={!trying} placeholder={p.example} value={values[p.name] ?? ''}
                        onChange={(e) => setValues((v) => ({ ...v, [p.name]: e.target.value }))} autoComplete="off" autoCapitalize="none"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {trying && <button className="sw-execute" onClick={execute} disabled={sending}>{sending ? 'Executing...' : 'Execute'}</button>}

          {result ? (
            <>
              <h4>Server response</h4>
              <p className="sw-url"><small>Request URL</small><code>{result.url}</code></p>
              <table>
                <thead><tr><th className="sw-code">Code</th><th>Details</th></tr></thead>
                <tbody>
                  <tr>
                    <td><b className={result.response.status === 200 ? 'sw-good' : 'sw-bad'}>{result.response.status}</b></td>
                    <td role="status">
                      <small>{statusText[result.response.status]}, response body</small>
                      <pre className="sw-dark" tabIndex={0}>{JSON.stringify(result.response.body, null, 2)}</pre>
                    </td>
                  </tr>
                </tbody>
              </table>
            </>
          ) : (
            <>
              <h4>Responses</h4>
              <table>
                <thead><tr><th className="sw-code">Code</th><th>Description</th></tr></thead>
                <tbody>
                  <tr>
                    <td><b className="sw-good">200</b></td>
                    <td>Successful operation<small>Schema</small><pre tabIndex={0}>{JSON.stringify(schemaOf(endpoint), null, 2)}</pre></td>
                  </tr>
                  {endpoint.params.length > 0 && <tr><td><b className="sw-bad">400</b></td><td>A parameter has a value the API can't use</td></tr>}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function DocsView() {
  const [authorized, setAuthorized] = useState(false);
  return (
    <div className="sw">
      <div className="sw-page">
        <header>
          <div>
            <h2>Portfolio API <span>1.0.0</span><span className="sw-oas">OAS3</span></h2>
            <p className="sw-base"><b>[ Base URL:</b> {BASE_URL.replace('https://', '')}/v1 <b>]</b></p>
          </div>
          <div className="sw-auth">
            <button aria-pressed={authorized} onClick={() => setAuthorized(!authorized)}>{authorized ? 'Authorized' : 'Authorize'} {authorized ? <FiLock aria-hidden="true" /> : <FiUnlock aria-hidden="true" />}</button>
            {authorized && <p role="status">You're in. This API is public, so no key is needed.</p>}
          </div>
        </header>
        <h3>default</h3>
        {endpoints.map((e) => <Operation key={e.id} endpoint={e} />)}
      </div>
    </div>
  );
}
