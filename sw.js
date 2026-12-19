// Zaquna service worker: fast repeat loads + instant downloads.
// Photos are immutable -> cache-first. Shell/data -> stale-while-revalidate.
const C='zaquna-v4';
self.addEventListener('install',e=>{self.skipWaiting();
 e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/data.json','/manifest.json'])).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(
 caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.startsWith('/photos/')||u.pathname.startsWith('/thumbs/')){
  e.respondWith(caches.open(C).then(async c=>{
   const hit=await c.match(e.request);if(hit)return hit;
   const res=await fetch(e.request);
   if(res.ok){const keys=await c.keys();
    if(keys.length>600)await c.delete(keys[0]);
    c.put(e.request,res.clone());}
   return res;}));return;}
 if(u.pathname.endsWith('/data.json')){ /* photo list: always fresh first,
   stale cache hid new categories (emoji) from search/feed for a visit */
  e.respondWith(fetch(e.request).then(res=>{const cl=res.clone();
   caches.open(C).then(c=>c.put(e.request,cl));return res})
   .catch(()=>caches.match(e.request)));return;}
 if(e.request.mode==='navigate'){ /* fresh home page first: an old cached
   shell/poster must never flash before the real home screen */
  e.respondWith(fetch(e.request).then(res=>{const cl=res.clone();
   caches.open(C).then(c=>c.put(e.request,cl));return res})
   .catch(()=>caches.match(e.request).then(h=>h||caches.match('/'))));return;}
 e.respondWith(caches.open(C).then(async c=>{
  const hit=await c.match(e.request);
  const net=fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res}).catch(()=>hit);
  return hit||net;}));});
