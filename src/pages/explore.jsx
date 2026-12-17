import { useMemo, useState } from 'react';
import { EQUIPMENT, EQ_LABEL, GOALS, LEVELS, MUSCLES, PROGRAMS, TYPES, alternatives, canDo, go, popular, slug, technique, toggle, update, useStore, generate, seeded, hashStr, startSession } from '../lib.js';
import { BodyMap, Chips, Demo, Empty, ExCard, Grid, Head, Stat, cap, useData } from '../ui.jsx';

export function Home() {
  const { all } = useData();
  const count = (m) => all.filter((e) => e.g.includes(m)).length;
  return <>
    <section className="hero">
      <div className="hero-img" />
      <div>
        <p className="eyebrow">Build Your Strength. Shape Your Body.</p>
        <h1>BUILD THE BODY <span>YOU WANT.</span></h1>
        <p>Your complete guide to strength, muscle growth, and fitness.</p>
        <div className="row"><a className="btn" href="#generator">Start Training</a><a className="btn ghost" href="#exercises">Explore Exercises</a></div>
      </div>
    </section>
    <div className="stats">
      <Stat value={all.length} label="exercises with photo demos" /><Stat value={MUSCLES.length} label="muscle groups" /><Stat value={PROGRAMS.length} label="training programs" /><Stat value="Free" label="no sign-up or payment" />
    </div>
    <section><h2>Popular muscle groups</h2>
      <div className="tiles">{['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Abs', 'Quadriceps', 'Glutes'].map((m) => <a key={m} className="card tile" href={`#muscle-${slug(m)}`}><b>{m}</b><span>{count(m)} exercises →</span></a>)}</div></section>
    <section><div className="row between"><h2>Featured programs</h2><a href="#programs">All programs →</a></div>
      <div className="tiles wide">{['ppl', 'upper-lower', 'full-body', 'home'].map((id) => PROGRAMS.find((p) => p.id === id)).map((p) => <a key={p.id} className="card tile" href={`#program-${p.id}`}><b>{p.name}</b><p>{p.desc}</p><span>{p.week.filter(Boolean).length} days / week · {cap(p.level)}</span></a>)}</div></section>
    <section><div className="row between"><h2>Popular exercises</h2><a href="#exercises">Full library →</a></div><div className="grid">{popular(all).filter((_, i) => [0, 13, 17, 26, 36, 51, 59, 64].includes(i)).map((e) => <ExCard key={e.id} ex={e} />)}</div></section>
    <section><h2>Choose your goal</h2><div className="tiles">{Object.entries(GOALS).map(([k, g]) => <a key={k} className="card tile" href="#goals"><b>{g.name}</b><p>{g.desc}</p></a>)}</div></section>
    <section><h2>Why IRONCORE</h2><div className="tiles wide">
      {[['Only your equipment', 'The generator never suggests a movement that needs kit you did not select.'], ['Learn the movement', 'Start and finish photos, step-by-step instructions, breathing and common mistakes.'], ['Track real progress', 'Log sets and weights, then see records, volume and streaks from your own data.'], ['Private by default', 'No account server. Everything is stored in your browser.']].map(([t, d]) => <div key={t} className="card tile"><b>{t}</b><p>{d}</p></div>)}</div></section>
  </>;
}

export function Library() {
  const { all } = useData();
  const { favorites } = useStore();
  const [f, setF] = useState({ q: '', muscle: '', eq: '', level: '', type: '', fav: false });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const list = useMemo(() => {
    const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((e) => (!f.muscle || e.g.includes(f.muscle)) && (!f.eq || e.need.includes(f.eq)) && (!f.level || e.lv === f.level) && (!f.type || e.cat === f.type) && (!f.fav || favorites.includes(e.id))
      && words.every((w) => `${e.name} ${e.m} ${e.g} ${e.eq}`.toLowerCase().replace(/-/g, '').includes(w.replace(/-/g, ''))));
  }, [all, f, favorites]);
  const sel = (k, label, opts) => <select value={f[k]} onChange={set(k)} aria-label={label}><option value="">{label}: all</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  return <>
    <Head title="Exercise Library" sub={`${list.length} of ${all.length} exercises`} />
    <div className="filters">
      <input type="search" placeholder="Search e.g. incline press, biceps curl" value={f.q} onChange={set('q')} aria-label="Search exercises" />
      {sel('muscle', 'Muscle', MUSCLES.map((m) => [m, m]))}
      {sel('eq', 'Equipment', [...EQUIPMENT.filter((x) => x[0] !== 'full'), ['extra', 'Specialty kit']])}
      {sel('level', 'Level', LEVELS.map((l) => [l, cap(l)]))}
      {sel('type', 'Type', TYPES.map((t) => [t, cap(t)]))}
      <label className="check"><input type="checkbox" checked={f.fav} onChange={set('fav')} />Favorites</label>
    </div>
    <Grid list={list} />
  </>;
}

