/* APARELHO: guarda os dados no próprio celular (IndexedDB), com a mesma forma de banco que o aplicativo já usa */
(()=>{const NOME='financas-pessoais',LOJA='docs',mem=new Map(),subs=new Set();let bd=null;
const pe=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const abre=()=>new Promise((ok,no)=>{let fim=false;const t=setTimeout(()=>{fim=true;no(new Error('demora'))},5000),r=indexedDB.open(NOME,1);r.onupgradeneeded=()=>r.result.createObjectStore(LOJA);r.onsuccess=()=>{clearTimeout(t);if(fim)return r.result.close();ok(r.result)};r.onerror=()=>{clearTimeout(t);no(r.error)}});
const liga=async()=>{bd=await abre();bd.onversionchange=()=>{bd.close();bd=null};bd.onclose=()=>{bd=null}};
/* cada gravação só termina quando está no disco. Se o sistema fechou o banco com o aplicativo parado, abre de novo uma vez */
async function grava(f){const vai=()=>new Promise((ok,no)=>{const t=bd.transaction(LOJA,'readwrite');t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||new Error('gravar'));f(t.objectStore(LOJA))});
 try{if(!bd)await liga();return await vai()}catch(e){if(e?.name==='QuotaExceededError')throw e;bd=null;await liga();return vai()}}
let marcado=false;const avisa=()=>{if(marcado)return;marcado=true;setTimeout(()=>{marcado=false;for(const f of [...subs])f()},0)};
const inicio=(async()=>{await liga();const s=bd.transaction(LOJA).objectStore(LOJA),[k,v]=await Promise.all([pe(s.getAllKeys()),pe(s.getAll())]);k.forEach((x,i)=>mem.set(x,v[i]));navigator.storage?.persist?.().catch(()=>{})})();
const copia=v=>v===undefined?undefined:structuredClone(v),foto=k=>({id:k.split('/').pop(),exists:mem.has(k),data:()=>copia(mem.get(k)),metadata:{fromCache:false}});
/* um aviso por mudança: o ouvinte só é chamado quando o que ele vê mudou */
const ouve=(ler,f)=>{let ant=null;const g=()=>{const [s,sinal]=ler();if(sinal===ant)return;ant=sinal;f(s)};subs.add(g);setTimeout(g,0);return ()=>subs.delete(g)};
let ver=0;const vers=new Map(),muda=k=>vers.set(k,++ver);
const doc=k=>({set:async v=>{const x=copia(v);await grava(s=>s.put(x,k));mem.set(k,x);muda(k);avisa()},delete:async()=>{await grava(s=>s.delete(k));mem.delete(k);muda(k);avisa()},get:async()=>foto(k),onSnapshot:f=>ouve(()=>[foto(k),String(vers.get(k)||0)],f)});
const CMP={'<':(a,b)=>a<b,'<=':(a,b)=>a<=b,'>':(a,b)=>a>b,'>=':(a,b)=>a>=b,'==':(a,b)=>a===b};
const col=(c,w=[],o=null,n=1/0)=>{const lista=()=>{let l=[];for(const [k,v] of mem)if(k.startsWith(c+'/')&&!k.slice(c.length+1).includes('/')&&w.every(([f,op,x])=>CMP[op](v[f],x))&&(!o||v[o[0]]!==undefined))l.push([k,v]);if(o)l.sort((a,b)=>(a[1][o[0]]<b[1][o[0]]?-1:a[1][o[0]]>b[1][o[0]]?1:0)*(o[1]==='desc'?-1:1));return l.slice(0,n)},tira=l=>({docs:l.map(([k])=>foto(k)),metadata:{fromCache:false}});
 return {where:(f,op,v)=>col(c,[...w,[f,op,v]],o,n),orderBy:(f,d)=>col(c,w,[f,d],n),limit:x=>col(c,w,o,x),doc:i=>doc(c+'/'+i),get:async()=>tira(lista()),onSnapshot:f=>ouve(()=>{const l=lista();return [tira(l),l.map(([k])=>k+vers.get(k)).join()]},f)}};
const db={doc,collection:c=>col(c)};
/* o leitor responde na mesma forma que o aplicativo espera */
const ler=async()=>({});ler.json=async()=>[];
window.claude={use:async n=>{if(n==='sample')return ler;if(n!=='db'&&n!=='user')return null;await inicio;return n==='db'?db:{id:async()=>'eu'}}};
/* CÓPIA DE SEGURANÇA: tudo o que está guardado, menos a senha */
const PRE='data/users/eu/';
window.APARELHO={tudo(){const d={};for(const [k,v] of mem){const x=copia(v);if(k===PRE+'config')delete x.pin;d[k]=x}return d},
 conta:d=>Object.keys(d).filter(k=>k.startsWith(PRE+'lists/lanc/')).length,
 confere(t){let j;try{j=JSON.parse(t)}catch{return null}const d=j?.dados;if(j?.app!==NOME||!d||typeof d!=='object'||Array.isArray(d))return null;
  for(const [k,v] of Object.entries(d))if(!/^data\/users\/eu\/(config|perfil|lists\/(log|lanc|pend)\/[\w-]{1,80})$/.test(k)||!v||typeof v!=='object'||Array.isArray(v))return null;return j},
 /* troca tudo de uma vez: ou entra a cópia inteira, ou fica como estava. A senha deste aparelho continua a mesma */
 async troca(d){const n={...d},pin=mem.get(PRE+'config')?.pin;if(pin)n[PRE+'config']={...(n[PRE+'config']||{}),pin};else if(n[PRE+'config']){n[PRE+'config']={...n[PRE+'config']};delete n[PRE+'config'].pin}await grava(s=>{s.clear();for(const [k,v] of Object.entries(n))s.put(v,k)})},
 NOME};
/* funciona sem internet e se atualiza sozinho: a versão nova entra na próxima vez que o aplicativo abrir */
if('serviceWorker' in navigator&&location.protocol!=='file:')addEventListener('load',()=>{navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{})});
/* cor da faixa do relógio do iPhone */
const faixa=()=>{const m=document.querySelector('meta[name=theme-color]'),h=document.getElementById('hi');if(m)m.content=h&&h.isConnected&&h.style.display!=='none'?'#03050f':document.documentElement.classList.contains('night')?'#0f1319':'#e9ebee'};
new MutationObserver(faixa).observe(document.documentElement,{attributes:true,attributeFilter:['class']});addEventListener('DOMContentLoaded',()=>{faixa();new MutationObserver(faixa).observe(document.body,{childList:true})});
})();
