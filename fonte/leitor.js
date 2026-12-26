/* LEITOR: separa as movimentações de um arquivo ou de uma frase no próprio aparelho, por regras. Não envia nada para fora.
   Devolve objetos {l, t, v, d, n, c, s, p}: linha, tipo (e/d/i), valor, dia, descrição e os códigos das premissas */
(function(raiz){
const sem=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),limpa=t=>String(t).replace(/\s+/g,' ').trim(),p2=n=>String(n).padStart(2,'0');
const MES={jan:1,fev:2,mar:3,abr:4,mai:5,jun:6,jul:7,ago:8,set:9,out:10,nov:11,dez:12},NM='jan(?:eiro)?|fev(?:ereiro)?|mar(?:co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?';
const certa=(a,m,d)=>{const x=new Date(a,m-1,d);return x.getMonth()===m-1&&x.getDate()===d?`${a}-${p2(m)}-${p2(d)}`:''},ano4=a=>a<100?2000+a:a;
/* CATEGORIAS: palavra da descrição -> categoria e subcategoria. A ordem importa: a primeira que servir vale */
const R=[
 [/ifood|i food|rappi|ze delivery|aiqfome/,'Alimentação','Aplicativos'],
 [/uber|\b99 ?(app|pop|tax|\*)|\b99\*|cabify|indrive|\btaxi\b/,'Transporte','Aplicativo de mobilidade'],
 [/sem parar|veloe|conectcar|move mais|pedagio|autoban|ecovias|ccr |arteris|taggy/,'Transporte','Pedágio'],
 [/\bposto\b|\bshell\b|ipiranga|petrobras|combustiv|gasolina|etanol|auto ?posto|\bale posto/,'Transporte','Combustível'],
 [/\bipva\b|licenciamento|detran/,'Transporte','IPVA'],
 [/metro\b|\bcptm\b|sptrans|bilhete unico|onibus urbano|recarga (bilhete|top)|riocard/,'Transporte','Transporte público'],
 [/oficina|mecanic|\bpneus?\b|auto ?pecas|borracharia|lava ?(rapido|jato)|troca de oleo|revisao do carro/,'Transporte','Manutenção'],
 [/localiza|movida|unidas (rent|loc)|aluguel de carro/,'Transporte','Aluguel'],
 [/seguro (do )?(carro|auto|veicul)|porto seguro auto|azul seguros|tokio marine/,'Transporte','Seguro'],
 [/financiamento (do )?(carro|veicul|auto)|(carro|veiculo) financiado/,'Transporte','Financiamento'],
 [/estacionamento|estapar|\bpark(ing)?\b|zona azul/,'Transporte','Outros'],
 [/credito imobiliario|financiamento (da casa|do apartamento|imobili|habitac)|prestacao (da )?casa/,'Moradia','Crédito Imobiliário'],
 [/condominio|\bcond\b/,'Moradia','Condomínio'],[/\biptu\b/,'Moradia','IPTU'],[/aluguel|imobiliaria|quinto ?andar/,'Moradia','Aluguel'],
 [/energia|\benel\b|\bcpfl\b|cemig|\blight\b|copel|celesc|equatorial|neoenergia|coelba|celpe|elektro|energisa|\bedp\b|conta de luz|\bluz\b/,'Moradia','Energia'],
 [/taxa (de|do) lixo|\blixo\b/,'Moradia','Taxa de Lixo'],
 [/sabesp|copasa|sanepar|cedae|embasa|caesb|corsan|saneago|\bdmae\b|\bsaae\b|casan\b|\bagua\b/,'Moradia','Água'],
 [/comgas|ultragaz|liquigas|supergasbras|copagaz|nacional gas|\bgas\b|botijao/,'Moradia','Gás'],
 [/internet|\bvivo\b|\bclaro\b|\btim\b|\boi\b (fibra|movel|s)|net servicos|fibra|telefonica|desktop s|brisanet/,'Moradia','Internet'],
 [/leroy|telha ?norte|c&c casa|material(is)? de construcao|\bc c casa/,'Moradia','Manutenção'],
 [/jardineiro|jardinagem/,'Moradia','Jardineiro'],[/pedreiro/,'Moradia','Pedreiro'],[/faxina|faxineira|diarista|limpeza/,'Moradia','Faxina/Limpeza'],
 [/petz|cobasi|petlove|pet ?shop|\bracao\b|petisco/,'Pets','Ração'],[/veterinari|\bvet\b/,'Pets','Veterinário'],
 [/drogaria|farmacia|droga ?raia|drogasil|pague menos|panvel|\braia\b|\bdrog|remedio|medicamento|ultrafarma/,'Saúde','Medicamentos'],
 [/unimed|amil\b|sulamerica saude|hapvida|notredame|bradesco saude|convenio|plano de saude|prevent senior/,'Saúde','Convênio médico'],
 [/dentista|odonto|dental/,'Saúde','Dentista'],[/hospital|laborat|exame|fleury|dasa|delboni|hermes pardini/,'Saúde','Procedimentos médicos'],[/consulta|clinica|medic[oa]\b|doutor|psicolog|terapia/,'Saúde','Consultas'],
 [/padaria|panificadora|\bpaes\b|confeitaria/,'Alimentação','Padaria'],[/\bfeira\b|hortifruti|sacolao|quitanda/,'Alimentação','Feira'],
 [/supermercado|mercado(?! ?(livre|pago))|carrefour|pao de acucar|assai|atacadao|atacarejo|\bextra\b|\bdia\b (brasil|super)|sams club|sam s club|makro|\bbig\b|zaffari|angeloni|mercearia|mambo|hirota|oxxo|minuto pa/,'Alimentação','Mercado'],
 [/jantar|pizzaria|\bpizza\b/,'Alimentação','Jantar'],[/almoco|restaurante|self service|churrascaria/,'Alimentação','Almoço'],
 [/lanchonete|mcdonald|burger|\bbk\b|subway|starbucks|\bcafe\b|cafeteria|\bbar\b|sorvete|acougue|habib|outback|lanche/,'Alimentação','Outros'],
 [/hotel|pousada|airbnb|booking|hostel|resort/,'Lazer','Hotel'],[/latam|\bgol\b|azul linhas|decolar|123 ?milhas|passagem aerea|maxmilhas/,'Lazer','Passagem Aérea'],[/clickbus|passagem de onibus|rodoviari|viacao/,'Lazer','Passagem Rodoviária'],
 [/netflix|spotify|disney|hbo|\bmax\b|prime ?video|amazon ?prime|globoplay|youtube|steam|playstation|xbox|nintendo|deezer|paramount|apple\.com|apple com bill/,'Lazer','Hobbies'],
 [/cinema|cinemark|ingresso|teatro|\bshow\b|parque|sympla|eventim|museu|kinoplex/,'Lazer','Passeios'],
 [/papelaria|kalunga|material escolar|materiais escolares/,'Família','Materiais Escolares'],[/escola|colegio|creche|mensalidade escolar/,'Família','Escola'],
 [/academia|smart ?fit|bluefit|natacao|futebol|wellhub|gympass|total ?pass/,'Família','Esportes'],[/curso|udemy|alura|faculdade|universidade|hotmart|duolingo|ingles/,'Família','Cursos'],
 [/apostas?|\bbet|betano|loteria|loterica|sportingbet/,'Pessoais','Apostas com jogos'],
 [/calcado|sapato|\btenis\b|centauro|netshoes|arezzo|havaianas/,'Pessoais','Calçados'],[/renner|riachuelo|\bc&a\b|\bcea\b|\bzara\b|marisa|hering|shein|roupa|pernambucanas/,'Pessoais','Roupas'],
 [/salao|cabeleir|barbearia|barbeiro|manicure|\bunha/,'Pessoais','Gastos com beleza'],[/boticario|natura\b|sephora|perfum|cosmetic|estetica|avon/,'Pessoais','Estética'],[/oculos|otica|relogio|joalheria|vivara/,'Pessoais','Acessórios']];
const RE=[[/1a? ?parc.*13|13.*1a? ?parc|primeira parcela do (13|decimo)/,'1ª parcela 13°'],[/2a? ?parc.*13|13.*2a? ?parc|segunda parcela do (13|decimo)/,'2ª parcela 13°'],[/\bferias\b/,'Férias'],[/bonus|\bplr\b|participacao nos lucros/,'Bônus'],[/salario|folha|proventos|remuneracao|pagto de sal|\bsal\b/,'Salário'],[/\bvendas?\b|vendi/,'Vendas'],[/renda extra|freela|\bbico\b/,'Renda Extra']];
const RI=[[/\bcdb\b|\brdb\b/,'CDB'],[/poupanca|\bpoup\b/,'Poupança'],[/tesouro/,'Tesouro Direto'],[/\bacoes\b|\bacao\b|\bb3\b|corretora/,'Ações']];
const PG=[[/\bpix\b/,'Pix'],[/boleto|pagto? (de )?titulo|pag\w* titulo/,'Boleto'],[/deb(ito)?\.? ?(em )?(aut|conta)|conta em debito/,'Débito em conta'],[/(cartao|compra|no|visa|master) ?(de|no|em|com)? ?debito|\bdebito\b.*cartao|visa electron|maestro|compra deb/,'Cartão de Débito'],[/cartao de credito|no credito|cartao/,'Cartão de Crédito'],[/dinheiro|em especie/,'Dinheiro']];
function codigos(t){const e=[],d=[],s=[],i=[],p=[];for(const l of String(t).split('\n')){const m=l.match(/^(([EDIP])\d+(?:\.\d+)?) [^:]*: (.+)$/);if(m)({E:e,D:/\./.test(m[1])?s:d,I:i,P:p})[m[2]].push({c:m[1],n:sem(m[3])})}return {e,d,s,i,p}}
const acha=(l,n)=>l.find(x=>x.n===sem(n))?.c||'',palavra=(t,n)=>n.length>2&&new RegExp('(^|[^a-z0-9])'+n.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&')+'([^a-z0-9]|$)').test(t);
/* nome igual ao de uma premissa da pessoa vale mais que as palavras conhecidas; nomes repetidos em duas categorias, como Outros, não contam */
function sugere(txt,t,k){const x=sem(txt).replace(/[*_]/g,m=>m==='*'?'*':' '),o={c:'',s:'',p:''};
 if(t==='e'){o.c=k.e.find(y=>y.n!=='outros'&&palavra(x,y.n))?.c||acha(k.e,RE.find(r=>r[0].test(x))?.[1]||'\0');return o}
 if(t==='i'){o.c=k.i.find(y=>palavra(x,y.n))?.c||acha(k.i,RI.find(r=>r[0].test(x))?.[1]||'\0');return o}
 o.p=acha(k.p,PG.find(r=>r[0].test(x))?.[1]||'\0')||k.p.find(y=>palavra(x,y.n))?.c||'';
 const sub=k.s.filter(y=>y.n!=='outros'&&palavra(x,y.n)&&k.s.filter(z=>z.n===y.n).length===1),cat=k.d.find(y=>palavra(x,y.n));
 const r=R.find(r=>r[0].test(x)&&acha(k.d,r[1]));
 if(cat){o.c=cat.c;const y=k.s.find(z=>z.c.startsWith(cat.c+'.')&&z.n!=='outros'&&palavra(x,z.n));if(y)o.s=y.c;else if(r&&acha(k.d,r[1])===cat.c)o.s=k.s.find(z=>z.c.startsWith(cat.c+'.')&&z.n===sem(r[2]))?.c||'';return o}
 if(sub.length===1&&!(r&&/combustivel|manutencao/.test(sub[0].n))){o.s=sub[0].c;o.c=o.s.split('.')[0];return o}
 if(r){o.c=acha(k.d,r[1]);o.s=k.s.find(z=>z.c.startsWith(o.c+'.')&&z.n===sem(r[2]))?.c||''}
 return o}

/* VALORES E DIAS */
const VAL=/(?:([-+\u2212(])\s*)?(?:R\$\s?)?([-+\u2212]\s?)?(?<![\d.,\/])(\d{1,3}(?:\.\d{3})+,\d{2}|\d{1,3}(?:,\d{3})+\.\d{2}|\d+[.,]\d{2})(?![\d\/]|[.,]\d)(\))?(?:\s?([-\u2212])(?!\s?[\dR])|\s?([DC])(?![\wÀ-ú*]))?/g;
const cent=t=>{const m=String(t).match(/^(.*?)(?:[.,](\d{1,2}))?$/);return +(m[1].replace(/\D/g,'')||0)+ +((m[2]||'').padEnd(2,'0'))/100};
const valores=s=>[...s.matchAll(VAL)].map(m=>({v:cent(m[3]),q:m[1]==='('&&m[4]||/[-\u2212]/.test((m[1]||'')+(m[2]||'')+(m[5]||''))||m[6]==='D'?-1:/\+/.test((m[1]||'')+(m[2]||''))||m[6]==='C'?1:0,i:m.index,f:m.index+m[0].length}));
/* dia no começo da linha: {d,m,a,f}; a=0 quando o ano não está escrito */
const D1=[[/^(\d{4})-(\d\d)-(\d\d)(?:T[\d:.Z]*)?/,m=>[+m[3],+m[2],+m[1]]],[/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})(?!\d)/,m=>[+m[1],+m[2],ano4(+m[3])]],[/^(\d{1,2})[\/](\d{1,2})(?![\d\/,.])/,m=>[+m[1],+m[2],0]],[new RegExp('^(\\d{1,2})(?:º|°)?[\\s\\/-]*(?:de\\s+)?('+NM+')\\b\\.?(?:[\\s\\/-]*(?:de\\s+)?(\\d{4}|\\d{2}(?=\\s|$))(?![\\d,.:]))?','i'),m=>[+m[1],MES[m[2].slice(0,3).toLowerCase()],m[3]?ano4(+m[3]):0]]];
const semI=t=>String(t).replace(/[çÇ]/g,'c');
function dia(s){for(const [r,f] of D1){const m=semI(s).match(r);if(!m)continue;const [d,x,a]=f(m);if(d>0&&d<32&&x>0&&x<13)return {d,m:x,a,f:m[0].length}}return null}
/* fim do período do documento, para as datas sem ano */
function periodo(ls,hoje){const t=semI(sem(ls.slice(0,60).join('\n'))),v=t.match(/vencimento[^\d\n]{0,40}(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})/)||t.match(/vencimento[^\d]{0,40}(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})/);if(v)return new Date(ano4(+v[3]),v[2]-1,+v[1]);
 const l=[...t.matchAll(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/g)].map(m=>new Date(+m[3],m[2]-1,+m[1])),k=[...t.matchAll(new RegExp('('+NM+')[\\s\\/]*(?:de\\s+)?(20\\d\\d)','g'))].map(m=>new Date(+m[2],MES[m[1].slice(0,3)],0)),q=[...l,...k].filter(d=>!isNaN(d)&&Math.abs(d-hoje)<40*365*864e5);
 return q.length?new Date(Math.max(...q)):hoje}
