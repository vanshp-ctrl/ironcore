// Checks the generator and programs never use equipment the user lacks.
import fs from 'node:fs';
import assert from 'node:assert';
import { generate, programDay, PROGRAMS, MUSCLES, EQUIPMENT, canDo, alternatives, pool } from '../src/lib.js';
const all = JSON.parse(fs.readFileSync(new URL('../public/data/exercises.json', import.meta.url)));
const by = Object.fromEntries(all.map((e) => [e.id, e]));
const keys = EQUIPMENT.map((x) => x[0]);
let n = 0;
for (let i = 0; i < 3000; i++) {
  const eq = keys.filter(() => Math.random() < 0.2);
  const muscles = MUSCLES.filter(() => Math.random() < 0.2);
  const { items } = generate(all, { muscles, eq, count: 8 });
  assert.equal(new Set(items.map((x) => x.id)).size, items.length, 'duplicate');
  for (const it of items) { n++; assert(canDo(by[it.id], eq), by[it.id].name); for (const a of alternatives(all, by[it.id], eq)) assert(canDo(a, eq)); }
}
for (const p of PROGRAMS) for (const eq of [p.eq, ['bodyweight'], ['dumbbell', 'bench']]) p.week.forEach((_, i) => {
  const d = programDay(all, p, i, eq); d?.items.forEach((it) => assert(canDo(by[it.id], eq), by[it.id].name));
});
console.log('OK', n, 'generated exercises checked');
for (const eq of [['bodyweight'], ['dumbbell'], ['bands'], ['full']]) console.log(eq[0], 'no options for:', MUSCLES.filter((m) => !pool(all, m, eq).length).join(', ') || '-');
for (const p of [PROGRAMS[0], PROGRAMS.find((x) => x.id === 'home')]) p.week.forEach((_, i) => { const d = programDay(all, p, i, p.eq); if (d && i < 3) console.log(p.id, d.name, d.items.map((x) => by[x.id].name).join(' | '), d.skipped); });
console.log('popular', (await import('../src/lib.js')).popular(all).length);
