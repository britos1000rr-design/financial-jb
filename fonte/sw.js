/* guarda o aplicativo no aparelho para abrir sem internet. O nome muda a cada versão */
const NOME='financas-@@VERSAO@@',ARQ=@@ARQUIVOS@@;
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(NOME);await c.addAll(ARQ.map(u=>new Request(u,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('financas-')&&k!==NOME)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith((async()=>{const c=await caches.open(NOME),r=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true});return r||fetch(e.request)})())});