const comAno=(x,fim)=>{let a=x.a;if(!a){a=fim.getFullYear();if(new Date(a,x.m-1,x.d)-fim>32*864e5)a--}return certa(a,x.m,x.d)};
const FORA=/\bsaldo\b|^\W*(sub ?)?total\b(?! ?pass)|total (de|da|do|geral|a pagar|desta)|^\W*limite|limite (de|disp|total|credito)|^\W*(data de )?vencimento|^\W*periodo|pagamento minimo|^\W*emissao|melhor dia|proximas? faturas?|parcelas futuras|encargos|\bcnpj\b.*\bagencia\b/;
const ENT=/recebid|recebimento|\bcredito\b(?! imob)|^cred\b|\bcred\b|salario|deposito|estorno|reembolso|rendimento|\brend\b|resgate|proventos|devolu|cashback|\bvenda/,SAI=/enviad|\bcompra\b|\bsaque|tarifa|\bdeb\b|\bdebito\b|\bpagto|pagamento/,INV=/aplicacao|\baplic\b|\bcdb\b|\brdb\b|poupanca|tesouro direto|compra de acoes/,PAGF=/pagamento (recebido|efetuado|de fatura|on ?line|em|fatura)|pagto|obrigado pelo pagamento|^\W*pagamento\W*$/;

