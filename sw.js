// СЛОВО60: при первом открытии сохраняет всё приложение, дальше работает без интернета.
const CACHE = 'slovo60-690a7c9cde97';
const FILES = ["/slovo60ios/_expo/static/js/web/index-87029e06c8162c674b2ddae51939835e.js","/slovo60ios/apple-touch-icon.png","/slovo60ios/assets/assets/fonts/ProbaPro-Bold.ef5f852702bde293ee1e2aaa724dc909.ttf","/slovo60ios/assets/assets/fonts/ProbaPro-Medium.debc185a5ec4da533e8ae5047760b4c9.ttf","/slovo60ios/assets/assets/fonts/ProbaPro-Regular.713b92c2783a804969aa746f7b38aa0e.ttf","/slovo60ios/assets/assets/img/igor_intro.fcbb709173572720512411c59568f1ec.png","/slovo60ios/assets/assets/img/logo.b21aacd7aef5fab441b850f85b46116b.png","/slovo60ios/assets/assets/img/olya_intro.a0641bc63154fd467c0ffd742b58586b.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","/slovo60ios/assets/node_modules/@react-navigation/elements/lib/module/assets/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png","/slovo60ios/favicon.ico","/slovo60ios/","/slovo60ios/manifest.webmanifest","/slovo60ios/metadata.json","/slovo60ios/pwa-192.png","/slovo60ios/pwa-512.png"];
const INDEX = '/slovo60ios/';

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
const ICON = '/slovo60ios/pwa-192.png';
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
