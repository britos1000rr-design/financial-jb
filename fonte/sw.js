/* Abre o aplicativo a partir do aparelho, com ou sem internet. A versão em uso está anotada em "financas-meta" e só muda quando a pessoa toca em Atualizar.
   Pedidos com ?baixar vão direto à internet: é assim que a versão nova chega */
const META='financas-meta',nota=async()=>{const r=await (await caches.open(META)).match('ativa');return r?r.text():''},anota=async v=>(await caches.open(META)).put('ativa',new Response(v));
async function baixa(){const j=await (await fetch('versao.json?baixar='+Date.now(),{cache:'no-store'})).json(),nome='financas-'+j.id,c=await caches.open(nome);
 await Promise.all(Object.keys(j.arquivos).map(async u=>{const r=await fetch(u+'?baixar='+j.id,{cache:'reload'});if(!r.ok)throw new Error(u);await c.put(u,r)}));await anota(nome)}
self.addEventListener('install',e=>e.waitUntil((async()=>{if(!await nota())await baixa();await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const v=await nota();if(v)for(const k of await caches.keys())if(k.startsWith('financas-')&&k!==v&&k!==META)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.searchParams.has('baixar'))return;
 e.respondWith((async()=>{const v=await nota();if(v&&await caches.has(v)){const c=await caches.open(v),r=await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true});if(r)return r}return fetch(e.request)})())});
