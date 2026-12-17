import { useSyncExternalStore } from 'react';

/* ---------- persistent store (localStorage, falls back to memory) ---------- */
const KEY = 'ironcore-v1';
const initial = { profile: null, theme: 'dark', favorites: [], bookmarks: [], routines: [], history: [], session: null, weights: [], planned: {}, draft: null };
let state = initial;
try { state = { ...initial, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* storage unavailable */ }
const subs = new Set();
export let storageOk = true;
export function update(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; } catch { storageOk = false; }
  subs.forEach((f) => f());
}
export const useStore = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);
export const toggle = (key, id) => update((s) => ({ [key]: s[key].includes(id) ? s[key].filter((x) => x !== id) : [...s[key], id] }));
export const uid = () => Math.random().toString(36).slice(2, 9);
export const go = (to) => { location.hash = to; };

/* ---------- taxonomy ---------- */
export const MUSCLES = ['Chest', 'Upper Chest', 'Lower Chest', 'Back', 'Lats', 'Upper Back', 'Traps', 'Shoulders', 'Front Delts', 'Side Delts', 'Rear Delts', 'Biceps', 'Triceps', 'Forearms', 'Abs', 'Obliques', 'Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Full Body'];
export const slug = (m) => m.toLowerCase().replace(/ /g, '-');
export const EQUIPMENT = [['bodyweight', 'Bodyweight'], ['dumbbell', 'Dumbbells'], ['barbell', 'Barbell + rack'], ['smith', 'Smith Machine'], ['cable', 'Cable Machine'], ['bands', 'Resistance Bands'], ['kettlebell', 'Kettlebells'], ['bench', 'Bench'], ['pullupbar', 'Pull-up Bar'], ['machine', 'Machines'], ['full', 'Full Gym Equipment']];
export const EQ_LABEL = { ...Object.fromEntries(EQUIPMENT), extra: 'Specialty kit' };
export const LEVELS = ['beginner', 'intermediate', 'advanced'];
export const TYPES = ['strength', 'stretching', 'plyometrics', 'cardio', 'powerlifting', 'olympic weightlifting', 'strongman'];

/** An exercise is usable only if the user owns every item it needs. */
export const canDo = (ex, eq) => eq.includes('full') || ex.need.every((t) => t === 'bodyweight' || eq.includes(t));

/* ---------- goals ---------- */
export const GOALS = {
  hypertrophy: { name: 'Muscle Building', sets: 3, reps: '8-12', rest: 90, freq: '3-6 days', desc: 'Grow muscle with moderate loads taken close to failure.', tips: ['Aim for about 10-20 hard sets per muscle per week', 'Stop most sets 1-3 reps short of failure', 'Add a rep or a little weight whenever you can'], food: 'Small calorie surplus (about 200-300 kcal) and 1.6-2.2 g protein per kg.' },
  strength: { name: 'Strength Building', sets: 5, reps: '3-6', rest: 180, freq: '3-5 days', desc: 'Lift heavier on the big compound movements.', tips: ['Put squat, bench, deadlift and press first', 'Rest 2-5 minutes between heavy sets', 'Progress load slowly and deload when bar speed stalls'], food: 'Eat at maintenance or slightly above; keep protein high.' },
  gain: { name: 'Weight Gain', sets: 3, reps: '8-10', rest: 120, freq: '3-4 days', desc: 'Add body weight, mostly as muscle.', tips: ['Favour compound lifts', 'Weigh yourself a few times a week and use the average', 'Target roughly 0.25-0.5% of body weight gained per week'], food: 'Surplus of 300-500 kcal; add calorie-dense foods such as nuts, milk, rice and banana.' },
  fatloss: { name: 'Fat Loss', sets: 3, reps: '8-15', rest: 60, freq: '3-5 days plus daily steps', desc: 'Lose fat while keeping muscle.', tips: ['Keep lifting heavy enough to hold strength', 'Add walking or cardio you can recover from', 'Sleep 7-9 hours'], food: 'Moderate deficit (about 300-500 kcal) with 1.8-2.2 g protein per kg.' },
  recomp: { name: 'Body Recomposition', sets: 4, reps: '6-12', rest: 90, freq: '3-5 days', desc: 'Build muscle and lose fat slowly at a similar body weight.', tips: ['Works best for beginners and people returning to training', 'Track strength and waist size, not only weight', 'Be patient: give it months'], food: 'Around maintenance with about 2 g protein per kg.' },
  general: { name: 'General Fitness', sets: 3, reps: '10-12', rest: 75, freq: '2-4 days plus 150 min activity', desc: 'Move well, stay strong and healthy.', tips: ['Cover push, pull, squat, hinge and core each week', 'Mix lifting with walking, cycling or sport', 'Consistency beats perfection'], food: 'Balanced meals with vegetables, protein and whole grains.' },
  endurance: { name: 'Endurance', sets: 3, reps: '15-20', rest: 45, freq: '3-5 days', desc: 'Repeat effort for longer.', tips: ['Use lighter loads and short rests', 'Add 2-3 aerobic sessions, mostly easy pace', 'Raise weekly volume gradually'], food: 'Keep carbohydrates sufficient to fuel sessions; stay hydrated.' },
};

