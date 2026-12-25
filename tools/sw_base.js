const C='rutinas-app-__VER__',M='rutinas-media';
const SHELL=__SHELL__;
const MED=__MED__;
const base=new URL('./',self.location).href,url=f=>base+f,key=f=>base+f+'?h='+MED[f];
const huella=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
/* deja un archivo guardado: si ya está, no hace nada; si una versión anterior de la app lo tenía igual, lo copia; si no, lo baja */
async function traer(m,f,viejos){
  if(await m.match(key(f)))return;
  for(const c of viejos){const r=await c.match(url(f));if(r){const b=await r.clone().arrayBuffer();if(await huella(b)===MED[f]){await m.put(key(f),r);return}}}
  const r=await fetch(new Request(url(f),{cache:'no-cache'}));if(r.ok)await m.put(key(f),r);
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(C);await c.addAll(SHELL.map(f=>new Request(f,{cache:'reload'})));
  const m=await caches.open(M),viejos=await Promise.all((await caches.keys()).filter(k=>/^rutinas-v\d+$/.test(k)).map(k=>caches.open(k)));
  const cola=Object.keys(MED);await Promise.all(Array.from({length:6},async()=>{while(cola.length){try{await traer(m,cola.shift(),viejos)}catch(_){}}}));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==C&&k!==M&&/^rutinas-/.test(k))await caches.delete(k);
  const ok=new Set(Object.keys(MED).map(key)),m=await caches.open(M);for(const r of await m.keys())if(!ok.has(r.url))await m.delete(r);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url),f=u.href.startsWith(base)?decodeURIComponent(u.pathname.slice(new URL(base).pathname.length)):null;
  if(e.request.mode==='navigate'||f===''||f==='index.html'){
    e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r&&r.ok){const cp=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,cp)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match(url('index.html')))));return}
  if(f&&MED[f]){
    e.respondWith((async()=>{const m=await caches.open(M),g=await m.match(key(f));if(g)return g;const r=await fetch(url(f),{cache:'no-cache'});if(r.ok)e.waitUntil(m.put(key(f),r.clone()));return r})().catch(()=>Response.error()));return}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{
    if(res&&(res.ok||res.type==='opaque')&&(u.origin===location.origin||/fonts\.(googleapis|gstatic)\.com/.test(u.href))){const cp=res.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,cp)))}
    return res}).catch(()=>Response.error())));
});
