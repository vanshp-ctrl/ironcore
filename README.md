# IRONCORE

Build Your Strength. Shape Your Body.

React + Vite fitness app: 873 illustrated exercises, workout generator, 13 programs, tracker, dashboard and nutrition calculators. No backend and no paid APIs.

## Run

    npm install
    npm run dev       # development
    npm run build     # production files in dist/
    node tests/logic.mjs   # equipment-safety checks

Deploy `dist/` to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages).

## Structure

- `src/lib.js` store, generator, programs, technique cues, statistics
- `src/ui.jsx` shared components (demo images, body map, charts, picker)
- `src/pages/` screens
- `public/data/exercises.json` exercise database
- `public/img/` demonstration sprite sheets
- `scripts/build_data.py` rebuilds both from a clone of https://github.com/yuhonas/free-exercise-db (needs Pillow)

## Data and limits

- Photos and instructions: free-exercise-db, public domain.
- Muscle sub-groups and required equipment are derived by rules in `build_data.py`. Spot-check them; correct mistakes in the `FIX` table.
- Breathing, mistakes and tips are general cues per movement pattern, not written per exercise.
- Accounts are a local profile. Data is stored in one browser's localStorage; there is no sync or backup.
- Hash-based routing limits search-engine indexing to the home page. For real SEO, add pre-rendered routes.