/* ---------- workout generation ---------- */
// Widely used movements are preferred, so results look like a coach wrote them.
const STAPLES = ['Barbell Bench Press - Medium Grip', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Barbell Incline Bench Press - Medium Grip', 'Push-Up', 'Decline Push-Up', 'Incline Push-Up', 'Pec Deck Fly (Butterfly)', 'Cable Crossover', 'Dumbbell Flyes', 'Incline Dumbbell Flyes', 'Low Cable Crossover', 'Dips - Chest Version',
  'Pull-Up', 'Chin-Up', 'Wide-Grip Lat Pulldown', 'Bent Over Barbell Row', 'Seated Cable Rows', 'One-Arm Dumbbell Row', 'Inverted Row', 'Barbell Deadlift', 'Straight-Arm Pulldown', 'Bent Over Two-Dumbbell Row', 'Face Pull', 'Barbell Shrug', 'Dumbbell Shrug',
  'Barbell Shoulder Press', 'Dumbbell Shoulder Press', 'Side Lateral Raise', 'Cable Seated Lateral Raise', 'Front Dumbbell Raise', 'Reverse Machine Flyes', 'Arnold Dumbbell Press', 'Lateral Raise - With Bands', 'Band Pull Apart',
  'Barbell Curl', 'Dumbbell Bicep Curl', 'Hammer Curls', 'Incline Dumbbell Curl', 'Preacher Curl', 'Standing Biceps Cable Curl', 'Triceps Pushdown', 'Triceps Pushdown - Rope Attachment', 'EZ-Bar Skullcrusher', 'Close-Grip Barbell Bench Press', 'Bench Dips', 'Cable Rope Overhead Triceps Extension', 'Push-Ups - Close Triceps Position',
  'Barbell Squat', 'Leg Press', 'Goblet Squat', 'Dumbbell Squat', 'Bodyweight Squat', 'Leg Extensions', 'Dumbbell Lunges', 'Bodyweight Walking Lunge', 'Romanian Deadlift', 'Lying Leg Curls', 'Seated Leg Curl', 'Stiff-Legged Dumbbell Deadlift', 'Barbell Hip Thrust', 'Single Leg Glute Bridge', 'Butt Lift (Bridge)', 'Glute Kickback', 'Pull Through',
  'Standing Calf Raises', 'Seated Calf Raise', 'Standing Dumbbell Calf Raise', 'Plank', 'Crunches', 'Hanging Leg Raise', 'Cable Crunch', 'Russian Twist', 'Side Bridge', 'Dead Bug', 'Reverse Crunch', 'Air Bike', 'Palms-Up Barbell Wrist Curl Over A Bench', 'Seated Dumbbell Palms-Up Wrist Curl', 'Mountain Climbers', 'Kettlebell Thruster', 'Clean and Press'];
