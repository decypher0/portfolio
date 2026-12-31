import { useEffect, useState } from 'react';
import { FaApple } from 'react-icons/fa';
import { FiMoon, FiSun, FiTerminal } from 'react-icons/fi';
import { SiPostman, SiSwagger } from 'react-icons/si';
import { useViewMode } from './context/ViewModeContext';
import { profileData } from './api/data';
import { formatDate, OpenTarget, Theme } from './components/commands';
import Terminal from './components/Terminal';
import ClientView from './components/ClientView';
import DocsView from './components/DocsView';
import Window from './components/Window';
import '@fontsource-variable/jetbrains-mono';
import './styles/tech.css';

type AppId = 'terminal' | 'client' | 'docs';

const apps = [
  { id: 'terminal', name: 'Terminal', title: 'gaurav@portfolio', icon: FiTerminal, look: 'terminal' },
  { id: 'client', name: 'Postman', title: 'Postman', icon: SiPostman, look: 'postman' },
  { id: 'docs', name: 'Swagger', title: 'Swagger', icon: SiSwagger, look: 'swagger' },
] as const;

function savedTheme(): Theme {
  try {
    return localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(timer);
  }, []);
  return <time>{formatDate(now, false)}</time>;
}

/** The tech view: a MacBook with Terminal, Postman and Swagger installed. */
function App() {
  const { mode, setMode } = useViewMode();
  const [stack, setStack] = useState<AppId[]>([mode === 'plain' ? 'terminal' : mode]); // open apps, front one last
  const [minimised, setMinimised] = useState<AppId[]>([]);
  const [target, setTarget] = useState<{ url: string } | null>(null);
  const [theme, setThemeState] = useState<Theme>(savedTheme);

  const visible = stack.filter((id) => !minimised.includes(id));
  const front = visible[visible.length - 1];

  const setTheme = (next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem('theme', next);
    } catch { /* storage can be blocked; the theme still changes for this visit */ }
  };

  const show = (id: AppId) => {
    setStack((all) => [...all.filter((a) => a !== id), id]);
    setMinimised((all) => all.filter((a) => a !== id));
    setMode(id); // reopened when the visitor comes back from the plain view
  };

  const open = (where: OpenTarget, url?: string) => {
    if (where === 'plain') {
      window.location.hash = 'plain';
      return;
    }
    if (url) setTarget({ url });
    show(where === 'postman' ? 'client' : 'docs');
  };

  const close = (id: AppId) => {
    setStack((all) => all.filter((a) => a !== id));
    if (id === 'client') setTarget(null);
  };

  return (
    <div className="tv" data-theme={theme}>
      <div className="tv-screen">
        <header className="tv-menubar">
          <FaApple aria-hidden="true" />
          <strong>{apps.find((a) => a.id === front)?.name ?? 'Finder'}</strong>
          <a href="#plain">Plain view</a>
          <button className="tv-theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            {theme === 'dark' ? <FiSun /> : <FiMoon />}
          </button>
          <Clock />
        </header>
        <main className="tv-stage">
          <p className="tv-wall"><strong>{profileData.name}</strong>{profileData.title}</p>
          {apps.map((a, i) => stack.includes(a.id) && (
            <Window
              key={a.id}
              title={a.title}
              look={a.look}
              depth={stack.indexOf(a.id)}
              front={front === a.id}
              hidden={minimised.includes(a.id)}
              shift={i}
              onFocus={() => show(a.id)}
              onClose={() => close(a.id)}
              onMinimise={() => setMinimised((all) => [...all, a.id])}
            >
              {a.id === 'terminal' ? <Terminal visible={front === 'terminal'} theme={theme} setTheme={setTheme} open={open} />
                : a.id === 'client' ? <ClientView target={target} />
                : <DocsView />}
            </Window>
          ))}
        </main>
        <nav className="tv-dock" aria-label="Apps">
          {apps.map(({ id, name, icon: Icon, look }) => (
            <button key={id} className={`tv-app-${look}`} aria-current={front === id ? 'page' : undefined} data-open={stack.includes(id) || undefined} onClick={() => show(id)}>
              <i><Icon aria-hidden="true" /></i>{name}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

export default App;
