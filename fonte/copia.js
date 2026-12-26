/* CÓPIA DE SEGURANÇA (Configurações do App) */
{const C=window.APARELHO,msg=t=>{$('cs-m').textContent=t};
const quando1=()=>{let q=0;try{q=+localStorage.getItem('copia')||0}catch{}$('cs-q').textContent=q?`Última cópia salva em ${new Date(q).toLocaleDateString('pt-BR')}.`:'Nenhuma cópia salva ainda.'};quando1();
const feita=()=>{try{localStorage.setItem('copia',Date.now())}catch{}quando1();msg('')};
$('cs-s').onclick=async()=>{msg('');const nome=`financial-jb-${isoD(new Date())}.json`,txt=JSON.stringify({app:C.NOME,versao:1,em:Date.now(),dados:C.tudo()}),f=new File([txt],nome,{type:'application/json'});
 if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});feita()}catch(e){if(e?.name!=='AbortError')msg('Não foi possível salvar a cópia. Tente de novo.')}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);feita()};
$('cs-r').onclick=()=>$('cs-f').click();
$('cs-f').onchange=async()=>{const f=$('cs-f').files[0];$('cs-f').value='';if(!f)return;msg('');let j=null;try{j=f.size<1e8?C.confere(await f.text()):null}catch{}if(!j)return msg('Este arquivo não é uma cópia deste aplicativo.');
 const n=C.conta(j.dados),h=C.conta(C.tudo());cross=true;show('Restaurar esta cópia?',`<p>Cópia de ${new Date(+j.em||0).toLocaleDateString('pt-BR')}, com ${n===1?'1 lançamento':n+' lançamentos'}.</p><p>Ela substitui tudo o que está no aplicativo agora (${h===1?'1 lançamento':h+' lançamentos'}).</p>`,'Voltar','Restaurar',async()=>{$('yes').disabled=true;try{await C.troca(j.dados);location.reload()}catch{$('yes').disabled=false;bad('Não foi possível restaurar. Nada foi mudado.')}},()=>$('dlg').close())}}
