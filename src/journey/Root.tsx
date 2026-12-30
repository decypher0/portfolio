import { Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react';
import Journey from './Journey';
import Landing from './Landing';
import './journey.css';

// Loaded only when chosen, so plain-view visitors don't download the API views.
const TechView = lazy(() => import('../App'));

type View = 'landing' | 'plain' | 'tech';
const currentView = (): View => {
  const hash = window.location.hash.slice(1);
  return hash === 'plain' || hash === 'tech' ? hash : 'landing';
};

/** Picks the view from the address, so each one can be linked to directly. */
export default function Root() {
  const [view, setView] = useState<View>(currentView);

  useEffect(() => {
    const onHash = () => setView(currentView());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.view = view;
    window.scrollTo(0, 0);
  }, [view]);

  if (view === 'landing') return <Landing />;
  if (view === 'plain') return <Journey />;
  return <Suspense fallback={null}><TechView /></Suspense>;
}
