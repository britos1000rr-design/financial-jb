/* VERSÃO NOVA: ao abrir, compara com a que está na internet. Se houver outra, mostra a caixa com o que mudou; um toque baixa, confere e reabre já na saudação */
(()=>{const MINHA='@@NUMERO@@',num=v=>String(v).split('.').reduce((a,x)=>a*1000+(+x||0),0),META='financas-meta';
try{window.ATUALIZOU=sessionStorage.getItem('atualizou')==='1';sessionStorage.removeItem('atualizou')}catch{window.ATUALIZOU=false}
if(!('serviceWorker' in navigator)||!window.caches||location.protocol==='file:')return;
let adiada='',saiu=0,ocupado=false,nova=null;
const pega=async()=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),8000);try{const r=await fetch('versao.json?baixar='+Date.now(),{cache:'no-store',signal:a.signal});if(!r.ok)return null;const j=await r.json();return typeof j?.id==='string'&&/^\w{6,64}$/.test(j.id)&&j.arquivos&&num(j.n)>num(MINHA)?j:null}catch{return null}finally{clearTimeout(t)}};
const el=(t,x,p)=>{const e=document.createElement(t);if(x)e.textContent=x;p?.append(e);return e};
function caixa(j){nova=j;let d=document.getElementById('atu');if(d)d.remove();d=el('dialog','',document.body);d.id='atu';d.setAttribute('aria-labelledby','atu-t');
 const i=el('img','',d);i.src='icone-192.png';i.alt='';const h=el('h2','Nova versão disponível',d);h.id='atu-t';h.tabIndex=-1;el('p','Versão '+j.n,d).className='v';
 const l=(j.versoes||[]).filter(v=>num(v.n)>num(MINHA)).flatMap(v=>v.novidades||[]).slice(0,8);if(l.length){const u=el('ul','',d);for(const t of l)el('li',String(t).slice(0,140),u)}
 const b=el('div','',d);b.className='bar';b.hidden=true;el('i','',b);const m=el('p','',d);m.className='m';m.setAttribute('role','status');
 const ok=el('button','Atualizar',d),nao=el('button','Agora não',d);ok.type=nao.type='button';ok.className='ok';nao.className='nao';
 ok.onclick=async()=>{if(ocupado)return;ocupado=true;ok.disabled=true;nao.hidden=true;b.hidden=false;ok.textContent='Atualizando…';m.textContent='';b.firstChild.style.width='4%';
  try{await instala(await pega()||j,p=>{b.firstChild.style.width=Math.max(4,p*100)+'%'});try{sessionStorage.setItem('atualizou','1')}catch{}location.reload()}
  catch{ocupado=false;ok.disabled=false;nao.hidden=false;b.hidden=true;ok.textContent='Tentar de novo';m.textContent='Não foi possível atualizar agora. Confira a internet. Seus dados continuam como estavam.'}};
 nao.onclick=()=>{adiada=j.id;d.close()};d.oncancel=e=>{e.preventDefault();if(!ocupado)nao.onclick()};d.showModal();h.focus()}
/* baixa tudo para um lugar separado e confere arquivo por arquivo. A versão em uso só troca no fim, com tudo certo */
async function instala(j,anda){const nome='financas-'+j.id,l=Object.entries(j.arquivos);let n=0,pos=0;await caches.delete(nome);const c=await caches.open(nome);
 try{const um=async([u,soma])=>{for(let v=0;;v++){try{const a=new AbortController(),t=setTimeout(()=>a.abort(),45000);try{const r=await fetch(u+'?baixar='+j.id+(v?'-'+v:''),{cache:'reload',signal:a.signal});if(!r.ok)throw 0;const x=await r.arrayBuffer(),h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',x))].map(b=>b.toString(16).padStart(2,'0')).join('');if(h!==soma)throw 0;await c.put(u,new Response(x,{headers:{'content-type':r.headers.get('content-type')||''}}))}finally{clearTimeout(t)}break}catch(e){if(v>1)throw e;await new Promise(r=>setTimeout(r,1500))}}anda(++n/l.length)};
  await Promise.all([0,1,2,3].map(async()=>{while(l.length>pos)await um(l[pos++])}))}catch(e){await caches.delete(nome);throw e}
 const mt=await caches.open(META),r=await mt.match('ativa'),velha=r?await r.text():'';await mt.put('ativa',new Response(nome));if(velha&&velha!==nome)await caches.delete(velha)}
const livre=()=>!ocupado&&!document.getElementById('atu')?.open;
async function ve(){if(window.SOINSTALA||!livre())return;const j=await pega();if(j&&j.id!==adiada&&livre()&&!document.hidden)caixa(j)}
addEventListener('load',async()=>{try{await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'})}catch{}});
if(document.readyState==='loading')addEventListener('DOMContentLoaded',ve);else ve();
/* o iPhone deixa o aplicativo aberto por trás: quem volta depois de 5 minutos também recebe o aviso, se nada estiver sendo preenchido */
document.addEventListener('visibilitychange',()=>{if(document.hidden){saiu=Date.now();return}if(saiu&&Date.now()-saiu>=3e5&&!document.querySelector('dialog[open]:not(#tr)')&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||''))ve()});
})();
