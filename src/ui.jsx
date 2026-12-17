import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { EQ_LABEL, MUSCLES, canDo, toggle, useStore } from './lib.js';

export const DataCtx = createContext({ all: [], byId: {} });
export const useData = () => useContext(DataCtx);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Two-position demonstration from a sprite sheet. Loads only when near the screen. */
export function Demo({ ex, play = false, frame }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  const [f, setF] = useState(0);
  useEffect(() => {
    const o = new IntersectionObserver(([en]) => en.isIntersecting && (setSeen(true), o.disconnect()), { rootMargin: '300px' });
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => { if (!play || frame != null) return; const t = setInterval(() => setF((x) => 1 - x), 900); return () => clearInterval(t); }, [play, frame]);
  const [s, c, r] = ex.i;
  const k = frame ?? f;
  return <div ref={ref} className="demo" role="img" aria-label={`${ex.name} demonstration, ${k ? 'end' : 'start'} position`}
    style={seen ? { backgroundImage: `url(./img/s${String(s).padStart(2, '0')}.webp)`, backgroundPosition: `${((c * 2 + k) / 7) * 100}% ${(r / 7) * 100}%` } : undefined} />;
}

export function ExCard({ ex, action }) {
  const { favorites } = useStore();
  const [hover, setHover] = useState(false);
  const fav = favorites.includes(ex.id);
  return (
    <article className="card ex" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <a href={`#ex-${ex.id}`} aria-label={ex.name}><Demo ex={ex} play={hover} frame={hover ? undefined : 0} /></a>
      <button className={`fav ${fav ? 'on' : ''}`} aria-pressed={fav} aria-label="Favorite" onClick={() => toggle('favorites', ex.id)}>★</button>
      <div className="ex-body">
        <h3><a href={`#ex-${ex.id}`}>{ex.name}</a></h3>
        <div className="tags"><span className="tag accent">{cap(ex.m[0])}</span><span className="tag">{ex.need.map((n) => EQ_LABEL[n]).join(' + ')}</span><span className="tag">{cap(ex.lv)}</span></div>
        {action}
      </div>
    </article>
  );
}

export function Grid({ list, page = 24, empty = 'No exercises match. Try removing a filter.' }) {
  const [n, setN] = useState(page);
  useEffect(() => setN(page), [list, page]);
  if (!list.length) return <Empty>{empty}</Empty>;
  return <><div className="grid">{list.slice(0, n).map((e) => <ExCard key={e.id} ex={e} />)}</div>
    {n < list.length && <div className="center"><button className="btn ghost" onClick={() => setN(n + page)}>Show more ({list.length - n} left)</button></div>}</>;
}

export const Empty = ({ children }) => <div className="empty">{children}</div>;
export const Head = ({ title, sub, children }) => <header className="head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children}</header>;
export const Chips = ({ options, value, onToggle }) => <div className="chips">{options.map(([v, label]) => <button key={v} className={`chip ${value.includes(v) ? 'on' : ''}`} aria-pressed={value.includes(v)} onClick={() => onToggle(v)}>{label}</button>)}</div>;
export const Stat = ({ label, value }) => <div className="card stat"><strong>{value}</strong><span>{label}</span></div>;

export function Modal({ title, onClose, children }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return <div className="modal-bg" onClick={onClose}><div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
    <div className="row between"><h2>{title}</h2><button className="icon" onClick={onClose} aria-label="Close">✕</button></div>{children}</div></div>;
}

export function Picker({ eq = ['full'], onPick, onClose }) {
  const { all } = useData();
  const [q, setQ] = useState('');
  const [m, setM] = useState('');
  const list = all.filter((e) => canDo(e, eq) && (!m || e.g.includes(m)) && e.name.toLowerCase().includes(q.toLowerCase()));
  return <Modal title="Add exercise" onClose={onClose}>
    <div className="row"><input autoFocus placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      <select value={m} onChange={(e) => setM(e.target.value)} aria-label="Muscle"><option value="">All muscles</option>{MUSCLES.map((x) => <option key={x}>{x}</option>)}</select></div>
    <ul className="picker">{list.slice(0, 40).map((e) => <li key={e.id}><button onClick={() => onPick(e)}><span className="thumb"><Demo ex={e} frame={0} /></span><span>{e.name}<small>{cap(e.m[0])}</small></span></button></li>)}</ul>
    {!list.length && <Empty>Nothing found for your equipment.</Empty>}
  </Modal>;
}

/* ---------- original stylised anatomy map ---------- */
const FRONT = [
  [['Shoulders', 'Front Delts'], 'M62 66q-17 1-19 24l13 3q4-15 13-19z'], [['Shoulders', 'Side Delts'], 'M42 90q-4-20 13-26-8 10-7 27z'],
  [['Chest', 'Upper Chest'], 'M70 70q15-5 29 1v9q-16-4-34 2z'], [['Chest'], 'M64 84q17-6 35-2v13q-18 5-33-1z'], [['Chest', 'Lower Chest'], 'M66 97q15 6 33 2v7q-19 7-31-3z'],
  [['Biceps'], 'M44 96l12 3-6 33-12-3z'], [['Forearms'], 'M37 133l12 3-12 44-9-3z'],
  [['Abs'], 'M84 112h15v60q-10 2-15-8z'], [['Obliques'], 'M68 108l13 6 1 48-10-4q4-24-4-50z'],
  [['Quadriceps'], 'M71 182q14-4 27 8l-7 78-16-2q-10-42-4-84z'], [['Calves'], 'M75 290l15 2-6 66-7-1q-8-36-2-67z'],
];
const BACK = [
  [['Back', 'Traps'], 'M99 52l-9 11-21 8 17 6 13 32z'], [['Shoulders', 'Rear Delts'], 'M66 71q-20 1-21 23l15 1q3-13 14-17z'],
  [['Back', 'Upper Back'], 'M72 81l14 0 12 32-22-6z'], [['Back', 'Lats'], 'M64 92l9 16 22 11-10 35q-19-22-21-62z'], [['Back'], 'M87 152l8-28 4 0v42h-12z'],
  [['Triceps'], 'M45 97l14 1-8 35-11-3z'], [['Forearms'], 'M38 134l12 3-12 43-9-3z'],
  [['Glutes'], 'M73 170q15-5 25 3v27q-17 9-28-4z'], [['Hamstrings'], 'M71 202q13 8 26 3l-6 66-17-2z'], [['Calves'], 'M74 284q10-8 17 2l-5 49-6 22-5-1q-7-40-1-72z'],
];
const BODY = 'M100 14c-12 0-18 9-17 21 1 9 5 14 8 17l-2 9-25 6c-16 4-22 14-23 30l-6 36-10 44-2 16 8 6 9-12 14-46 9-28c2 14 5 30 8 43-6 22-7 50-3 80l7 30c-6 20-5 40 0 66l2 34-8 14h17l5-12 2-42 5-38 1-24 1-58z';
export function BodyMap({ active = [], onPick }) {
  const side = (parts, label) => (
    <svg viewBox="20 8 160 384" role="img" aria-label={`${label} muscles`}>
      {[null, 'scale(-1 1) translate(-200 0)'].map((t, i) => <g key={i} transform={t || undefined}>
        <path className="skin" d={BODY} />
        {parts.map(([names, d]) => { const name = names[names.length - 1];
          return <path key={name} d={d} className={`muscle ${names.some((n) => active.includes(n)) ? 'on' : ''} ${onPick ? 'pick' : ''}`} onClick={onPick && (() => onPick(name))}><title>{name}</title></path>; })}
      </g>)}
      <text x="100" y="388">{label}</text>
    </svg>);
  return <div className="bodymap">{side(FRONT, 'Front')}{side(BACK, 'Back')}</div>;
}

/* ---------- charts ---------- */
export function LineChart({ points, unit }) {
  if (!points.length) return <Empty>No data yet.</Empty>;
  const ys = points.map((p) => p.y), min = Math.min(...ys), max = Math.max(...ys), span = max - min || 1;
  const x = (i) => (points.length === 1 ? 300 : 30 + (i * 540) / (points.length - 1));
  const y = (v) => 150 - ((v - min) / span) * 120;
  return <svg className="chart" viewBox="0 0 600 190" role="img" aria-label={`Trend in ${unit}`}>
    <polyline points={points.map((p, i) => `${x(i)},${y(p.y)}`).join(' ')} />
    {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.y)} r="4"><title>{`${p.label}: ${+p.y.toFixed(1)} ${unit}`}</title></circle>)}
    <text x="30" y="182">{points[0].label}</text><text x="570" y="182" textAnchor="end">{points.at(-1).label}</text>
    <text x="30" y="16">max {+max.toFixed(1)} {unit}</text><text x="570" y="16" textAnchor="end">latest {+ys.at(-1).toFixed(1)} {unit}</text>
  </svg>;
}
export function Bars({ data, unit }) {
  const max = Math.max(1, ...data.map((d) => d.y));
  return <div className="bars" role="img" aria-label={`Weekly ${unit}`}>{data.map((d) => <div key={d.label} title={`${d.label}: ${Math.round(d.y)} ${unit}`}><b>{d.y ? Math.round(d.y).toLocaleString() : ''}</b><i style={{ height: `${(d.y / max) * 100}%` }} /><span>{d.label}</span></div>)}</div>;
}