const stapleRank = (e) => { const i = STAPLES.indexOf(e.name); return i < 0 ? 0 : 1; };
const GOOD_TYPES = ['strength', 'powerlifting', 'plyometrics'];

export function pool(all, muscle, eq, level = 'intermediate') {
  const max = LEVELS.indexOf(level);
  return all.filter((e) => e.g.includes(muscle) && canDo(e, eq) && LEVELS.indexOf(e.lv) <= max && (muscle === 'Full Body' ? e.cat !== 'stretching' : GOOD_TYPES.includes(e.cat)));
}
const family = (e) => e.name.toLowerCase().replace(/(incline|decline|seated|standing|one-arm|single-arm|barbell|dumbbell|cable)\s*/g, '').split(' ').slice(0, 2).join(' ');
function pickBest(list, chosen, rng) {
  const fresh = list.filter((e) => !chosen.some((c) => c.id === e.id));
  const distinct = fresh.filter((e) => !chosen.some((c) => family(c) === family(e)));
  const score = (e) => stapleRank(e) * 1.2 + (e.mech === 'compound' ? 0.25 : 0) + (e.cat === 'strength' ? 0.3 : 0) + rng();
  return (distinct.length ? distinct : fresh).map((e) => [score(e), e]).sort((a, b) => b[0] - a[0])[0]?.[1];
}
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hashStr = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

export function prescribe(e, goal = 'hypertrophy') {
  const g = GOALS[goal];
  if (e.cat === 'stretching') return { id: e.id, sets: 2, reps: '30 sec', rest: 15 };
  if (e.name === 'Plank' || e.name === 'Side Bridge') return { id: e.id, sets: 3, reps: '30-45 sec', rest: 60 };
  if (e.mech === 'isolation') return { id: e.id, sets: Math.min(g.sets, 3), reps: goal === 'strength' ? '8-10' : g.reps === '8-12' ? '10-15' : g.reps, rest: Math.min(g.rest, 75) };
  return { id: e.id, sets: g.sets, reps: g.reps, rest: g.rest };
}

/** Round-robin across muscles. Returns plan items plus muscles that have no option with this equipment. */
export function generate(all, { muscles, eq, level = 'intermediate', goal = 'hypertrophy', count = 6, rng = Math.random }) {
  const chosen = [], missing = [];
  const total = Math.max(count, muscles.length);
  let progressed = true;
  while (chosen.length < total && progressed) {
    progressed = false;
    for (const m of muscles) {
      if (chosen.length >= total) break;
      const ex = pickBest(pool(all, m, eq, level), chosen, rng);
      if (ex) { chosen.push(ex); progressed = true; }
    }
  }
  muscles.forEach((m) => { if (!pool(all, m, eq, level).length) missing.push(m); });
  chosen.sort((a, b) => (a.mech === 'compound' ? 0 : 1) - (b.mech === 'compound' ? 0 : 1) || (/Abs|Obliques/.test(a.g) ? 1 : 0) - (/Abs|Obliques/.test(b.g) ? 1 : 0));
  return { items: chosen.map((e) => prescribe(e, goal)), missing };
}

