import { useEffect, useMemo, useState } from 'react';
import { update, useStore } from './lib.js';
import { DataCtx } from './ui.jsx';
import { Home, Library, Detail, Muscles, MusclePage } from './pages/explore.jsx';
import { Generator, Builder, Routines, Programs, ProgramPage, Goals, Warmups } from './pages/train.jsx';
import { Workout, RestTimer } from './pages/tracker.jsx';
import { Dashboard, Profile, Nutrition } from './pages/me.jsx';

const NAV = [['home', 'Home', '⌂'], ['exercises', 'Exercises', '▦'], ['muscles', 'Muscles', '◉'], ['generator', 'Generator', '⚡'], ['builder', 'Builder', '✎'], ['programs', 'Programs', '☰'], ['workout', 'Tracker', '▶'], ['routines', 'My routines', '★'], ['dashboard', 'Dashboard', '▲'], ['goals', 'Goals', '◎'], ['warmups', 'Warm-up & stretch', '∿'], ['nutrition', 'Nutrition', '◍'], ['profile', 'Profile', '☺']];
const PAGES = { home: Home, exercises: Library, muscles: Muscles, generator: Generator, builder: Builder, programs: Programs, workout: Workout, routines: Routines, dashboard: Dashboard, goals: Goals, warmups: Warmups, nutrition: Nutrition, profile: Profile };

function useRoute() {
  const read = () => location.hash.slice(1) || 'home';
  const [r, setR] = useState(read);
  useEffect(() => { const f = () => { setR(read()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}

export default function App() {
  const route = useRoute();
  const { theme, session } = useStore();
  const [all, setAll] = useState(null);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const load = () => { setError(false); fetch('./data/exercises.json').then((r) => (r.ok ? r.json() : Promise.reject())).then(setAll).catch(() => setError(true)); };
  useEffect(load, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => setOpen(false), [route]);
  const data = useMemo(() => ({ all: all || [], byId: Object.fromEntries((all || []).map((e) => [e.id, e])) }), [all]);

  let Page = PAGES[route], param;
  if (!Page) {
    if (route.startsWith('ex-')) { Page = Detail; param = route.slice(3); }
    else if (route.startsWith('muscle-')) { Page = MusclePage; param = route.slice(7); }
    else if (route.startsWith('program-')) { Page = ProgramPage; param = route.slice(8); }
    else Page = Home;
  }
  const current = NAV.find((n) => n[0] === route);
  useEffect(() => { document.title = current && route !== 'home' ? `${current[1]} — IRONCORE` : 'IRONCORE — Build Your Strength. Shape Your Body.'; }, [route]);

  return (
    <DataCtx.Provider value={data}>
      <aside className={open ? 'open' : ''}>
        <a className="logo" href="#home">IRON<span>CORE</span></a>
        <nav>{NAV.map(([id, label, icon]) => <a key={id} href={`#${id}`} className={route === id ? 'on' : ''}><i aria-hidden="true">{icon}</i>{label}{id === 'workout' && session && <em>live</em>}</a>)}</nav>
        <button className="btn ghost small" onClick={() => update({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? '☀ Light theme' : '☾ Dark theme'}</button>
      </aside>
      <div className="topbar"><button className="icon" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button><a className="logo" href="#home">IRON<span>CORE</span></a></div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <main>
        {error ? <div className="empty">Couldn’t load the exercise database. <button className="btn" onClick={load}>Retry</button></div>
          : !all ? <div className="loading" role="status"><span />Loading exercises…</div>
          : <Page key={route} param={param} />}
        <footer>
          <div><b className="logo">IRON<span>CORE</span></b><p>Build Your Strength. Shape Your Body.</p></div>
          {[['Train', ['generator', 'builder', 'programs', 'workout']], ['Learn', ['exercises', 'muscles', 'warmups', 'nutrition']], ['You', ['dashboard', 'routines', 'goals', 'profile']]].map(([h, ids]) => <div key={h}><h4>{h}</h4>{ids.map((id) => <a key={id} href={`#${id}`}>{NAV.find((n) => n[0] === id)[1]}</a>)}</div>)}
          <p className="fine">Exercise photos and instructions: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">free-exercise-db</a> (public domain). General information, not medical advice. Your data stays in this browser.</p>
        </footer>
      </main>
      <RestTimer />
    </DataCtx.Provider>
  );
}
