// Lets the game open without a connection. The network always wins when there is one, so updates show up at once.
const C='wizard-chess-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!='GET'||u.origin!=location.origin||u.pathname.includes('/relay'))return;
  e.respondWith(fetch(r).then(x=>{if(x.ok&&x.status==200){const y=x.clone();caches.open(C).then(c=>c.put(r,y))}return x}).catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode=='navigate'?caches.match('./'):null)||Response.error())))});
