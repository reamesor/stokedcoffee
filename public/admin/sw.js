// Stoked Admin app shell: opens even with no signal. Data sync stays in the page (offline outbox).
const CACHE='stoked-admin-v3';
const SHELL=['/admin/','/admin/manifest.webmanifest','/admin/icon-192.png','/admin/icon-512.png','/images/brand/orange-logo-small.webp','/fonts/archivo-500.ttf','/fonts/archivo-600.ttf','/fonts/archivo-800.ttf','/fonts/bagel-fat-one-400.ttf'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  if(r.mode==='navigate'){e.respondWith(fetch(r.url,{cache:'no-store',credentials:'same-origin'}).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put('/admin/',c));return res}).catch(()=>caches.match('/admin/')));return}
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok&&/\.(png|webp|ttf|svg|webmanifest)$/.test(u.pathname)){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res})))});