/* ARQUIVO */
const partes=(s,sep)=>{if(sep==='|')return s.split(' | ').map(x=>x.trim());const o=[];let a='',q=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){a+=c;i++}else q=!q}else if(c===sep&&!q){o.push(a.trim());a=''}else a+=c}o.push(a.trim());return o};
const CAB=[['d',/^(data|date|dt)\b|data (da|do|de)? ?(compra|lanc|mov|transa)/],['x',/saldo|balance/],['b',/debito|saida|\bdeb\b/],['r',/credito|entrada|\bcred\b/],['v',/valor|amount|quantia|montante/],['t',/^(tipo|natureza|d\/c|c\/d|dc)\b/],['n',/descri|historico|lancamento|title|titulo|estabelecimento|detalhe|memo|movimentac|favorecido|transacao/]];
const cabeca=p=>{const c={};p.forEach((x,i)=>{const y=sem(x);if(!y||y.length>40||/\d{3}/.test(y))return;const k=CAB.find(([,r])=>r.test(y))?.[0];if(k&&(c[k]===undefined))c[k]=i});return c.d!==undefined&&(c.v!==undefined||c.b!==undefined||c.r!==undefined)?c:null};
/* número de uma célula: com vírgula, com ponto ou inteiro */
function num(t){const s=String(t??'').trim(),m=s.match(/^\(?\s*([-+\u2212])?\s*(?:R\$)?\s*([-+\u2212])?\s*(\d[\d.,]*)\s*([-\u2212])?\s*([DC])?\s*\)?$/i);if(!m)return null;let v;const n=m[3];
 if(/^\d{1,3}(\.\d{3})+$/.test(n))v=+n.replace(/\./g,'');else if(/[.,]\d{1,2}$/.test(n))v=cent(n);else if(/^\d+$/.test(n))v=+n;else if(/^\d+\.\d+$/.test(n))v=Math.round(+n*100)/100;else if(/^\d{1,3}(,\d{3})+$/.test(n))v=+n.replace(/,/g,'');else return null;
 const neg=/^\(/.test(s)||/[-\u2212]/.test((m[1]||'')+(m[2]||'')+(m[4]||''))||/d/i.test(m[5]||'');return {v,q:neg?-1:/\+/.test((m[1]||'')+(m[2]||''))||/c/i.test(m[5]||'')?1:0}}
function tabela(ls,fim){let sep='';for(const c of ['|',';','\t',',']){const n=ls.filter(s=>partes(s,c).length>2).length;if(n>=Math.max(1,ls.length*.4)&&(c!==','||ls.some(s=>cabeca(partes(s,c))))){sep=c;break}}if(!sep)return null;
 let c=null,fat=false,seq='';const o=[];
 for(let i=0;i<ls.length;i++){const p=partes(ls[i],sep),h=cabeca(p);if(h){c=h;const y=sem(ls[i]);fat=/\btitle\b.*\bamount\b|estabelecimento|portador|parcela|cartao/.test(y)||/fatura/.test(sem(ls.slice(0,i).join(' ')));continue}if(p.length<2)continue;
  let k=c;if(!k){const d=p.findIndex(x=>{const y=dia(x);return y&&y.f>=x.trim().length-9});if(d<0)continue;const v=p.map((x,j)=>j!==d&&!dia(x)&&num(x)?j:-1).filter(j=>j>=0);if(!v.length)continue;k={d,v:v.length>1&&v.at(-1)===p.length-1?v.at(-2):v[0],n:p.map((x,j)=>j===d||num(x)?-1:x.length).reduce((a,x,j,l)=>x>l[a]?j:a,0)}}
  const x=dia(p[k.d]||'');let v=null;if(k.v!==undefined&&(v=num(p[k.v]))){const t=sem(p[k.t]??'');if(!v.q&&/^(d|deb|debito|saida|despesa)\b/.test(t))v.q=-1;else if(!v.q&&/^(c|cred|credito|entrada|receita)\b/.test(t))v.q=1}
  else{const b=num(p[k.b]),r=num(p[k.r]);if(b?.v)v={v:b.v,q:-1};else if(r?.v)v={v:r.v,q:1}}
  if(!x||!v||!v.v)continue;let n=k.n!==undefined?p[k.n]:'';if(!n)n=p.filter((y,j)=>![k.d,k.v,k.b,k.r,k.x,k.t].includes(j)&&/[a-zà-ú]/i.test(y)).join(' ');if(!n&&k.t!==undefined)n=p[k.t];
  o.push({l:i+1,d:comAno(x,fim),v:v.v,q:v.q,n:limpa(n),fat,i:0})}
 return o.length?o:null}
function texto(ls,fim){const topo=sem(ls.slice(0,60).join('\n')),fat=/fatura|pagamento minimo|limite de credito/.test(topo)&&!/extrato (de|da) conta|conta corrente/.test(topo),o=[];let dh=null,sec=0,saldo=null,falta=null;
 const cor=ls.filter(s=>{const d=dia(s.trim());return d&&!s.trim().slice(d.f).replace(/total.*$/i,'').trim()}).length>1||ls.filter(s=>{const d=dia(s.trim());return d&&/^\s*(total|saldo)/i.test(s.trim().slice(d.f))}).length>0;
 for(let i=0;i<ls.length;i++){const s=ls[i].trim();let x=dia(s),r=x?s.slice(x.f).trim():s;const d2=x&&dia(r);if(d2&&d2.f<r.length&&/^\d{1,2}[\/]\d{1,2}/.test(r)&&!/^\d{1,2}[\/]\d{1,2}\s*$/.test(r))r=r.slice(d2.f).trim();
  if(!x){const m=s.match(/(?<!\d)(\d{1,2}\/\d{1,2}\/\d{4})(?!\d)/);if(m&&valores(s).length){x=dia(m[1]);r=s.replace(m[1],' ')}}
  const vs=valores(r),y=sem(r);
  if(/total de entradas|^entradas\b|creditos do periodo/.test(y)&&(cor||!vs.length))sec=1;else if(/total de saidas|^saidas\b|debitos do periodo/.test(y)&&(cor||!vs.length))sec=-1;
  if(x&&(!r||/^(total|saldo)/.test(y)))dh=x;
  if(FORA.test(y)){if(/saldo/.test(y)&&vs.length)saldo=vs.at(-1).v*(vs.at(-1).q||1);falta=null;continue}
  if(!vs.length){if(x&&/[a-zà-ú]{3}/i.test(r))falta={x,n:r,i};else if(x)falta={x,n:'',i};else if(falta&&i-falta.i<3&&/[a-zà-ú]{3}/i.test(r))falta.n=limpa(falta.n+' '+r);continue}
  let n=r.slice(0,vs[0].i),dd=x;
  if(!dd&&falta&&i-falta.i<4){dd=falta.x;n=falta.n+' '+n}else if(!dd&&cor&&dh)dd=dh;falta=null;if(!dd)continue;
  n=limpa(n+' '+(vs.length===1?r.slice(vs[0].f):'')).replace(/^[;,|\s-]+|[;,|\s-]+$/g,'').replace(/\s*R\$$/,'');
  const v=fat?vs.at(-1):vs[0];let q=v.q;if(!fat&&vs.length>1){const z=vs.at(-1),nv=z.v*(z.q||1);if(!q&&saldo!==null){if(Math.abs(saldo+v.v-nv)<.011)q=1;else if(Math.abs(saldo-v.v-nv)<.011)q=-1}saldo=nv}
  else if(!fat&&saldo!==null&&q)saldo=Math.round((saldo+q*v.v)*100)/100;
  if(!v.v||!/[a-zà-ú]/i.test(n))continue;o.push({l:i+1,d:comAno(dd,fim),v:v.v,q,n,fat,sec})}
 return o}
function arquivo(ls,cod,hoje=new Date()){const fim=periodo(ls,hoje),k=codigos(cod),o=(tabela(ls,fim)||texto(ls,fim)).filter(x=>!FORA.test(sem(x.n))),marca=o.some(x=>x.q<0),out=[];
 for(const x of o){const y=sem(x.n);let t;
  if(x.fat){if(PAGF.test(y)&&(x.q<0||/recebido|efetuado|obrigado|pagto/.test(y)))continue;t=x.q<0||/estorno|devolu/.test(y)?'e':'d'}
  else if(x.q<0)t='d';else if(!x.q&&SAI.test(y)&&!ENT.test(y))t='d';else if(x.q>0||marca)t='e';else if(x.sec)t=x.sec>0?'e':'d';else t=ENT.test(y)?'e':'d';
  if(t==='d'&&!x.fat&&INV.test(y)&&!/resgate/.test(y))t='i';
  const g=sugere(x.n,t,k);if(x.fat&&t==='d')g.p=acha(k.p,'Cartão de Crédito');out.push({l:x.l,t,v:x.v,d:x.d,n:x.n,x:1,...g})}
 return out}

/* FRASE falada ou escrita */
const NU={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,quatorze:14,catorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100,cento:100,duzentos:200,trezentos:300,quatrocentos:400,quinhentos:500,seiscentos:600,setecentos:700,oitocentos:800,novecentos:900};
/* números por extenso viram algarismos; "um" e "uma" sozinhos ficam como estão */
function algar(t){const w=t.split(/(\s+)/),o=[],nn=x=>sem(x||'').replace(/[.,;!?]+$/,'');let i=0;while(i<w.length){let j=i,tot=0,par=0,n=0,fim=i,pt='';
  while(j<w.length){const x=nn(w[j]),p=(w[j].match(/[.,;!?]+$/)||[''])[0];if(x in NU){if(n&&NU[x]>=(par%100||par%1000||1e9)&&par)break;par+=NU[x];n++}else if(x==='mil'&&(n||j===i)){tot+=(par||1)*1000;par=0;n++}else if(x==='e'&&n&&nn(w[j+2]) in NU&&NU[nn(w[j+2])]<(par%100===0&&par?100:par%10===0&&par?10:par?0:1000)){j+=2;continue}else break;fim=j;pt=p;j+=2;if(p)break}
  if(n&&!(fim===i&&/^uma?$/.test(nn(w[i])))&&!(fim===i&&nn(w[i])==='mil'&&/\d$/.test(o.at(-2)||''))){o.push(String(tot+par)+pt);i=fim+1}else{o.push(w[i]);i++}}
 return o.join('')}
const VB='pag(?:uei|ar|amos)|gast(?:ei|amos)|compr(?:ei|amos)|receb(?:i|er|emos)|ganh(?:ei|amos)|investi(?:mos)?|apliquei|guardei|depositei|vend(?:i|emos)|entrou|caiu|coloquei|abasteci|transferi';
const QT='(?:R\\$\\s*)?\\d[\\d.]*(?:,\\d{1,2})?(?:\\s*mil(?:\\s+e\\s+\\d{1,3}(?!\\d|\\s*(?:de\\s+)?(?:'+NM+')\\b))?)?(?:\\s*(?:reais|real|conto[s]?|pila[s]?)\\b(?:\\s+e\\s+\\d{1,2}(?:\\s+centavos)?(?=\\D|$))?)?';
function quantia(m){let s=sem(m).replace(/r\$\s*/,''),c=0;const k=s.match(/(reais|real|contos?|pilas?)\s+e\s+(\d{1,2})/);if(k)c=+k[2]/100;s=s.replace(/\s*(reais|real|contos?|pilas?).*$/,'');const mil=s.match(/^([\d.,]+)\s*mil(?:\s+e\s+(\d{1,3}))?/);let v;if(mil)v=cent2(mil[1])*1000+ +(mil[2]||0);else v=cent2(s);return Math.round((v+c)*100)/100}
const cent2=t=>/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)?+t.replace(/\./g,'').replace(',','.'):+String(t).replace(',','.')||0;
function quando(s,hoje){const t=semI(sem(s)),iso=d=>certa(d.getFullYear(),d.getMonth()+1,d.getDate()),mais=n=>{const d=new Date(hoje);d.setDate(d.getDate()+n);return iso(d)};let m;
 if(m=t.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d,])/))return {d:certa(m[3]?ano4(+m[3]):hoje.getFullYear(),+m[2],+m[1]),m:m[0]};
 if(m=t.match(new RegExp('(?:dia\\s+)?(\\d{1,2}|primeiro)(?:º|°|o)?\\s+(?:de\\s+)?('+NM+')\\b(?:\\s+(?:de\\s+)?(20\\d\\d))?')))return {d:certa(m[3]?+m[3]:hoje.getFullYear(),MES[m[2].slice(0,3)],m[1]==='primeiro'?1:+m[1]),m:m[0]};
 if(m=t.match(/\bdia\s+(\d{1,2}|primeiro)\b(?:\s+(?:do|deste|desse)\s+(?:proximo\s+)?mes(?:\s+(que vem|passado))?)?/)){const k=/proximo|que vem/.test(m[0])?1:/passado/.test(m[0])?-1:0,x=new Date(hoje.getFullYear(),hoje.getMonth()+k,1);return {d:certa(x.getFullYear(),x.getMonth()+1,m[1]==='primeiro'?1:+m[1]),m:m[0]}}
 if(m=t.match(/\bante ?ontem\b/))return {d:mais(-2),m:m[0]};if(m=t.match(/\bontem\b/))return {d:mais(-1),m:m[0]};if(m=t.match(/\bamanha\b/))return {d:mais(1),m:m[0]};if(m=t.match(/\bhoje\b/))return {d:mais(0),m:m[0]};return {d:'',m:''}}
