import { useState } from 'react';
import { EQUIPMENT, GOALS, LEVELS, MUSCLES, PROGRAMS, alternatives, canDo, generate, go, pool, prescribe, programDay, startSession, toggle, uid, update, useStore } from '../lib.js';
import { BodyMap, Chips, Demo, Empty, Head, Picker, cap, useData } from '../ui.jsx';

/** Editable list of exercises: shared by the generator and the custom builder. */
function PlanEditor({ plan, setPlan, eq }) {
  const { all, byId } = useData();
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState('');
  const items = plan.items;
  const set = (next) => { setMsg(''); setPlan({ ...plan, items: next }); };
  const patch = (i, p) => set(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const move = (i, d) => { const n = [...items]; [n[i], n[i + d]] = [n[i + d], n[i]]; set(n); };
  const replace = (i) => {
    const current = byId[items[i].id];
    const options = alternatives(all, current, eq, 12).filter((a) => !items.some((x) => x.id === a.id));
    if (!options.length) return setMsg(`No other ${current.m[0]} option with your equipment.`);
    patch(i, { id: options[Math.floor(Math.random() * options.length)].id });
  };
  const save = () => {
    const name = plan.name.trim() || 'My routine';
    const id = plan.id || uid();
    update((s) => ({ routines: [{ id, name, items }, ...s.routines.filter((r) => r.id !== id)] }));
    setPlan({ ...plan, id, name }); setMsg('Saved to My routines.');
  };
  return <div className="plan">
    <div className="row wrap"><input value={plan.name} maxLength={60} onChange={(e) => setPlan({ ...plan, name: e.target.value })} aria-label="Workout name" />
      <button className="btn" disabled={!items.length} onClick={() => startSession(plan.name || 'Workout', items)}>▶ Start workout</button>
      <button className="btn ghost" disabled={!items.length} onClick={save}>Save</button>
      <button className="btn ghost" onClick={() => setPicking(true)}>+ Add exercise</button></div>
    <p role="status" className="note">{msg}</p>
    {!items.length && <Empty>No exercises yet. Add one to begin.</Empty>}
    {items.map((it, i) => { const e = byId[it.id]; if (!e) return null; return (
      <div className="card item" key={`${it.id}-${i}`}>
        <a href={`#ex-${e.id}`} className="thumb"><Demo ex={e} play /></a>
        <div className="grow"><h3>{i + 1}. {e.name}</h3><div className="tags">{e.m.concat(e.s).slice(0, 3).map((m) => <span className="tag" key={m}>{cap(m)}</span>)}</div>
          <div className="nums">
            <label>Sets<input type="number" min="1" max="12" value={it.sets} onChange={(ev) => patch(i, { sets: Math.min(12, Math.max(1, +ev.target.value || 1)) })} /></label>
            <label>Reps<input value={it.reps} onChange={(ev) => patch(i, { reps: ev.target.value })} /></label>
            <label>Rest (s)<input type="number" min="0" step="15" value={it.rest} onChange={(ev) => patch(i, { rest: Math.max(0, +ev.target.value || 0) })} /></label>
          </div>
          <button className="link" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>{open === i ? 'Hide' : 'Show'} instructions</button>
          {open === i && <ol>{e.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
        </div>
        <div className="tools">
          <button className="icon" disabled={!i} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
          <button className="icon" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
          <button className="icon" onClick={() => replace(i)} aria-label="Replace exercise" title="Replace">⇄</button>
          <button className="icon" onClick={() => set(items.filter((_, j) => j !== i))} aria-label="Remove exercise" title="Remove">✕</button>
        </div>
      </div>); })}
    {picking && <Picker eq={eq} onClose={() => setPicking(false)} onPick={(e) => { set([...items, prescribe(e)]); setPicking(false); }} />}
  </div>;
}

export function Generator() {
  const { all } = useData();
  const { profile } = useStore();
  const [step, setStep] = useState(1);
  const [eq, setEq] = useState(profile?.equipment?.length ? profile.equipment : ['bodyweight']);
  const [muscles, setMuscles] = useState([]);
  const [opt, setOpt] = useState({ level: profile?.level || 'intermediate', goal: profile?.goal || 'hypertrophy', count: 6 });
  const [plan, setPlan] = useState(null);
  const [missing, setMissing] = useState([]);
  const flip = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const run = () => { const r = generate(all, { muscles, eq, ...opt }); setPlan({ name: `${muscles.slice(0, 3).join(' + ')} workout`, items: r.items }); setMissing(r.missing); setStep(3); };
  const select = (k, label, options) => <label>{label}<select value={opt[k]} onChange={(e) => setOpt({ ...opt, [k]: k === 'count' ? +e.target.value : e.target.value })}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
  return <>
    <Head title="Workout Generator" sub="Three steps to a workout that fits your equipment" />
    <div className="steps">{['Equipment', 'Muscles', 'Workout'].map((l, i) => <button key={l} className={step === i + 1 ? 'on' : ''} disabled={(i === 1 && !eq.length) || (i === 2 && !plan)} onClick={() => setStep(i + 1)}><b>{i + 1}</b>{l}</button>)}</div>
    {step === 1 && <>
      <div className="tiles">{EQUIPMENT.map(([v, l]) => <button key={v} className={`card tile select ${eq.includes(v) ? 'on' : ''}`} aria-pressed={eq.includes(v)} onClick={() => { setEq(flip(eq, v)); setPlan(null); }}><b>{l}</b><span>{eq.includes(v) ? '✓ Selected' : 'Tap to add'}</span></button>)}</div>
      <div className="row end"><button className="btn" disabled={!eq.length} onClick={() => setStep(2)}>Next: muscles →</button></div></>}
    {step === 2 && <>
      <div className="two">
        <div className="card"><BodyMap active={muscles} onPick={(m) => { setMuscles(flip(muscles, m)); setPlan(null); }} /></div>
        <div><div className="tiles compact">{MUSCLES.map((m) => { const n = pool(all, m, eq, opt.level).length; return <button key={m} disabled={!n} className={`card tile select ${muscles.includes(m) ? 'on' : ''}`} aria-pressed={muscles.includes(m)} onClick={() => { setMuscles(flip(muscles, m)); setPlan(null); }}><b>{m}</b><span>{n ? `${n} options` : 'needs more kit'}</span></button>; })}</div></div>
      </div>
      <div className="filters">
        {select('level', 'Experience', LEVELS.map((l) => [l, cap(l)]))}
        {select('goal', 'Goal', Object.entries(GOALS).map(([k, g]) => [k, g.name]))}
        {select('count', 'Exercises', [3, 4, 5, 6, 7, 8, 10, 12].map((n) => [n, n]))}
      </div>
      <div className="row between"><button className="btn ghost" onClick={() => setStep(1)}>← Equipment</button><button className="btn" disabled={!muscles.length} onClick={run}>Generate workout ⚡</button></div></>}
    {step === 3 && plan && <>
      {missing.length > 0 && <div className="warn">No {missing.join(', ')} exercise is possible with your equipment at this level.</div>}
      <div className="row end"><button className="btn ghost" onClick={run}>↻ Regenerate</button></div>
      <PlanEditor plan={plan} setPlan={setPlan} eq={eq} /></>}
  </>;
}

export function Builder() {
  const { draft } = useStore();
  const plan = draft || { name: 'My routine', items: [] };
  return <><Head title="Custom Workout Builder" sub="Pick any exercise, set the numbers, save or start">
    <button className="btn ghost" onClick={() => update({ draft: null })}>New blank routine</button></Head>
    <PlanEditor plan={plan} setPlan={(p) => update({ draft: p })} eq={['full']} /></>;
}

export function Routines() {
  const { byId } = useData();
  const { routines, bookmarks, favorites } = useStore();
  const [confirm, setConfirm] = useState(null);
  const marked = PROGRAMS.filter((p) => bookmarks.includes(p.id));
  return <><Head title="My Routines" />
    {!routines.length && <Empty>No saved routines. <a href="#generator">Generate one</a> or <a href="#builder">build your own</a>.</Empty>}
    <div className="tiles wide">{routines.map((r) => <div className="card tile" key={r.id}><b>{r.name}</b><p>{r.items.map((i) => byId[i.id]?.name).join(' · ')}</p>
      <div className="row wrap"><button className="btn small" onClick={() => startSession(r.name, r.items)}>Start</button>
        <button className="btn ghost small" onClick={() => { update({ draft: r }); go('builder'); }}>Edit</button>
        <button className="btn ghost small" onClick={() => (confirm === r.id ? update((s) => ({ routines: s.routines.filter((x) => x.id !== r.id) })) : setConfirm(r.id))}>{confirm === r.id ? 'Tap again to delete' : 'Delete'}</button></div></div>)}</div>
    <h2>Bookmarked programs</h2>
    {!marked.length ? <Empty>Bookmark a program to find it here.</Empty> : <div className="tiles wide">{marked.map((p) => <a className="card tile" key={p.id} href={`#program-${p.id}`}><b>{p.name}</b><p>{p.desc}</p></a>)}</div>}
    <h2>Favorite exercises</h2>
    {!favorites.length ? <Empty>Tap ★ on any exercise.</Empty> : <ul className="card list">{favorites.map((id) => <li key={id}><a href={`#ex-${id}`}>{byId[id]?.name}</a></li>)}</ul>}
  </>;
}

export function Programs() {
  return <><Head title="Programs & Training Splits" sub="Weekly plans with recovery days" />
    <div className="tiles wide">{PROGRAMS.map((p) => <a key={p.id} className="card tile" href={`#program-${p.id}`}><b>{p.name}</b><p>{p.desc}</p><div className="week">{p.week.map((d, i) => <i key={i} className={d ? 'on' : ''} />)}</div><span>{p.week.filter(Boolean).length} days · {cap(p.level)}</span></a>)}</div></>;
}

export function ProgramPage({ param }) {
  const { all, byId } = useData();
  const { bookmarks } = useStore();
  const p = PROGRAMS.find((x) => x.id === param);
  const [eq, setEq] = useState(p?.eq || []);
  if (!p) return <Empty>Program not found. <a href="#programs">All programs</a></Empty>;
  const g = GOALS[p.goal];
  return <><Head title={p.name} sub={`${p.desc} ${cap(p.level)} · ${g.name}`}><button className="btn ghost" onClick={() => toggle('bookmarks', p.id)}>{bookmarks.includes(p.id) ? '★ Bookmarked' : '☆ Bookmark'}</button></Head>
    <details className="card"><summary>Change equipment</summary><Chips options={EQUIPMENT} value={eq} onToggle={(v) => setEq(eq.includes(v) ? eq.filter((x) => x !== v) : [...eq, v])} /></details>
    <div className="weekrow">{p.week.map((d, i) => <a key={i} className={`card ${d ? '' : 'rest'}`} onClick={() => document.getElementById(`day${i}`)?.scrollIntoView({ behavior: 'smooth' })}><small>Day {i + 1}</small><b>{d ? d[0] : 'Recovery'}</b></a>)}</div>
    {p.week.map((_, i) => { const day = programDay(all, p, i, eq);
      if (!day) return <div className="card rest" id={`day${i}`} key={i}><b>Day {i + 1} · Recovery</b><p>Rest, walk or stretch. <a href="#warmups">Mobility routines →</a></p></div>;
      const items = day.items.filter((it) => canDo(byId[it.id], eq));
      return <div className="card" id={`day${i}`} key={i}><div className="row between wrap"><div><h2>Day {i + 1} · {day.name}</h2><p className="fine">{day.muscles.join(', ')}</p></div><button className="btn small" disabled={!items.length} onClick={() => startSession(`${p.name}: ${day.name}`, items)}>Start</button></div>
        {day.skipped.length > 0 && <div className="warn">Skipped (no option with this equipment): {day.skipped.join(', ')}</div>}
        <div className="scroll"><table><thead><tr><th>Exercise</th><th>Sets</th><th>Reps</th><th>Rest</th></tr></thead><tbody>{items.map((it) => <tr key={it.id}><td><a href={`#ex-${it.id}`}>{byId[it.id].name}</a></td><td>{it.sets}</td><td>{it.reps}</td><td>{it.rest}s</td></tr>)}</tbody></table></div></div>; })}
  </>;
}

export function Goals() {
  const { profile } = useStore();
  return <><Head title="Fitness Goals" sub="Training recommendations for each goal" />
    <div className="tiles wide">{Object.entries(GOALS).map(([k, g]) => <div key={k} className={`card tile ${profile?.goal === k ? 'on' : ''}`}><b>{g.name}</b><p>{g.desc}</p>
      <dl><dt>Sets × reps</dt><dd>{g.sets} × {g.reps}</dd><dt>Rest</dt><dd>{g.rest}s</dd><dt>Frequency</dt><dd>{g.freq}</dd></dl>
      <ul>{g.tips.map((t) => <li key={t}>{t}</li>)}</ul><p><em>Nutrition: </em>{g.food}</p>
      <button className="btn small" onClick={() => { update((s) => ({ profile: { ...s.profile, goal: k } })); go('generator'); }}>Train for this</button></div>)}</div></>;
}

const ROUTINES = [
  ['Upper-body warm-up', '5-8 minutes before pressing or pulling', ['Arm Circles', 'Shoulder Circles', 'Elbow Circles', 'Dynamic Chest Stretch', 'Wrist Circles'], '30 sec'],
  ['Lower-body warm-up', '5-8 minutes before leg day', ['Ankle Circles', 'Knee Circles', 'Front Leg Raises', 'Side Leg Raises', 'Bodyweight Squat'], '30 sec'],
  ['Upper-body cool-down', 'Gentle holds after training', ['Behind Head Chest Stretch', 'Overhead Lat', 'Shoulder Stretch', 'Triceps Stretch', 'Standing Biceps Stretch'], '30 sec'],
  ['Lower-body cool-down', 'Gentle holds after training', ['Hamstring Stretch', 'All Fours Quad Stretch', 'Kneeling Hip Flexor', 'Seated Glute', 'Calf Stretch Hands Against Wall', 'Child\'s Pose'], '30 sec'],
];
export function Warmups() {
  const { all } = useData();
  return <><Head title="Warm-up & Stretching" sub="Start easy, then do a few lighter sets of your first lift" />
    <div className="tiles wide">{ROUTINES.map(([name, sub, names, reps]) => { const list = names.map((n) => all.find((e) => e.name === n)).filter(Boolean);
      return <div className="card tile" key={name}><b>{name}</b><p>{sub}</p><ul>{list.map((e) => <li key={e.id}><a href={`#ex-${e.id}`}>{e.name}</a> · {reps}</li>)}</ul>
        <button className="btn small" onClick={() => startSession(name, list.map((e) => ({ id: e.id, sets: 1, reps, rest: 10 })))}>Start</button></div>; })}</div>
    <p className="fine">More stretches: open the <a href="#exercises">library</a> and filter Type → Stretching.</p></>;
}
