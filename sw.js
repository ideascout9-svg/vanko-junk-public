/* VANKO Field App service worker: offline shell only.
   Never cache API/quote submissions or customer data responses. */
const CACHE='vanko-field-v1';
const SHELL=['./app.html','./manifest.webmanifest','./logo.svg','./favicon.svg'];
/* install handler — Pre-cache the offline app shell so the field app opens without signal. Input: install event. Output: waitUntil promise. Side effect: Cache Storage writes, then skipWaiting. */
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
/* activate handler — Delete caches from older app versions and take control. Input: activate event. Output: waitUntil promise. Side effect: Cache Storage deletes, clients.claim. */
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* fetch handler — Network-first for same-origin GET so updates arrive; never cache API/non-GET (customer data); offline fallback to app.html. Input: fetch event. Output: respondWith promise, or nothing for bypassed requests. Side effect: may write a GET response copy to Cache Storage. */
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.pathname.includes('/api/'))return; // network only
  if(u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./app.html'))));
});
