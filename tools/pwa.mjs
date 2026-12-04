// Превращает веб-сборку (expo export -p web) в офлайн-приложение для экрана «Домой»:
// манифест, иконки, мета-теги iPhone и service worker, который сохраняет ВСЕ файлы при первом открытии.
// Запуск:  node tools/pwa.mjs dist [/base-path]
import { copyFileSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = process.argv[2] ?? 'dist';
const base = (process.argv[3] ?? '').replace(/\/$/, ''); // '' или '/slovo60ios'
const BG = '#101010';

for (const f of ['apple-touch-icon.png', 'pwa-192.png', 'pwa-512.png']) {
  copyFileSync(join(here, '..', 'assets', 'pwa', f), join(dist, f));
}

writeFileSync(
  join(dist, 'manifest.webmanifest'),
  JSON.stringify(
    {
      name: 'СЛОВО60',
      short_name: 'СЛОВО60',
      description: 'Речевые тренажёры СЛОВО60',
      lang: 'ru',
      start_url: `${base}/`,
      scope: `${base}/`,
      display: 'standalone',
      orientation: 'portrait',
      background_color: BG,
      theme_color: BG,
      icons: [
        { src: `${base}/pwa-192.png`, sizes: '192x192', type: 'image/png' },
        { src: `${base}/pwa-512.png`, sizes: '512x512', type: 'image/png' },
        { src: `${base}/pwa-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    1,
  ),
);

// GitHub Pages иначе не отдаёт папку _expo
writeFileSync(join(dist, '.nojekyll'), '');

// Все файлы сборки — в кэш
const files = [];
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (n !== 'sw.js' && n !== '.nojekyll') files.push(p);
  }
};

// index.html: мета-теги и регистрация service worker
const indexPath = join(dist, 'index.html');
let html = readFileSync(indexPath, 'utf8');
html = html.replace(/<meta name="viewport"[^>]*>/, '');
const head = `
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<link rel="manifest" href="${base}/manifest.webmanifest">
<link rel="apple-touch-icon" href="${base}/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="СЛОВО60">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="${BG}">
<style>html,body{background:${BG};overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}</style>
<script>
if ('serviceWorker' in navigator) {
  // была старая версия — после установки новой один раз перезагружаемся, чтобы её показать
  var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (hadSW && !reloaded) { reloaded = true; location.reload(); }
  });
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('${base}/sw.js', { scope: '${base}/', updateViaCache: 'none' });
  });
}
</script>`;
html = html.replace('</head>', head + '\n</head>');
if (!/<html[^>]*lang=/.test(html)) html = html.replace('<html', '<html lang="ru"');
writeFileSync(indexPath, html);

walk(dist);
const hash = createHash('sha1');
const urls = files.sort().map((p) => {
  hash.update(readFileSync(p));
  const rel = relative(dist, p).split('\\').join('/');
  return `${base}/${rel === 'index.html' ? '' : rel}`;
});
const version = hash.digest('hex').slice(0, 12);

writeFileSync(
  join(dist, 'sw.js'),
  `// СЛОВО60: при первом открытии сохраняет всё приложение, дальше работает без интернета.
const CACHE = 'slovo60-${version}';
const FILES = ${JSON.stringify(urls)};
const INDEX = '${base}/';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('slovo60-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Сначала из памяти телефона, интернет — только если файла там нет.
// Запросы к другим адресам (кабинет lk.tebeslovo.ru) идут напрямую, мимо кэша.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match(INDEX).then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && new URL(req.url).origin === location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    })),
  );
});

// ---- Уведомления от «Тебе слово» (Web Push) ----
// Сервер присылает пустой сигнал; тексты забираем из кабинета кодом и ключом приложения
// (их кладёт приложение в кэш cloud-slovo60, когда подключено к «Тебе слово»).
const ICON = '${base}/pwa-192.png';
async function cloudAuth() {
  try {
    const r = await (await caches.open('cloud-slovo60')).match('/__cloud');
    return r ? await r.json() : null;
  } catch (_) { return null; }
}

self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let notes = [];
    let recent = null;
    const a = await cloudAuth();
    if (a) {
      try {
        const r = await fetch(a.api + '/api/device/notes', { headers: { 'X-Device-Code': a.code, 'X-Device-Key': a.key } });
        const j = await r.json();
        notes = j.notes || [];
        recent = j.recent || null;
      } catch (_) { /* нет связи — покажем общий текст */ }
    }
    // уведомление показываем всегда (так требует iPhone); если новое уже показано — заменяем его тем же
    if (!notes.length) notes = [recent || { id: 'slovo60', kind: 'msg', title: 'СЛОВО60', body: 'Новости от «Тебе слово»', url: '' }];
    await Promise.all(notes.map((n) => self.registration.showNotification(n.title, {
      body: n.body, tag: n.id, icon: ICON, badge: ICON, lang: 'ru', data: { kind: n.kind },
    })));
  })());
});

// Нажали на уведомление — открываем приложение на разделе «Тебе слово» (напоминание — на главной)
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const toCloud = (e.notification.data || {}).kind !== 'remind';
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = list.find((c) => new URL(c.url).pathname.startsWith(INDEX));
    if (open) {
      await open.focus();
      if (toCloud) open.postMessage({ type: 'open-cloud' });
      return;
    }
    await self.clients.openWindow(INDEX + (toCloud ? '?open=cloud' : ''));
  })());
});
`,
);

console.log(`PWA: ${urls.length} файлов в офлайн-кэше, версия ${version}, база «${base || '/'}»`);
