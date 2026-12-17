import { useEffect, useState, useSyncExternalStore } from 'react';
import { go, records, setCount, startSession, update, useStore, volume } from '../lib.js';
import { Demo, Empty, Head, Picker, useData } from '../ui.jsx';

/* rest timer shared across pages */
let end = 0;
const subs = new Set();
export const startRest = (sec) => { end = sec ? Date.now() + sec * 1000 : 0; subs.forEach((f) => f()); };
const useEnd = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => end);
function useTick(on) { const [, set] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => set((x) => x + 1), 250); return () => clearInterval(t); }, [on]); }
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function RestTimer() {
  const e = useEnd();
  useTick(!!e);
  if (!e) return null;
  const left = Math.ceil((e - Date.now()) / 1000);
  return <div className={`timer ${left <= 0 ? 'done' : ''}`} role="timer"><span>{left > 0 ? `Rest ${clock(left)}` : 'Go! Rest over'}</span>
    {left > 0 && <button onClick={() => startRest(left + 15)}>+15s</button>}<button onClick={() => startRest(0)}>{left > 0 ? 'Skip' : 'OK'}</button></div>;
}

export function Workout() {
  const { byId } = useData();
  const { session: s, routines, history } = useStore();
  const [picking, setPicking] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [msg, setMsg] = useState('');
  const [summary, setSummary] = useState(null);
  useTick(!!s);
  if (summary) return <><Head title="Workout complete 💪" sub={summary.name} />
    <div className="stats"><div className="card stat"><strong>{setCount(summary)}</strong><span>sets</span></div><div className="card stat"><strong>{Math.round(volume(summary)).toLocaleString()} kg</strong><span>volume</span></div><div className="card stat"><strong>{Math.max(1, Math.round((summary.end - summary.start) / 60000))}</strong><span>minutes</span></div></div>
    <div className="row"><a className="btn" href="#dashboard">View progress</a><button className="btn ghost" onClick={() => setSummary(null)}>Done</button></div></>;
  if (!s) return <><Head title="Workout Tracker" sub="Log sets, reps, weight and rest" />
    <div className="card"><h2>Start a session</h2><div className="row wrap"><button className="btn" onClick={() => startSession('Workout', [])}>Empty workout</button><a className="btn ghost" href="#generator">Generate one</a><a className="btn ghost" href="#programs">Follow a program</a></div></div>
    {routines.length > 0 && <div className="tiles">{routines.map((r) => <button key={r.id} className="card tile select" onClick={() => startSession(r.name, r.items)}><b>{r.name}</b><span>{r.items.length} exercises ▶</span></button>)}</div>}</>;

  const pr = records(history);
  const save = (items) => update({ session: { ...s, items } });
  const setSet = (i, j, p) => save(s.items.map((it, a) => (a !== i ? it : { ...it, sets: it.sets.map((x, b) => (b !== j ? x : { ...x, ...p })) })));
  const check = (i, j) => {
    const x = s.items[i].sets[j];
    if (!x.done && !(+x.reps > 0)) return setMsg('Enter the reps (or seconds) before ticking a set.');
    setMsg(''); setSet(i, j, { done: !x.done });
    if (!x.done) startRest(s.items[i].rest);
  };
  const last = (id) => history.find((w) => w.items.some((i) => i.id === id))?.items.find((i) => i.id === id).sets.map((x) => `${x.kg || 0}×${x.reps}`).join(', ');
  const done = s.items.reduce((t, i) => t + i.sets.filter((x) => x.done).length, 0);
  const finish = () => {
    if (!done) return setMsg('Tick at least one completed set before finishing.');
    const w = { id: s.id, name: s.name, start: s.start, end: Date.now(), items: s.items.map((i) => ({ id: i.id, sets: i.sets.filter((x) => x.done).map((x) => ({ kg: +x.kg || 0, reps: +x.reps })) })).filter((i) => i.sets.length) };
    update((st) => ({ history: [w, ...st.history], session: null }));
    startRest(0); setSummary(w); scrollTo(0, 0);
  };
  return <><Head title={s.name} sub={`${clock(Math.floor((Date.now() - s.start) / 1000))} elapsed · ${done} sets done`}>
    <div className="row"><button className="btn" onClick={finish}>Finish</button><button className="btn ghost" onClick={() => { if (!discard) return setDiscard(true); update({ session: null }); startRest(0); go('workout'); }}>{discard ? 'Tap again to discard' : 'Discard'}</button></div></Head>
    <div className="row wrap"><span>Rest timer:</span>{[30, 60, 90, 120, 180].map((n) => <button key={n} className="chip" onClick={() => startRest(n)}>{n}s</button>)}</div>
    {msg && <div className="warn" role="alert">{msg}</div>}
    {!s.items.length && <Empty>Add your first exercise.</Empty>}
    {s.items.map((it, i) => { const e = byId[it.id]; const all = it.sets.length && it.sets.every((x) => x.done); return <div className={`card ${all ? 'complete' : ''}`} key={`${it.id}-${i}`}>
      <div className="row"><a className="thumb" href={`#ex-${e.id}`}><Demo ex={e} frame={0} /></a><div className="grow"><h3>{all ? '✓ ' : ''}{e.name}</h3><p className="fine">Target {it.target} · rest {it.rest}s{last(it.id) && ` · last: ${last(it.id)}`}{pr[it.id]?.kg ? ` · best ${pr[it.id].kg} kg` : ''}</p></div>
        <button className="icon" aria-label="Remove exercise" onClick={() => save(s.items.filter((_, a) => a !== i))}>✕</button></div>
      <div className="sets"><span>Set</span><span>kg</span><span>Reps / sec</span><span>Done</span>
        {it.sets.map((x, j) => <div key={j} style={{ display: 'contents' }}><span>{j + 1}</span>
          <input type="number" inputMode="decimal" min="0" step="0.5" aria-label={`Set ${j + 1} weight`} value={x.kg} placeholder="0" onChange={(ev) => setSet(i, j, { kg: ev.target.value })} />
          <input type="number" inputMode="numeric" min="0" aria-label={`Set ${j + 1} reps`} value={x.reps} onChange={(ev) => setSet(i, j, { reps: ev.target.value })} />
          <button className={`tick ${x.done ? 'on' : ''}`} aria-pressed={x.done} aria-label={`Complete set ${j + 1}`} onClick={() => check(i, j)}>✓</button></div>)}
      </div>
      <button className="link" onClick={() => save(s.items.map((y, a) => (a !== i ? y : { ...y, sets: [...y.sets, { kg: y.sets.at(-1)?.kg || '', reps: '', done: false }] })))}>+ Add set</button>
      {it.sets.length > 1 && <button className="link" onClick={() => save(s.items.map((y, a) => (a !== i ? y : { ...y, sets: y.sets.slice(0, -1) })))}>− Remove set</button>}
    </div>; })}
    <button className="btn ghost" onClick={() => setPicking(true)}>+ Add exercise</button>
    {picking && <Picker onClose={() => setPicking(false)} onPick={(e) => { save([...s.items, { id: e.id, rest: 90, target: '3 × 8-12', sets: [1, 2, 3].map(() => ({ kg: '', reps: '', done: false })) }]); setPicking(false); }} />}
  </>;
}
