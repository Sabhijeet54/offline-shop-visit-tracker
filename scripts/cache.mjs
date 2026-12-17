import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const root = "dist/";
const assets = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map(
    (f) =>
      "./" +
      f.parentPath
        .replace(/^dist\/?/, "")
        .concat("/", f.name)
        .replace(/^\//, ""),
  );
const hash = createHash("sha256")
  .update(JSON.stringify(assets))
  .digest("hex")
  .slice(0, 12);
const html = readFileSync(root + "index.html", "utf8");
writeFileSync(
  root + "index.html",
  html.replace(
    "</body>",
    `<script>if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')</script></body>`,
  ),
);
writeFileSync(
  root + "sw.js",
  `
const key='roundbook-${hash}'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(assets)}))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('roundbook-')&&k!==key)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 e.respondWith(caches.open(key).then(async c=>(await c.match(e.request.mode==='navigate'?'./index.html':e.request))||fetch(e.request)))
})
`,
);
writeFileSync(root + ".nojekyll", "");
