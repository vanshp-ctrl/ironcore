import { useState } from 'react';
import { EQUIPMENT, GOALS, LEVELS, dayKey, e1rm, records, setCount, startSession, storageOk, streakWeeks, update, useStore, volume, weekStart } from '../lib.js';
import { Bars, Chips, Empty, Head, LineChart, Stat, cap, useData } from '../ui.jsx';

const short = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

function Calendar() {
  const { history, planned, routines } = useStore();
  const [month, setMonth] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [day, setDay] = useState(dayKey(Date.now()));
  const done = {};
  history.forEach((w) => (done[dayKey(w.start)] ||= []).push(w));
  const offset = (month.getDay() + 6) % 7;
  const n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const shift = (d) => setMonth(new Date(month.getFullYear(), month.getMonth() + d, 1));
  const plan = routines.find((r) => r.id === planned[day]);
  return <div className="card"><div className="row between"><button className="icon" onClick={() => shift(-1)} aria-label="Previous month">‹</button><h2>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><button className="icon" onClick={() => shift(1)} aria-label="Next month">›</button></div>
    <div className="cal">{['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <small key={d}>{d}</small>)}{Array.from({ length: offset }, (_, i) => <span key={`b${i}`} />)}
      {Array.from({ length: n }, (_, i) => { const k = dayKey(new Date(month.getFullYear(), month.getMonth(), i + 1)); return <button key={k} className={`${done[k] ? 'done' : ''} ${planned[k] ? 'planned' : ''} ${k === day ? 'sel' : ''}`} onClick={() => setDay(k)}>{i + 1}</button>; })}</div>
    <p><b>{short(`${day}T12:00`)}</b>: {done[day]?.map((w) => w.name).join(', ') || 'no completed workout'}</p>
    {routines.length ? <div className="row wrap"><select value={planned[day] || ''} aria-label="Plan a routine" onChange={(e) => update((s) => { const p = { ...s.planned }; if (e.target.value) p[day] = e.target.value; else delete p[day]; return { planned: p }; })}><option value="">Plan a routine…</option>{routines.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>{plan && <button className="btn small" onClick={() => startSession(plan.name, plan.items)}>Start</button>}</div> : <p className="fine">Save a routine to schedule it here.</p>}
  </div>;
}

export function Dashboard() {
  const { byId } = useData();
  const { history, weights, profile } = useStore();
  const pr = records(history);
  const ids = Object.keys(pr);
  const [sel, setSel] = useState('');
  const [kg, setKg] = useState('');
  const [all, setAll] = useState(false);
  const id = sel || ids[0];
  const thisWeek = history.filter((w) => w.start >= weekStart(Date.now()).getTime());
  const weeks = Array.from({ length: 8 }, (_, i) => { const a = weekStart(Date.now()); a.setDate(a.getDate() - 7 * (7 - i)); const b = new Date(a); b.setDate(b.getDate() + 7);
    const w = history.filter((x) => x.start >= a && x.start < b); return { label: short(a), sets: w.reduce((t, x) => t + setCount(x), 0), vol: w.reduce((t, x) => t + volume(x), 0) }; });
  const weighted = id && pr[id].kg > 0;
  const trend = [...history].reverse().flatMap((w) => { const it = w.items.filter((i) => i.id === id).flatMap((i) => i.sets); return it.length ? [{ label: short(w.start), y: Math.max(...it.map((s) => (weighted ? e1rm(s.kg, s.reps) : s.reps))) }] : []; });
  const logWeight = (e) => { e.preventDefault(); const v = +kg; if (!(v >= 25 && v <= 350)) return; const d = dayKey(Date.now()); update((s) => ({ weights: [...s.weights.filter((x) => x.d !== d), { d, kg: v }].sort((a, b) => a.d.localeCompare(b.d)) })); setKg(''); };
  return <><Head title={profile?.name ? `${profile.name}’s dashboard` : 'Dashboard'} sub="Everything here comes from workouts you log">{!profile?.name && <a className="btn" href="#profile">Create profile</a>}</Head>
    {!storageOk && <div className="warn">This browser is blocking storage, so data will be lost when you close the page.</div>}
    <div className="stats"><Stat value={thisWeek.length} label="workouts this week" /><Stat value={thisWeek.reduce((t, w) => t + setCount(w), 0)} label="sets this week" /><Stat value={streakWeeks(history)} label="week streak" /><Stat value={history.length} label="total workouts" /></div>
    <div className="two"><div className="card"><h2>Weekly sets</h2><Bars unit="sets" data={weeks.map((w) => ({ label: w.label, y: w.sets }))} /></div><div className="card"><h2>Weekly volume (kg)</h2><Bars unit="kg" data={weeks.map((w) => ({ label: w.label, y: w.vol }))} /></div></div>
    <div className="two"><div className="card"><h2>Strength progression</h2>{ids.length ? <><select value={id} onChange={(e) => setSel(e.target.value)} aria-label="Exercise">{ids.map((i) => <option key={i} value={i}>{byId[i]?.name}</option>)}</select><LineChart points={trend} unit={weighted ? 'kg est. 1RM' : 'reps'} /></> : <Empty>Finish a workout to see progress.</Empty>}</div>
      <div className="card"><h2>Body weight</h2><form className="row" onSubmit={logWeight}><input type="number" step="0.1" min="25" max="350" required placeholder="Today (kg)" value={kg} onChange={(e) => setKg(e.target.value)} aria-label="Body weight in kg" /><button className="btn">Log</button></form><LineChart unit="kg" points={weights.map((w) => ({ label: short(`${w.d}T12:00`), y: w.kg }))} /></div></div>
    <div className="two"><Calendar />
      <div className="card"><h2>Personal records</h2>{ids.length ? <div className="scroll"><table><thead><tr><th>Exercise</th><th>Max kg</th><th>Max reps</th><th>Est. 1RM</th></tr></thead><tbody>{ids.map((i) => <tr key={i}><td><a href={`#ex-${i}`}>{byId[i]?.name}</a></td><td>{pr[i].kg || '–'}</td><td>{pr[i].reps}</td><td>{pr[i].orm ? pr[i].orm.toFixed(1) : '–'}</td></tr>)}</tbody></table></div> : <Empty>No records yet.</Empty>}</div></div>
    <div className="card"><h2>Workout history</h2>{history.length ? <>{(all ? history : history.slice(0, 5)).map((w) => <details key={w.id}><summary><b>{w.name}</b> · {short(w.start)} · {setCount(w)} sets · {Math.round(volume(w)).toLocaleString()} kg</summary><ul>{w.items.map((i, n) => <li key={n}>{byId[i.id]?.name}: {i.sets.map((s) => `${s.kg}×${s.reps}`).join(', ')}</li>)}</ul><button className="link" onClick={() => update((s) => ({ history: s.history.filter((x) => x.id !== w.id) }))}>Delete this entry</button></details>)}{history.length > 5 && <button className="link" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${history.length}`}</button>}</> : <Empty>No workouts yet. <a href="#generator">Start your first.</a></Empty>}</div>
  </>;
}

export function Profile() {
  const { profile } = useStore();
  const [p, setP] = useState({ name: '', age: '', height: '', weight: '', sex: 'male', goal: 'hypertrophy', level: 'beginner', place: 'gym', equipment: ['full'], ...profile });
  const [saved, setSaved] = useState(false);
  const change = (patch) => { setSaved(false); setP({ ...p, ...patch }); };
  const num = (k, label, min, max) => <label>{label}<input type="number" min={min} max={max} step="any" value={p[k]} onChange={(e) => change({ [k]: e.target.value })} /></label>;
  const sel = (k, label, opts) => <label>{label}<select value={p[k]} onChange={(e) => change({ [k]: e.target.value, ...(k === 'place' ? { equipment: e.target.value === 'gym' ? ['full'] : ['bodyweight'] } : {}) })}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
  return <><Head title="Your Profile" sub="Stored only in this browser — there is no password or server account" />
    <form className="card" onSubmit={(e) => { e.preventDefault(); update({ profile: p }); setSaved(true); }}>
      <div className="form"><label>Name<input required maxLength={40} value={p.name} onChange={(e) => change({ name: e.target.value })} /></label>
        {num('age', 'Age', 13, 100)}{num('height', 'Height (cm)', 100, 250)}{num('weight', 'Weight (kg)', 25, 350)}
        {sel('sex', 'Sex (for calorie formula)', [['male', 'Male'], ['female', 'Female']])}
        {sel('goal', 'Goal', Object.entries(GOALS).map(([k, g]) => [k, g.name]))}
        {sel('level', 'Experience', LEVELS.map((l) => [l, cap(l)]))}
        {sel('place', 'Training at', [['gym', 'Gym'], ['home', 'Home']])}</div>
      <h3>Available equipment</h3><Chips options={EQUIPMENT} value={p.equipment} onToggle={(v) => change({ equipment: p.equipment.includes(v) ? p.equipment.filter((x) => x !== v) : [...p.equipment, v] })} />
      <button className="btn">Save profile</button> <span role="status" className="note">{saved ? 'Saved.' : ''}</span>
    </form></>;
}

const PLANS = {
  Vegetarian: [['Breakfast', 'Oats 60 g cooked in 250 ml milk, banana, 15 g peanuts', 520, 20], ['Lunch', '2 rotis, 1 cup cooked rice, 1.5 cups dal, vegetable sabzi, 150 g curd', 700, 28], ['Snack', '150 g Greek yogurt or hung curd, fruit, 20 g almonds', 300, 18], ['Dinner', '120 g paneer or tofu curry, 2 rotis, salad', 600, 30]],
  'Non-vegetarian': [['Breakfast', '3 whole eggs, 2 slices whole-wheat bread, 1 fruit', 450, 24], ['Lunch', '150 g cooked chicken breast, 1.5 cups rice, vegetables', 650, 52], ['Snack', '250 ml milk, banana, 20 g peanuts', 330, 14], ['Dinner', '150 g fish or lean chicken, 2 rotis, dal, salad', 570, 45]],
};
const FOODS = [['Paneer (100 g)', '≈18-20 g protein'], ['Cooked dal (1 cup)', '≈12 g protein'], ['Cooked chickpeas / rajma (1 cup)', '≈14 g protein'], ['Soya chunks, dry (30 g)', '≈15 g protein'], ['Egg (1 large)', '≈6 g protein'], ['Chicken breast, cooked (100 g)', '≈30 g protein'], ['Fish, cooked (100 g)', '≈22 g protein'], ['Milk (250 ml)', '≈8 g protein'], ['Rice, oats, roti, potato, fruit', 'carbohydrate for training'], ['Nuts, seeds, ghee, olive oil', 'calorie-dense fats']];

export function Nutrition() {
  const { profile } = useStore();
  const [v, setV] = useState({ age: profile?.age || '', height: profile?.height || '', weight: profile?.weight || '', sex: profile?.sex || 'male', act: '1.55', goal: ['fatloss', 'gain', 'hypertrophy', 'recomp'].includes(profile?.goal) ? profile.goal : 'general' });
  const [diet, setDiet] = useState('Vegetarian');
  const age = +v.age, h = +v.height, w = +v.weight;
  const valid = h >= 100 && h <= 250 && w >= 25 && w <= 350 && age >= 13 && age <= 100;
  const adult = age >= 18;
  const bmi = valid ? w / (h / 100) ** 2 : 0;
  const bmr = 10 * w + 6.25 * h - 5 * age + (v.sex === 'male' ? 5 : -161);
  const tdee = bmr * +v.act;
  const delta = { fatloss: -400, gain: 400, hypertrophy: 250, recomp: -100, general: 0 }[v.goal];
  const kcal = Math.round(Math.max(tdee + delta, v.sex === 'male' ? 1500 : 1200) / 10) * 10;
  const protein = Math.round(Math.min(w, 25 * (h / 100) ** 2) * (v.goal === 'general' ? 1.6 : 2));
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const field = (k, label) => <label>{label}<input type="number" step="any" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>;
  const sel = (k, label, o) => <label>{label}<select value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })}>{o.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></label>;
  const plan = PLANS[diet];
  const total = plan.reduce((t, m) => [t[0] + m[2], t[1] + m[3]], [0, 0]);
  return <><Head title="Nutrition" sub="Calorie, protein, carb, fat, BMI and TDEE calculators" />
    <div className="warn">All numbers are estimates and should be personalised. Talk to a doctor or registered dietitian if you have a health condition, are pregnant, are under 18, or have a history of disordered eating.</div>
    <div className="card"><div className="form">{field('age', 'Age')}{field('height', 'Height (cm)')}{field('weight', 'Weight (kg)')}{sel('sex', 'Sex', [['male', 'Male'], ['female', 'Female']])}
      {sel('act', 'Activity', [['1.2', 'Mostly sitting'], ['1.375', 'Light: 1-3 days'], ['1.55', 'Moderate: 3-5 days'], ['1.725', 'Very active: 6-7 days']])}
      {sel('goal', 'Goal', [['general', 'Maintain'], ['fatloss', 'Fat loss'], ['recomp', 'Recomposition'], ['hypertrophy', 'Muscle gain'], ['gain', 'Weight gain']])}</div></div>
    {!valid ? <Empty>Enter age (13+), height and weight to see your estimates.</Empty> : !adult ? <Empty>These calculators use adult formulas. If you are under 18, please ask a doctor or dietitian about your needs.</Empty> :
      <div className="stats"><Stat value={bmi.toFixed(1)} label={`BMI · ${bmi < 18.5 ? 'below' : bmi < 23 ? 'within' : bmi < 25 ? 'upper range of' : 'above'} healthy range`} /><Stat value={Math.round(tdee)} label="TDEE kcal (maintenance)" /><Stat value={bmi < 18.5 && delta < 0 ? Math.round(tdee) : kcal} label="daily calories" /><Stat value={`${protein} g`} label="protein" /><Stat value={`${carbs} g`} label="carbohydrate" /><Stat value={`${fat} g`} label="fat" /></div>}
    {valid && adult && bmi < 18.5 && delta < 0 && <div className="warn">Your BMI is below the healthy range, so a calorie deficit is not recommended.</div>}
    <p className="fine">BMR uses Mifflin-St Jeor. BMI does not distinguish muscle from fat. Ranges here: WHO healthy 18.5-24.9; Indian and other Asian guidance treats 23+ as overweight.</p>
    <div className="card"><h2>Sample meal plan</h2><Chips options={Object.keys(PLANS).map((k) => [k, k])} value={[diet]} onToggle={setDiet} />
      <div className="scroll"><table><thead><tr><th>Meal</th><th>Foods</th><th>kcal</th><th>Protein</th></tr></thead><tbody>{plan.map((m) => <tr key={m[0]}><td>{m[0]}</td><td>{m[1]}</td><td>≈{m[2]}</td><td>≈{m[3]} g</td></tr>)}<tr><th>Total</th><th /><th>≈{total[0]}</th><th>≈{total[1]} g</th></tr></tbody></table></div>
      {valid && adult && <p>Your estimate is {kcal} kcal: scale portions by about <b>{(kcal / total[0]).toFixed(2)}×</b> and add a protein food if you fall short of {protein} g.</p>}</div>
    <div className="two"><div className="card"><h2>Muscle-building foods</h2><ul>{FOODS.map(([f, d]) => <li key={f}><b>{f}</b> · {d}</li>)}</ul></div>
      <div className="card"><h2>Healthy weight gain</h2><ul><li>Add 300-500 kcal a day and check the trend over 2-3 weeks.</li><li>Eat 4-5 times a day; milk, nuts, rice and banana help.</li><li>Lift consistently so more of the gain is muscle.</li></ul><h2>Fat loss</h2><ul><li>Use a moderate deficit; avoid crash diets.</li><li>Fill half the plate with vegetables and keep protein high.</li><li>Walk daily and keep strength training.</li></ul></div></div>
  </>;
}