/* ---------- programs ---------- */
const D = {
  push: ['Push', ['Chest', 'Front Delts', 'Upper Chest', 'Side Delts', 'Triceps', 'Triceps']],
  pull: ['Pull', ['Lats', 'Upper Back', 'Lats', 'Rear Delts', 'Biceps', 'Biceps']],
  legs: ['Legs', ['Quadriceps', 'Hamstrings', 'Quadriceps', 'Glutes', 'Calves', 'Abs']],
  upper: ['Upper', ['Chest', 'Lats', 'Shoulders', 'Upper Back', 'Biceps', 'Triceps']],
  lower: ['Lower', ['Quadriceps', 'Hamstrings', 'Glutes', 'Quadriceps', 'Calves', 'Abs']],
  fullA: ['Full Body A', ['Quadriceps', 'Chest', 'Back', 'Shoulders', 'Hamstrings', 'Abs']],
  fullB: ['Full Body B', ['Hamstrings', 'Back', 'Chest', 'Quadriceps', 'Biceps', 'Obliques']],
  fullC: ['Full Body C', ['Glutes', 'Shoulders', 'Lats', 'Chest', 'Triceps', 'Abs']],
  chest: ['Chest', ['Chest', 'Upper Chest', 'Chest', 'Lower Chest', 'Chest']],
  back: ['Back', ['Lats', 'Upper Back', 'Lats', 'Back', 'Traps']],
  shoulders: ['Shoulders', ['Front Delts', 'Side Delts', 'Rear Delts', 'Side Delts', 'Traps']],
  arms: ['Arms', ['Biceps', 'Triceps', 'Biceps', 'Triceps', 'Forearms']],
  chestback: ['Chest + Back', ['Chest', 'Lats', 'Upper Chest', 'Upper Back', 'Chest', 'Lats']],
  delarms: ['Shoulders + Arms', ['Shoulders', 'Side Delts', 'Rear Delts', 'Biceps', 'Triceps', 'Forearms']],
};
const R = null; // recovery day
const GYM = ['full'], HOME = ['bodyweight', 'dumbbell', 'bands'];
export const PROGRAMS = [
  ['ppl', 'Push Pull Legs (PPL)', 'intermediate', 'hypertrophy', [D.push, D.pull, D.legs, R, D.push, D.pull, D.legs], 'Group muscles by movement. Run it as two rounds with a rest day between.'],
  ['bro', 'Bro Split', 'intermediate', 'hypertrophy', [D.chest, D.back, D.shoulders, R, D.legs, D.arms, R], 'One main muscle per day with high per-session volume.'],
  ['upper-lower', 'Upper / Lower Split', 'intermediate', 'hypertrophy', [D.upper, D.lower, R, D.upper, D.lower, R, R], 'Each muscle twice a week in four days.'],
  ['full-body', 'Full Body Workout', 'beginner', 'general', [D.fullA, R, D.fullB, R, D.fullC, R, R], 'Train everything three times a week.'],
  ['arnold', 'Arnold Split', 'advanced', 'hypertrophy', [D.chestback, D.delarms, D.legs, D.chestback, D.delarms, D.legs, R], 'Six high-volume days popularised by Arnold Schwarzenegger.'],
  ['three-day', '3-Day Gym Split', 'beginner', 'hypertrophy', [D.push, R, D.pull, R, D.legs, R, R], 'Push, pull, legs once a week.'],
  ['four-day', '4-Day Gym Split', 'intermediate', 'hypertrophy', [D.chestback, D.legs, R, D.delarms, D.lower, R, R], 'Two upper-body and two lower-body days.'],
  ['five-day', '5-Day Gym Split', 'intermediate', 'hypertrophy', [D.upper, D.lower, R, D.push, D.pull, D.legs, R], 'Upper/lower followed by push/pull/legs.'],
  ['six-day', '6-Day Gym Split', 'advanced', 'hypertrophy', [D.push, D.pull, D.legs, D.upper, D.lower, D.arms, R], 'High frequency for experienced lifters with good recovery.'],
  ['home', 'Home Workout', 'beginner', 'general', [D.fullA, R, D.fullB, R, D.fullC, R, R], 'Uses bodyweight, dumbbells and resistance bands only.', HOME],
  ['beginner', 'Beginner Workout', 'beginner', 'general', [D.fullA, R, D.fullB, R, D.fullA, R, R], 'Learn the basic movements. Alternate A and B for 8-12 weeks.'],
  ['intermediate', 'Intermediate Workout', 'intermediate', 'recomp', [D.upper, D.lower, R, D.fullC, R, D.upper, R], 'More volume once linear progress slows.'],
  ['advanced', 'Advanced Bodybuilding Program', 'advanced', 'hypertrophy', [D.chestback, D.legs, D.delarms, R, D.push, D.pull, D.legs], 'High volume. Deload every 4-8 weeks.'],
].map(([id, name, level, goal, week, desc, eq = GYM]) => ({ id, name, level, goal, week, desc, eq }));