export function Detail({ param }) {
  const { all, byId } = useData();
  const { favorites, draft } = useStore();
  const e = byId[param];
  const [playing, setPlaying] = useState(true);
  if (!e) return <Empty>That exercise doesn’t exist. <a href="#exercises">Back to the library</a></Empty>;
  const t = technique(e);
  const rx = e.cat === 'stretching' ? [['Flexibility', '2-3 × 20-60 sec']] : [['Strength', '3-5 × 3-6'], ['Muscle growth', '3-4 × 8-12'], ['Endurance', '2-3 × 15-20']];
  const add = () => { const items = draft?.items || []; update({ draft: { name: draft?.name || 'My routine', items: [...items, { id: e.id, sets: 3, reps: '8-12', rest: 90 }] } }); go('builder'); };
  return <>
    <Head title={e.name} sub={`${cap(e.lv)} · ${cap(e.cat)}${e.mech ? ` · ${cap(e.mech)}` : ''} · ${t.pattern} pattern`}>
      <div className="row"><button className="btn ghost" onClick={() => toggle('favorites', e.id)}>{favorites.includes(e.id) ? '★ Favorited' : '☆ Favorite'}</button><button className="btn" onClick={add}>Add to routine</button></div>
    </Head>
    <div className="two">
      <div>
        <div className="card flush big"><Demo ex={e} play={playing} /></div>
        <button className="btn ghost small" onClick={() => setPlaying(!playing)}>{playing ? '❚❚ Pause' : '▶ Play'} demonstration</button>
        <div className="pair">{['Starting position', 'End position'].map((l, i) => <figure key={l}><Demo ex={e} frame={i} /><figcaption>{l}</figcaption></figure>)}</div>
      </div>
      <div className="card">
        <BodyMap active={e.g.length ? e.g : [cap(e.m[0])]} />
        <dl>
          <dt>Target muscle</dt><dd>{cap(e.m.join(', '))}</dd>
          <dt>Secondary</dt><dd>{e.s.length ? cap(e.s.join(', ')) : 'None listed'}</dd>
          <dt>Equipment</dt><dd>{e.need.map((n) => EQ_LABEL[n]).join(' + ')}{e.need.includes('extra') && ` (${e.eq === 'other' || e.eq === 'body only' ? 'see instructions' : e.eq})`}</dd>
          {rx.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
    </div>
    <div className="two">
      <div className="card"><h2>Starting position</h2><ol>{t.start.map((s) => <li key={s}>{s}</li>)}</ol><h2>Execution</h2><ol start={t.start.length + 1}>{t.run.map((s) => <li key={s}>{s}</li>)}</ol></div>
      <div className="card">
        <h2>Breathing</h2><p>{t.breathing}</p>
        <h2>Common mistakes</h2><ul>{t.mistakes.map((s) => <li key={s}>{s}</li>)}</ul>
        <h2>Beginner tips</h2><ul>{t.tips.map((s) => <li key={s}>{s}</li>)}</ul>
        <p className="fine">Breathing, mistakes and tips are general cues for the {t.pattern.toLowerCase()} pattern.</p>
      </div>
    </div>
    <h2>Alternative exercises</h2><Grid list={alternatives(all, e)} empty="No close alternative in the database." />
  </>;
}

export function Muscles() {
  const { all } = useData();
  return <><Head title="Muscle Groups" sub="Tap the body or a card" />
    <div className="card"><BodyMap onPick={(m) => go(`muscle-${slug(m)}`)} /></div>
    <div className="tiles">{MUSCLES.map((m) => <a key={m} className="card tile" href={`#muscle-${slug(m)}`}><b>{m}</b><span>{all.filter((e) => e.g.includes(m)).length} exercises →</span></a>)}</div></>;
}

const ANATOMY = {
  Chest: 'The pectoralis major has clavicular (upper), sternal (middle) and lower fibres. Presses and flyes at different angles shift the emphasis.',
  Back: 'Lats pull the arms down and back; rhomboids and mid traps squeeze the shoulder blades; spinal erectors keep the trunk upright.',
  Shoulders: 'The deltoid has front, side and rear heads, trained by presses, lateral raises and reverse flyes.',
  Biceps: 'Two heads that bend the elbow and turn the palm up; the brachialis underneath also flexes the elbow.',
  Triceps: 'Three heads that straighten the elbow. Overhead work trains the long head in a stretched position.',
  Forearms: 'Wrist flexors and extensors, responsible for grip and wrist control.',
  Abs: 'The rectus abdominis flexes the trunk and resists over-arching.', Obliques: 'Internal and external obliques rotate the trunk and resist rotation.',
  Quadriceps: 'Four muscles on the front of the thigh that straighten the knee.', Hamstrings: 'Three muscles on the back of the thigh that bend the knee and extend the hip.',
  Glutes: 'Gluteus maximus extends the hip; medius and minimus stabilise and move the leg out.', Calves: 'Gastrocnemius (straight knee) and soleus (bent knee) point the foot.',
  Lats: 'The latissimus dorsi is the broad muscle that gives the back its width.', Traps: 'Upper fibres shrug; middle and lower fibres control the shoulder blades.',
  'Full Body': 'Multi-joint lifts and conditioning movements that train many muscles at once.',
};
const PARENT = { 'Upper Chest': 'Chest', 'Lower Chest': 'Chest', 'Front Delts': 'Shoulders', 'Side Delts': 'Shoulders', 'Rear Delts': 'Shoulders', 'Upper Back': 'Back' };
const SUBS = { Chest: ['Upper Chest', 'Lower Chest'], Back: ['Lats', 'Upper Back', 'Traps'], Shoulders: ['Front Delts', 'Side Delts', 'Rear Delts'] };

export function MusclePage({ param }) {
  const { all } = useData();
  const [eq, setEq] = useState('');
  const [lv, setLv] = useState('');
  const m = MUSCLES.find((x) => slug(x) === param);
  const base = useMemo(() => all.filter((e) => e.g.includes(m)), [all, m]);
  const list = useMemo(() => base.filter((e) => (!eq || e.eq === eq || (eq === 'smith' && e.need.includes('smith'))) && (!lv || e.lv === lv)).sort((a, b) => LEVELS.indexOf(a.lv) - LEVELS.indexOf(b.lv)), [base, eq, lv]);
  if (!m) return <Empty>Unknown muscle group. <a href="#muscles">See all</a></Empty>;
  const routines = [['Beginner gym', ['full'], 'beginner', 4], ['Advanced gym', ['full'], 'advanced', 6], ['Home: bodyweight + dumbbells', ['dumbbell'], 'intermediate', 4]]
    .map(([name, equipment, level, count]) => ({ name: `${m} · ${name}`, items: generate(all, { muscles: [m], eq: equipment, level, count, rng: seeded(hashStr(m + name)) }).items }));
  return <>
    <Head title={`${m} exercises`} sub={ANATOMY[m] || ANATOMY[PARENT[m]]} />
    <div className="two">
      <div className="card"><BodyMap active={[m]} />{SUBS[m] && <div className="chips center">{SUBS[m].map((s) => <a className="chip" key={s} href={`#muscle-${slug(s)}`}>{s}</a>)}</div>}{PARENT[m] && <p className="center"><a href={`#muscle-${slug(PARENT[m])}`}>← All {PARENT[m]}</a></p>}</div>
      <div><h2>Recommended routines</h2>{routines.map((r) => <div className="card routine" key={r.name}><div className="row between"><b>{r.name}</b><button className="btn small" disabled={!r.items.length} onClick={() => startSession(r.name, r.items)}>Start</button></div>
        {r.items.length ? <ul>{r.items.map((i) => { const e = all.find((x) => x.id === i.id); return <li key={i.id}><a href={`#ex-${i.id}`}>{e.name}</a> <span>{i.sets} × {i.reps}</span></li>; })}</ul> : <p className="fine">No exercise fits this setup.</p>}</div>)}</div>
    </div>
    <h2>All {m.toLowerCase()} exercises</h2>
    <Chips options={[['', 'All equipment'], ['dumbbell', 'Dumbbell'], ['barbell', 'Barbell'], ['machine', 'Machine'], ['smith', 'Smith'], ['cable', 'Cable'], ['body only', 'Bodyweight'], ['kettlebells', 'Kettlebell'], ['bands', 'Bands']]} value={[eq]} onToggle={setEq} />
    <Chips options={[['', 'All levels'], ...LEVELS.map((l) => [l, cap(l)])]} value={[lv]} onToggle={setLv} />
    <Grid list={list} />
  </>;
}
