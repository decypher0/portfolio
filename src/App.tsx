import { useEffect, useState } from 'react';
import { FiBookOpen, FiMoon, FiSend, FiSun, FiTerminal } from 'react-icons/fi';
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
  { id: 'terminal', label: 'Terminal', title: 'gaurav@portfolio', icon: FiTerminal },
  { id: 'client', label: 'API client', title: 'API client', icon: FiSend },
  { id: 'docs', label: 'API docs', title: 'API docs', icon: FiBookOpen },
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

/** The tech view: a small desktop where each way of looking at the portfolio is an app. */
function App() {
  const { mode, setMode } = useViewMode();
  const front: AppId = mode === 'plain' ? 'terminal' : mode;
  const [opened, setOpened] = useState<AppId[]>([front]);
  const [showing, setShowing] = useState(true); // false when the front window is closed or minimised
  const [maximised, setMaximised] = useState(false);
  const [target, setTarget] = useState({ url: '/v1/profile' });
  const [theme, setThemeState] = useState<Theme>(savedTheme);

  const setTheme = (next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem('theme', next);
    } catch { /* storage can be blocked; the theme still changes for this visit */ }
  };

  const show = (id: AppId) => {
    setOpened((all) => (all.includes(id) ? all : [...all, id]));
    setMode(id);
    setShowing(true);
  };

  const open = (where: OpenTarget, url?: string) => {
    if (where === 'plain') {
      window.location.hash = 'plain';
      return;
    }
    if (url) setTarget({ url });
    show(where);
  };

  const close = (id: AppId) => {
    setOpened((all) => all.filter((a) => a !== id));
    setShowing(false);
    setMaximised(false);
  };

  return (
    <div className="tv" data-theme={theme}>
      <header className="tv-menubar">
        <strong>{profileData.name}</strong>
        <a href="#plain">Plain view</a>
        <Clock />
        <button className="tv-theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
          {theme === 'dark' ? <FiSun /> : <FiMoon />}
        </button>
      </header>
      <main className="tv-stage">
        {!showing && <p className="tv-wall"><strong>{profileData.name}</strong>{profileData.title}</p>}
        {apps.filter((a) => opened.includes(a.id)).map((a) => (
          <Window
            key={a.id}
            title={a.title}
            hidden={!showing || front !== a.id}
            maximised={maximised}
            onClose={() => close(a.id)}
            onMinimise={() => setShowing(false)}
            onMaximise={() => setMaximised(!maximised)}
          >
            {a.id === 'terminal' ? <Terminal visible={showing && front === 'terminal'} theme={theme} setTheme={setTheme} open={open} />
              : a.id === 'client' ? <ClientView target={target} />
              : <DocsView />}
          </Window>
        ))}
      </main>
      <nav className="tv-dock" aria-label="Apps">
        {apps.map(({ id, label, icon: Icon }) => (
          <button key={id} aria-current={showing && front === id ? 'page' : undefined} data-open={opened.includes(id) || undefined} onClick={() => show(id)}>
            <Icon aria-hidden="true" />{label}
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
