/*
 * हिंदी अध्ययन — सर्विस वर्कर (ऑफ़लाइन चलाने के लिए)।
 * नीति: "पहले नेटवर्क, फिर कैश" — इंटरनेट हो तो हमेशा नई फ़ाइल, न हो तो सहेजी हुई।
 * केवल इसी साइट की GET माँगें संभालता है; बाहरी कड़ियों को छूता नहीं।
 * नई फ़ाइल जोड़ें तो SHELL में लिखें और VERSION बढ़ाएँ।
 */
'use strict';
const VERSION = 'hindi-v26';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './css/style.css', './css/login.css',
  './js/data/i18n.js', './js/data/ba-sem1-4.js', './js/data/ba-sem5-6.js', './js/data/ba-sem7-8.js',
  './js/data/syllabus.js', './js/data/notes-ba-s1p1.js', './js/data/notes-ba-s1p2.js', './js/data/notes-ba-s2p1.js', './js/data/notes-ba-s2p2.js',
  './js/data/notes-ba-s3p1.js', './js/data/notes-ba-s3p2.js', './js/data/notes-ba-s3p3.js', './js/data/notes-ba-s3p4.js',
  './js/data/notes-ba-s4p1.js', './js/data/notes-ba-s4p2.js', './js/data/notes-ba-s4p3.js', './js/data/notes-ba-s4p4.js',
  './js/data/notes-ba-s5p1.js', './js/data/notes-ba-s5p2.js', './js/data/notes-ba-s5p5.js', './js/data/notes-ba-s5p6.js', './js/data/notes-ba-s6p1.js', './js/data/notes-ba-s6p2.js', './js/data/notes-ba-vyakaran.js', './js/data/note-refs.js', './js/app.js', './js/config.js', './js/login.js',
  './assets/favicon.svg', './assets/icon-192.png', './assets/icon-512.png',
  './assets/icon-maskable-512.png', './assets/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // API और एडमिन पेज कभी कैश नहीं होते: विद्यार्थियों की जानकारी ब्राउज़र में सहेजी न जाए
  const rel = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (/^(api\/|admin\.html$|js\/admin\.js$|css\/admin\.css$)/.test(rel)) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('./index.html');
      throw err;
    }
  })());
});
