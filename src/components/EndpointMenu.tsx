import { EndpointId, endpoints } from '../api/endpoints';

interface Props {
  current: EndpointId | null;
  onChoose: (id: EndpointId) => void;
}

export default function EndpointMenu({ current, onChoose }: Props) {
  return (
    <nav className="tv-side" aria-label="Endpoints">
      {endpoints.map((e) => (
        <button key={e.id} aria-current={current === e.id ? 'true' : undefined} onClick={() => onChoose(e.id)}>
          <span className="tv-get">GET</span> /{e.id}
        </button>
      ))}
    </nav>
  );
}
