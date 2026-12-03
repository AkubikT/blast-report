const V='blast-v7',
CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'],
/* [local copy, CDN fallback, no-cors?] — local copy in /lib is used when present, CDN otherwise */
LIBS=[
 ['./lib/jspdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',1],
 ['./lib/pdf.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',1],
 ['./lib/pdf.worker.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',0]];

async function grab(c,[local,ext,nc]){
 try{const r=await fetch(local,{cache:'reload'});
  if(r.ok&&!/html/.test(r.headers.get('content-type')||''))return c.put(local,r)}catch(_){}
 try{await c.put(ext,await fetch(new Request(ext,nc?{mode:'no-cors'}:{})))}catch(_){}}

self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(V);
 await c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})));
 await Promise.all(LIBS.map(l=>grab(c,l)));
 await self.skipWaiting()})()));

self.addEventListener('activate',e=>e.waitUntil(
 caches.keys().then(k=>Promise.all(k.filter(x=>x!=V).map(x=>caches.delete(x)))).then(()=>clients.claim())));

self.addEventListener('fetch',e=>{
 const q=e.request;if(q.method!='GET')return;
 e.respondWith((async()=>{
  const hit=await caches.match(q,{ignoreSearch:true});
  const net=fetch(q).then(r=>{
   if(r.ok||r.type=='opaque'){const cp=r.clone();caches.open(V).then(c=>c.put(q,cp))}
   return r}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}
  const r=await net;
  if(r)return r;
  /* offline fallback to the app shell only for page navigations, never for scripts/fonts/images */
  return q.mode=='navigate'?(await caches.match('./index.html'))||Response.error():Response.error()})())});