function frase(txt,cod,hoje=new Date()){const k=codigos(cod),out=[];let T=algar(limpa(txt.replace(/\n+/g,'. ')));
 /* corta antes de cada verbo e entre dois valores */
 let ps=T.split(new RegExp('(?:[.;!?]\\s+|,?\\s+e\\s+(?:tamb[eé]m\\s+)?(?:eu\\s+)?|,\\s*(?:eu\\s+)?|\\s+)(?=(?:'+VB+')\\b)|[.;!?]\\s+','i')).map(limpa).filter(Boolean);
 /* valores de verdade: não é dia, ano, mês, parcela nem hora */
 const QR=new RegExp('(?<![\\d\\/,.])'+QT+'(?![\\d\\/]|,\\d)','gi'),vals=s=>[...s.matchAll(QR)].filter(m=>{const a=sem(s.slice(0,m.index)),b=semI(sem(s.slice(m.index+m[0].length)));const r=/r\$|reais|real|conto|pila|mil|,\d/i.test(m[0]);if(!r&&(/\b(dia|dias)\s*$/.test(a)||/\/$/.test(a)))return false;if(!r&&new RegExp('^\\s*(º|°)?\\s*(de\\s+)?('+NM+')\\b').test(b))return false;if(/^\s*(x\b|vezes|parcelas|meses|dias|horas|h\b|a parcela|kg|litros?|anos?\b)/.test(b))return false;if(!r&&/^20\d\d$/.test(m[0].trim())&&/\b(de|em)\s*$/.test(a))return false;return quantia(m[0])>0});
 const q=[];let ver='';for(const s of ps){const v=vals(s),mv=s.match(new RegExp('^(?:eu\\s+)?('+VB+')\\b','i'));if(mv)ver=mv[1];if(v.length<2){q.push([s,ver]);continue}
  /* "50 de mercado, 30 de farmácia": cada valor leva o texto até o próximo; "mercado 50, farmácia 30": o texto vem antes */
  const c=s.split(/,\s*|\s+e\s+(?=\D*\d)|\s+mais\s+(?=\d)/);let a='';for(const y of c){const w=a?a+', '+y:y;if(vals(w).length>1&&a){q.push([a,ver]);a=y}else a=w}if(a)q.push([a,ver])}
 let diaP='';
 for(const [s,vb] of q){const vs=vals(s);if(!vs.length){const w=quando(s,hoje);if(w.d&&out.length&&!out.at(-1).d)out.at(-1).d=w.d;const pp=sugere(s,'d',k).p;if(pp&&out.length&&out.at(-1).t==='d'&&!out.at(-1).p)out.at(-1).p=pp;continue}
  const V=vs[0],v=quantia(V[0]),y=sem(s),w=quando(s,hoje);let resto=s.slice(0,V.index)+' '+s.slice(V.index+V[0].length);
  const t=/^(receb|ganh|vend|entrou|caiu)/i.test(vb)||!vb&&/\b(salario|bonus|recebimento)\b/.test(y)?'e':/^(investi|apliquei|guardei)/i.test(vb)||/\b(cdb|poupanca|tesouro|acoes)\b/.test(y)&&!/^pag/i.test(vb)?'i':'d',g=sugere(/^abasteci/i.test(vb)?s+' combustivel':/^vend/i.test(vb)?s+' vendas':s,t,k);
  const par=y.match(/(\d{1,2})\s*(?:x\b|vezes|parcelas)/),mes=y.match(/(?:por|durante|proximos)\s+(\d{1,2})\s+meses/),nn=Math.min(60,+(par||mes||[0,1])[1]||1);
  /* descrição: o que sobra sem verbo, valor, dia e forma de pagamento */
  let n=' '+resto+' ';const tira=r=>{n=n.replace(r,' ')};if(w.m){const j=semI(sem(n)).indexOf(w.m);if(j>=0&&sem(n).length===n.length)n=n.slice(0,j)+' '+n.slice(j+w.m.length)}
  tira(new RegExp('\\b(eu|meu|minha|meus|minhas|um|uma|'+VB+')(?=\\s|,|$)','gi'));tira(/\d{1,2}\s*(x|vezes|parcelas)(?=\s|,|$)(\s+de)?/i);tira(/(por|durante|pelos pr[oó]ximos)\s+\d{1,2}\s+meses/i);tira(/com\s+vencimento(\s+(no|em|para))?|vencendo|que vence|venc[ei]mento/gi);tira(/\s(n[oa]s?|em|com|pelo|via|de)?\s*(pix|boleto|dinheiro|cart[aã]o( de (cr[eé]dito|d[eé]bito))?|d[eé]bito( em conta| autom[aá]tico)?|cr[eé]dito)(?=\s|,|$)/gi);
  for(let i=0;i<4;i++)n=limpa(n).replace(/^(?:[,;.\s]+|(?:de|da|do|das|dos|com|n[oa]s?|em|para|pr[ao]|por|e|a|o|as|os|dia|foi|deu)\s+)+/i,'').replace(/(?:[,;.\s]+|\s+(?:de|da|do|com|n[oa]|em|para|por|e|a|o|dia))+$/i,'');if(/^(de|da|do|no|na|em|com|e|a|o)$/i.test(n))n='';n=n.slice(0,80);
  if(!n&&/^abasteci/i.test(vb))n='combustível';
  const b={l:1,t,v,d:w.d,n:n?n[0].toUpperCase()+n.slice(1):'',...g};for(let i=0;i<nn;i++){let d=b.d;if(d&&i){const [A,M,D]=d.split('-').map(Number),u=new Date(A,M+i,0).getDate(),x=new Date(A,M-1+i,Math.min(D,u));d=certa(x.getFullYear(),x.getMonth()+1,x.getDate())}out.push({...b,d})}}
 return out}
raiz.LEITOR={arquivo,frase,algar}})(typeof window==='undefined'?globalThis:window);
