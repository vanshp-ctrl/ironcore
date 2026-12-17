import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

/** After the build, write sw.js with the list of every file so the app works offline. */
function offline() {
  return {
    name: 'offline',
    apply: 'build',
    closeBundle() {
      const files = fs.readdirSync('dist', { recursive: true })
        .map((f) => f.split(path.sep).join('/'))
        .filter((f) => f !== 'sw.js' && fs.statSync(`dist/${f}`).isFile())
        .sort();
      const hash = createHash('sha1');
      files.forEach((f) => hash.update(f).update(fs.readFileSync(`dist/${f}`)));
      fs.writeFileSync('dist/sw.js', `const CACHE = 'ironcore-${hash.digest('hex').slice(0, 8)}';
const FILES = ${JSON.stringify(['./', ...files.map((f) => `./${f}`)])};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('ironcore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(e.request)));
});
`);
    },
  };
}

export default defineConfig({ base: './', plugins: [react(), offline()] });