/** Deterministic: the same program and equipment always give the same exercises. */
export function programDay(all, program, dayIndex, eq) {
  const day = program.week[dayIndex];
  if (!day) return null;
  const rng = seeded(hashStr(program.id + day[0]));
  const chosen = [], skipped = [];
  for (const m of day[1]) {
    const ex = pickBest(pool(all, m, eq, program.level), chosen, () => rng() * 0.4);
    if (ex) chosen.push(ex); else skipped.push(m);
  }
  return { name: day[0], muscles: [...new Set(day[1])], items: chosen.map((e) => prescribe(e, program.goal)), skipped: [...new Set(skipped)] };
}

/* ---------- technique guidance by movement pattern ---------- */
const P = [
  [/stretch|smr|foam/i, 'Static hold', 'Breathe slowly; let each exhale relax the muscle.', ['Bouncing into the stretch', 'Pushing into sharp pain', 'Holding your breath'], ['Ease in to mild tension only', 'Hold 20-60 seconds per side']],
  [/squat|leg press|lunge|step.?up/i, 'Squat / lunge', 'Inhale and brace before lowering; exhale as you pass the hardest point going up.', ['Knees caving inward', 'Heels lifting off the floor', 'Losing back position at the bottom'], ['Push your knees in line with your toes', 'Go only as deep as you can with control']],
  [/deadlift|good morning|hip thrust|bridge|pull through|swing|hyperextension/i, 'Hip hinge', 'Brace on an inhale before the rep; exhale as you drive the hips forward.', ['Rounding the lower back', 'Turning the hinge into a squat', 'Over-arching at the top'], ['Push your hips back first', 'Keep the weight close to your body']],
  [/pull.?up|chin|pulldown/i, 'Vertical pull', 'Exhale as you pull; inhale as you return.', ['Swinging or kipping', 'Cutting the range short', 'Shrugging the shoulders toward the ears'], ['Lead with your elbows', 'Set your shoulder blades down before pulling']],
  [/row|face pull|pull apart|rear|reverse fl/i, 'Horizontal pull', 'Exhale as you pull; inhale as you extend.', ['Jerking with the torso', 'Rounding the back', 'Pulling with the arms only'], ['Draw the shoulder blades together', 'Pause briefly at the top']],
  [/shrug/i, 'Shrug', 'Exhale on the way up; inhale down.', ['Rolling the shoulders', 'Using leg drive', 'Rushing the reps'], ['Lift straight up', 'Hold the top for a second']],
  [/raise|fly|flye|crossover|butterfly/i, 'Raise / fly', 'Exhale through the effort; inhale while lowering.', ['Using weight that forces swinging', 'Locking or heavily bending the elbows', 'Lowering with no control'], ['Keep a soft, fixed elbow bend', 'Lighter and strict beats heavy and loose']],
  [/curl/i, 'Curl', 'Exhale as you curl; inhale as you lower.', ['Swinging the hips', 'Elbows drifting forward', 'Dropping the weight'], ['Pin your elbows in place', 'Lower for 2-3 seconds']],
  [/extension|pushdown|skull|kickback/i, 'Extension', 'Exhale as you extend; inhale as you return.', ['Elbows flaring or moving', 'Using momentum', 'Partial range of motion'], ['Move only at the working joint', 'Finish each rep fully without slamming']],
  [/press|push|dip|jerk/i, 'Press', 'Inhale on the way down; exhale as you press. Brace on heavy sets.', ['Elbows flared straight out to the sides', 'Bouncing at the bottom', 'Wrists bent back under the load'], ['Keep wrists stacked over elbows', 'Keep shoulder blades set; use a spotter or safeties when heavy']],
  [/calf/i, 'Calf raise', 'Exhale up; inhale down.', ['Bouncing', 'Short range of motion', 'Rolling onto the outer toes'], ['Pause in the stretch and at the top']],
  [/crunch|sit.?up|plank|twist|bridge|leg raise|bug|chop/i, 'Core', 'Exhale hard as you contract; keep breathing during holds.', ['Pulling on the neck', 'Lower back arching off the floor', 'Using momentum'], ['Ribs down, pelvis tucked', 'Slow reps work better than fast ones']],
];
export function technique(e) {
  const hit = e.cat === 'stretching' ? P[0] : P.slice(1).find((p) => p[0].test(e.name));
  const [, pattern, breathing, mistakes, tips] = hit || [0, 'General', 'Exhale during the effort and inhale on the return. Do not hold your breath for long.', ['Rushing the movement', 'Using more weight than you can control', 'Skipping the warm-up'], ['Practise with a light load first', 'Stop if you feel sharp or joint pain']];
  const at = e.steps.findIndex((s) => /starting position/i.test(s));
  const cut = at >= 0 && at < e.steps.length - 1 ? at + 1 : 1;
  return { pattern, breathing, mistakes, tips, start: e.steps.slice(0, cut), run: e.steps.slice(cut) };
}
export function alternatives(all, e, eq = ['full'], n = 4) {
  const score = (x) => (x.mech === e.mech) * 2 + (x.force === e.force) * 2 + (x.g.join() === e.g.join()) * 3 + stapleRank(x) * 2 + (x.eq !== e.eq) + (x.lv === 'beginner') * 0.5;
  return all.filter((x) => x.id !== e.id && x.cat === e.cat && x.m[0] === e.m[0] && canDo(x, eq)).sort((a, b) => score(b) - score(a)).slice(0, n);
}
export const popular = (all) => STAPLES.map((n) => all.find((e) => e.name === n)).filter(Boolean);

