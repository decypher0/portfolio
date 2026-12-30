import { useEffect, useLayoutEffect, useState } from 'react';
import { FiMoon, FiSun } from 'react-icons/fi';
import { useViewMode } from './context/ViewModeContext';
import { profileData } from './api/data';
import { EndpointId, endpoints } from './api/endpoints';
import { ViewMode } from './types';
import ProfileView from './components/ProfileView';
import ClientView from './components/ClientView';
import DocsView from './components/DocsView';
import '@fontsource-variable/jetbrains-mono';
import './styles/tech.css';

const tabs: { mode: ViewMode; label: string }[] = [
  { mode: 'terminal', label: 'Profile' },
  { mode: 'client', label: 'API client' },
  { mode: 'docs', label: 'API docs' },
];

/** The tech view: four endpoints in the side menu, and three ways to look at them in the tabs. */
function App() {
  const { mode, setMode } = useViewMode();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [endpoint, setEndpoint] = useState<EndpointId>('profile');

  const scrollTo = (id: EndpointId, behavior: ScrollBehavior) => {
    if (id === 'profile' && mode !== 'docs') window.scrollTo({ top: 0, behavior });
    else document.getElementById(id)?.scrollIntoView({ behavior });
  };

  const choose = (id: EndpointId) => {
    setEndpoint(id);
    if (mode !== 'client') {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollTo(id, reduced ? 'instant' : 'smooth');
    }
  };

  // Changing tab keeps your place.
  useLayoutEffect(() => {
    if (mode === 'client' || endpoint === 'profile') window.scrollTo(0, 0);
    else scrollTo(endpoint, 'instant');
  }, [mode]);

  // Mark the section being read in the side menu.
  useEffect(() => {
    if (mode === 'client') return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setEndpoint(e.target.id as EndpointId); }),
      { rootMargin: '-25% 0px -74% 0px' },
    );
    endpoints.forEach((e) => {
      const el = document.getElementById(e.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [mode]);

  const openClient = (id: EndpointId) => {
    setEndpoint(id);
    setMode('client');
  };
  const openDocs = () => setMode('docs');

  return (
    <div className="tv" data-theme={theme}>
      <header className="tv-top">
        <button className="tv-name" onClick={() => { setMode('terminal'); setEndpoint('profile'); window.scrollTo(0, 0); }}>
          {profileData.name}
        </button>
        <nav className="tv-modes" aria-label="Ways to view">
          {tabs.map((t) => (
            <button key={t.mode} aria-current={mode === t.mode || (mode === 'plain' && t.mode === 'terminal') ? 'page' : undefined} onClick={() => setMode(t.mode)}>
              {t.label}
            </button>
          ))}
        </nav>
        <a className="tv-plain" href="#plain">Plain view</a>
        <button className="tv-theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
          {theme === 'dark' ? <FiSun /> : <FiMoon />}
        </button>
      </header>
      <nav className="tv-side" aria-label="Endpoints">
        {endpoints.map((e) => (
          <button key={e.id} aria-current={endpoint === e.id ? 'true' : undefined} onClick={() => choose(e.id)}>/{e.id}</button>
        ))}
      </nav>
      <main className="tv-main">
        {mode === 'client' ? <ClientView endpoint={endpoint} onEndpoint={setEndpoint} />
          : mode === 'docs' ? <DocsView />
          : <ProfileView goTo={choose} openClient={openClient} openDocs={openDocs} />}
      </main>
    </div>
  );
}

export default App;
