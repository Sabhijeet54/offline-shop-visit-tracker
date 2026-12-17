
const key='roundbook-810e245f40f4'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./index.html","./metadata.json","./_expo/static/js/web/AppEntry-46b132e8303fc4bdf0c4a1ed9fc0b63d.js"]))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('roundbook-')&&k!==key)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 e.respondWith(caches.open(key).then(async c=>(await c.match(e.request.mode==='navigate'?'./index.html':e.request))||fetch(e.request)))
})