/* ---------- history statistics ---------- */
export const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export const weekStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
export const volume = (w) => w.items.reduce((t, i) => t + i.sets.reduce((s, x) => s + (+x.kg || 0) * (+x.reps || 0), 0), 0);
export const setCount = (w) => w.items.reduce((t, i) => t + i.sets.length, 0);
export const e1rm = (kg, reps) => (reps > 1 ? kg * (1 + Math.min(reps, 12) / 30) : kg);
export function streakWeeks(history) {
  const weeks = new Set(history.map((w) => dayKey(weekStart(w.start))));
  const c = weekStart(Date.now());
  if (!weeks.has(dayKey(c))) c.setDate(c.getDate() - 7); // current week still open
  let n = 0;
  while (weeks.has(dayKey(c))) { n++; c.setDate(c.getDate() - 7); }
  return n;
}
export function records(history) {
  const r = {};
  history.forEach((w) => w.items.forEach((i) => i.sets.forEach((s) => {
    const kg = +s.kg || 0, reps = +s.reps || 0;
    if (!reps) return;
    const p = (r[i.id] ||= { kg: 0, reps: 0, orm: 0 });
    p.kg = Math.max(p.kg, kg); p.reps = Math.max(p.reps, reps); p.orm = Math.max(p.orm, e1rm(kg, reps));
  })));
  return r;
}
export function startSession(name, items) {
  update({ session: { id: uid(), name, start: Date.now(), items: items.map((i) => ({ id: i.id, rest: i.rest, target: `${i.sets} × ${i.reps}`, sets: Array.from({ length: i.sets }, () => ({ kg: '', reps: '', done: false })) })) } });
  go('workout');
}
