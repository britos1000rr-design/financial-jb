/* TELA: carrega os arquivos, chama o motor e desenha. Texto vindo dos extratos entra sempre como texto, nunca como HTML. */
(() => {
'use strict';
const $ = i => document.getElementById(i), M = MOTOR, local = location.protocol.startsWith('http'), POR = 50, GUARDA = 'painel-nao-contar';
const cria = (t, c, ...f) => { const e = document.createElement(t); if (c) e.className = c; e.append(...f.filter(x => x !== null && x !== undefined)); return e; };
const linha = (cel, c) => cria('tr', c, ...cel.map(x => x instanceof Node && x.nodeName === 'TD' ? x : cria('td', '', x))), num = (t, c = '') => cria('td', 'n ' + c, t);
const NM = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], mesTxt = m => `${NM[+m.slice(5) - 1]}/${m.slice(2, 4)}`;
const pct = v => v === null ? '–' : (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%', curto = v => (v / 100).toLocaleString('pt-BR', { notation: Math.abs(v) >= 1e6 ? 'compact' : 'standard', maximumFractionDigits: Math.abs(v) >= 1e6 ? 1 : 0 });
const TIPO = { receita: 'Receita', despesa: 'Despesa', investimento: 'Investimento', transferencia: 'Transferência interna', futuro: 'Data futura' };
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let pasta = [], soltos = [], regras = null, erroRegras = '', R = null, exemplo = false, pag = 0, ordem = ['data', -1], gM = null, gC = null, fora = new Set();
try { fora = new Set(JSON.parse(localStorage.getItem(GUARDA) || '[]')); } catch { /* sem armazenamento: vale só nesta visita */ }

/* ---------- arquivos ---------- */
const lerRegras = t => { try { const j = JSON.parse(t); if (!j || typeof j.categorias !== 'object') throw 0; regras = j; erroRegras = ''; } catch { erroRegras = 'regras.json não está no formato esperado e foi ignorado'; } };
async function baixa(base) {
  const r = await fetch(base, { cache: 'no-store' }); if (!r.ok) throw new Error('lista'); const o = [];
  for (const nome of await r.json()) { const a = await fetch(base + nome.split('/').map(encodeURIComponent).join('/'), { cache: 'no-store' }); if (!a.ok) throw new Error(nome); if (nome === 'regras.json') lerRegras(await a.text()); else o.push({ nome, bytes: await a.arrayBuffer() }); }
  return o; }
async function daPasta() { if (!local) return calcula(); $('recarregar').disabled = true;
  try { regras = null; erroRegras = ''; pasta = await baixa('/dados/'); exemplo = false; calcula(); } catch { $('origem').textContent = 'Não foi possível ler a pasta de dados. O servidor ainda está rodando?'; if (!R) $('vazio').hidden = false; }
  $('recarregar').disabled = false; }
async function recebe(fs) { for (const f of fs) { if (/\.json$/i.test(f.name)) { lerRegras(await f.text()); continue; } soltos = soltos.filter(x => x.nome !== f.name); soltos.push({ nome: f.name, bytes: await f.arrayBuffer() }); }
  if (exemplo) { pasta = []; exemplo = false; } calcula(); }

function calcula() {
  const arqs = [...pasta, ...soltos.map(s => pasta.some(p => p.nome === s.nome) ? { ...s, nome: s.nome.replace(/(\.\w+)$/, ' (aberto)$1') } : s)];
  $('ficticio').hidden = !exemplo; $('vazio').hidden = arqs.length > 0; $('exemplo').hidden = !local; $('recarregar').hidden = !local;
  if (!arqs.length) { R = null; $('painel').hidden = true; $('origem').textContent = erroRegras || 'Sem dados'; return; }
  R = M.processar(arqs, { LEITOR, XLSX, hoje: hoje(), regras, excluidos: fora }); if (erroRegras) R.avisos.unshift({ nivel: 'erro', titulo: erroRegras, itens: [] });
  $('origem').textContent = `${arqs.length} arquivo(s), ${R.mov.length} lançamentos, ${R.contas.length} conta(s)`; $('painel').hidden = false;
  opcoes($('conta'), [['', 'Todas as contas'], ...R.contas.map(c => [c, c])]); meses(); desenha(); }

function opcoes(s, l, padrao = '') { const a = s.value; s.replaceChildren(...l.map(([v, t]) => { const o = cria('option', '', t); o.value = v; return o; })); s.value = l.some(([v]) => v === a) ? a : padrao; }
const contas = () => $('conta').value ? [$('conta').value] : [];
const incompleto = m => R.situacao(m, contas()).length > 0;
function meses() { const t = R.meses.some(m => !incompleto(m)); opcoes($('mes'), [...(t ? [['', 'Meses completos']] : []), ['tudo', 'Todos os meses'], ...[...R.meses].reverse().map(m => [m, mesTxt(m) + (incompleto(m) ? ' (incompleto)' : '')])], t ? '' : 'tudo'); }

/* ---------- desenho ---------- */
const daConta = () => { const c = $('conta').value; return c ? R.mov.filter(x => x.conta === c) : R.mov; };
function recorte() { const m = $('mes').value, l = daConta(); if (m === 'tudo') return l; if (m) return l.filter(x => x.mes === m); const ok = new Set(R.meses.filter(x => !incompleto(x))); return l.filter(x => ok.has(x.mes)); }
function desenha() { if (!R) return; const l = recorte(); indicadores(l); qualidade(); evolucao(); categorias(l); recorrentes(); const cs = [...new Set(l.map(x => x.cat))].sort((a, b) => a.localeCompare(b)); opcoes($('categoria'), [['', 'Todas'], ...cs.map(c => [c, c])]); pag = 0; tabela(); }

function indicadores(l) {
  const k = M.kpis(l), m = $('mes').value, um = /^\d/.test(m), n = m === 'tudo' ? R.meses.length : R.meses.filter(x => !incompleto(x)).length, ant = um ? M.maisMes(m, -1) : '', a = ant && R.meses.includes(ant) && !incompleto(ant) && !incompleto(m) ? M.kpis(daConta().filter(x => x.mes === ant)) : null;
  const nota = c => um ? a ? `${k[c] >= a[c] ? '+' : '−'}${M.reais(Math.abs(k[c] - a[c]))} em relação a ${mesTxt(ant)}` : 'Sem mês anterior completo para comparar' : `Média de ${M.reais(Math.round(k[c] / Math.max(1, n)))} por mês`;
  const c = (t, v, s) => cria('div', 'cartao kpi', cria('span', '', t), cria('b', '', v), cria('small', '', s));
  $('kpis').replaceChildren(c('Receitas', M.reais(k.receitas), nota('receitas')), c('Despesas', M.reais(k.despesas), nota('despesas')), c('Saldo líquido', M.reais(k.saldo), k.investido ? `${M.reais(k.investido)} foram para investimentos` : nota('saldo')), c('Taxa de poupança', pct(k.taxa), k.taxa === null ? 'Sem receitas no período' : 'Saldo dividido pelas receitas'));
  const inc = R.meses.filter(incompleto); $('situacao').textContent = um ? R.situacao(m, contas()).length ? `Mês incompleto: ${R.situacao(m, contas()).join('; ')}.` : 'Mês completo.' : m === 'tudo' ? inc.length ? `Inclui ${inc.length} mês(es) incompleto(s): os totais e as médias podem estar distorcidos.` : 'Todos os meses estão completos.' : `${n} mês(es) completo(s)${inc.length ? `. Fora dos totais: ${inc.map(mesTxt).join(', ')}.` : '.'}`; }

const NIVEL = { erro: 'Erro', atencao: 'Conferir', corrigido: 'Corrigido', info: 'Informação' };
function qualidade() { const n = k => R.avisos.filter(a => a.nivel === k).length; $('q-resumo').textContent = `${n('erro')} erro(s), ${n('atencao')} ponto(s) para conferir e ${n('corrigido')} correção(ões) automática(s) antes dos cálculos.`;
  const abertos = new Set([...$('qualidade').querySelectorAll('details[open]')].map(d => d.dataset.t));
  const infos = R.avisos.filter(a => a.nivel === 'info'), lista = [...R.avisos.filter(a => a.nivel !== 'info'), ...(infos.length ? [{ nivel: 'info', tipo: 'info', titulo: 'Arquivos lidos, saldos conferidos e despesas sem categoria', itens: infos.flatMap(a => [a.titulo, ...a.itens]) }] : [])];
  $('qualidade').replaceChildren(...lista.map(a => { const t = [cria('span', 'selo ' + a.nivel, NIVEL[a.nivel]), a.titulo]; if (!a.itens.length) { const d = cria('details', '', cria('summary', '', ...t), cria('ul', '', cria('li', '', 'Sem detalhes adicionais.'))); return d; }
    const d = cria('details', '', cria('summary', '', ...t), cria('ul', '', ...a.itens.map((x, i) => { const li = cria('li', '', x), mv = a.mov?.[i]; if (mv) { const b = cria('button', '', mv.excluido ? 'Voltar a contar' : 'Não contar'); b.type = 'button'; b.onclick = () => alterna(mv); li.append(b); } return li; }))); d.dataset.t = a.tipo || ''; if (a.mov && abertos.has(a.tipo)) d.open = true; return d; })); }
function alterna(x) { fora.has(x.id2) ? fora.delete(x.id2) : fora.add(x.id2); try { localStorage.setItem(GUARDA, JSON.stringify([...fora])); } catch { /* vale só nesta visita */ } calcula(); }

const cor = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
Chart.defaults.font.family = 'system-ui,-apple-system,"Segoe UI",sans-serif'; Chart.defaults.animation.duration = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 250;
const balao = () => ({ backgroundColor: cor('--tinta'), titleColor: cor('--sup'), bodyColor: cor('--sup'), footerColor: cor('--sup'), padding: 10, boxWidth: 10, boxHeight: 3 });
const rotulos = { id: 'rotulos', afterDatasetsDraw(g) { const c = g.ctx; c.save(); c.fillStyle = cor('--tinta'); c.font = '12px system-ui,sans-serif'; c.textBaseline = 'middle'; g.getDatasetMeta(0).data.forEach((b, i) => c.fillText(curto(g.data.datasets[0].cent[i]), Math.max(b.x, b.base) + 6, b.y)); c.restore(); } };

function evolucao() {
  const l = daConta(), sel = $('mes').value, d = R.meses.map(m => ({ m, ...M.kpis(l.filter(x => x.mes === m)), inc: incompleto(m) })), fraco = (c, x) => x.inc || /^\d/.test(sel) && sel !== x.m ? c + '66' : c;
  $('g-nota').textContent = d.some(x => x.inc) ? 'Em reais. Barras claras com * são meses incompletos.' : 'Em reais.';
  const serie = (n, k, c) => ({ label: n, data: d.map(x => x[k] / 100), backgroundColor: d.map(x => fraco(cor(c), x)), borderRadius: 4, maxBarThickness: 24, categoryPercentage: .7, barPercentage: .92 });
  gM?.destroy(); gM = new Chart($('g-mes'), { type: 'bar', data: { labels: d.map(x => mesTxt(x.m) + (x.inc ? '*' : '')), datasets: [serie('Entradas', 'receitas', '--entra'), serie('Saídas', 'despesas', '--sai')] }, options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
    onClick: (e, el) => { if (el[0]) { const m = d[el[0].index].m; $('mes').value = $('mes').value === m ? ($('mes').options[0].value) : m; desenha(); } },
    scales: { x: { grid: { display: false }, border: { color: cor('--eixo') }, ticks: { color: cor('--tinta2') } }, y: { beginAtZero: true, border: { display: false }, grid: { color: cor('--grade') }, ticks: { color: cor('--tinta2'), maxTicksLimit: 6, callback: v => v.toLocaleString('pt-BR') } } },
    plugins: { legend: { align: 'start', labels: { color: cor('--tinta2'), boxWidth: 12, boxHeight: 12, generateLabels: g => g.data.datasets.map((s, i) => ({ text: s.label, fillStyle: cor(i ? '--sai' : '--entra'), strokeStyle: 'transparent', fontColor: cor('--tinta2'), hidden: !g.isDatasetVisible(i), datasetIndex: i })) } },
      tooltip: { ...balao(), callbacks: { label: c => ` ${M.reais(Math.round(c.parsed.y * 100))}  ${c.dataset.label}`, labelColor: c => ({ backgroundColor: cor(c.datasetIndex ? '--sai' : '--entra'), borderColor: 'transparent' }), footer: i => `Saldo: ${M.reais(d[i[0].dataIndex].saldo)}` } } } } });
  $('t-mes').replaceChildren(...d.map(x => linha([mesTxt(x.m), num(M.reais(x.receitas)), num(M.reais(x.despesas)), num(M.reais(x.saldo), x.saldo < 0 ? 'ruim' : 'bom'), num(pct(x.taxa)), num(M.reais(x.investido)), x.inc ? 'Incompleto' : 'Completo']))); }

function categorias(l) {
  const t = M.porCategoria(l), total = t.reduce((a, x) => a + x.valor, 0), v = t.filter(x => x.valor > 0), g = v.length > 10 ? [...v.slice(0, 9), { nome: 'Demais categorias', valor: v.slice(9).reduce((a, x) => a + x.valor, 0), junto: 1 }] : v;
  $('g-cat-c').style.height = Math.max(120, g.length * 32 + 20) + 'px'; gC?.destroy();
  gC = new Chart($('g-cat'), { type: 'bar', plugins: [rotulos], data: { labels: g.map(x => x.nome.length > 24 ? x.nome.slice(0, 23) + '…' : x.nome), datasets: [{ data: g.map(x => x.valor / 100), cent: g.map(x => x.valor), backgroundColor: cor('--sai'), borderRadius: 4, maxBarThickness: 20 }] }, options: { indexAxis: 'y', maintainAspectRatio: false, layout: { padding: { right: 62 } }, interaction: { mode: 'nearest', axis: 'y', intersect: false },
    onClick: (e, el) => { const x = el[0] && g[el[0].index]; if (!x || x.junto) return; $('categoria').value = x.nome; $('tipo').value = 'despesa'; pag = 0; tabela(); $('s-mov').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
    scales: { x: { display: false, beginAtZero: true }, y: { grid: { display: false }, border: { color: cor('--eixo') }, ticks: { color: cor('--tinta'), autoSkip: false } } }, plugins: { legend: { display: false }, tooltip: { ...balao(), displayColors: false, callbacks: { title: i => g[i[0].dataIndex].nome, label: c => `${M.reais(g[c.dataIndex].valor)} (${pct(g[c.dataIndex].valor / total)} do total)` } } } } });
  $('t-cat').replaceChildren(...t.map(x => linha([x.nome, num(M.reais(x.valor)), num(total > 0 ? pct(x.valor / total) : '–')]))); }

function recorrentes() { const c = $('conta').value, l = R.recorrencias.filter(x => !c || x.conta === c), at = l.filter(x => x.ativo && x.nat === 'despesa'), s = f => at.filter(f).reduce((a, x) => a + x.mensal, 0), as = at.filter(x => x.tipo === 'Assinatura');
  $('r-resumo').textContent = l.length ? `${as.length} assinatura(s) ativa(s): ${M.reais(s(x => x.tipo === 'Assinatura'))} por mês. Contas fixas ativas: ${M.reais(s(x => x.tipo === 'Conta fixa'))} por mês. Usa todo o histórico, não só o período escolhido.` : 'Nenhuma recorrência encontrada. São necessários pelo menos 3 meses de histórico (2 para assinaturas conhecidas).';
  $('t-rec').replaceChildren(...l.map(x => linha([x.nome, x.tipo, x.cat, x.conta, x.ritmo, num(M.reais(x.ultimo)), num(x.mudou ? (x.mudou > 0 ? '+' : '−') + M.reais(Math.abs(x.mudou)) : '–'), cria('td', 'data', M.brData(x.data)), x.ativo ? 'Ativa' : 'Possivelmente encerrada']))); }

const vis = x => x.nat === 'despesa' || x.nat === 'transferencia' || x.nat === 'investimento' || x.nat === 'futuro' ? x.sinal * x.cent : x.cent;
function tabela() {
  const q = M.sem($('busca').value).trim().split(/\s+/).filter(Boolean), t = $('tipo').value, c = $('categoria').value, ff = x => x.excluido || x.futuro;
  const l = recorte().filter(x => (!t || (t === 'fora' ? ff(x) : x.nat === t && !ff(x))) && (!c || x.cat === c) && q.every(p => (x.busca ||= M.sem([x.desc, x.det, x.bruto, x.cat, x.sub, x.conta, x.forma, M.brData(x.data), x.data, M.reais(x.cent), (x.cent / 100).toFixed(2), (x.cent / 100).toFixed(2).replace('.', ',')].join(' '))).includes(p)));
  const [k, s] = ordem, val = x => k === 'v' ? vis(x) : String(x[k] ?? ''); l.sort((a, b) => { const x = val(a), y = val(b); return s * (k === 'v' ? x - y : x.localeCompare(y)) || (a.data < b.data ? 1 : -1); });
  const n = Math.max(1, Math.ceil(l.length / POR)); pag = Math.min(pag, n - 1); const K = M.kpis(l);
  $('m-resumo').textContent = l.length ? `${l.length} transação(ões). Receitas ${M.reais(K.receitas)}, despesas ${M.reais(K.despesas)}.` : 'Nenhuma transação com esses filtros.';
  $('t-mov').replaceChildren(...l.slice(pag * POR, pag * POR + POR).map(x => linha([cria('td', 'data', M.brData(x.data)), cria('td', '', x.desc, x.det ? cria('small', '', x.det) : null), cria('td', '', x.cat || '–', x.sub ? cria('small', '', x.sub) : null), x.conta, x.excluido ? 'Não contado' : x.estorno ? 'Estorno' : TIPO[x.nat], num((vis(x) > 0 ? '+' : '') + M.reais(vis(x)), vis(x) > 0 ? 'bom' : '')], ff(x) ? 'fora' : '')));
  $('pag').textContent = `Página ${pag + 1} de ${n}`; $('ant').disabled = !pag; $('prox').disabled = pag >= n - 1; }

/* ---------- comandos ---------- */
$('conta').onchange = () => { if (R) { meses(); desenha(); } }; $('mes').onchange = desenha;
for (const i of ['busca', 'tipo', 'categoria']) $(i).addEventListener('input', () => { pag = 0; tabela(); });
$('ant').onclick = () => { pag--; tabela(); }; $('prox').onclick = () => { pag++; tabela(); };
for (const b of document.querySelectorAll('#mov th button')) b.onclick = () => { ordem = [b.dataset.o, ordem[0] === b.dataset.o ? -ordem[1] : b.dataset.o === 'data' || b.dataset.o === 'v' ? -1 : 1]; for (const h of document.querySelectorAll('#mov th')) h.removeAttribute('aria-sort'); b.parentElement.setAttribute('aria-sort', ordem[1] > 0 ? 'ascending' : 'descending'); pag = 0; tabela(); };
$('abrir').onclick = () => $('arquivo').click(); $('arquivo').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) await recebe(f); };
$('recarregar').onclick = daPasta; $('exemplo').onclick = async () => { try { pasta = await baixa('/exemplos/'); exemplo = true; calcula(); } catch { $('origem').textContent = 'Não foi possível abrir os exemplos.'; } };
let dentro = 0; addEventListener('dragenter', () => { dentro++; document.body.classList.add('solta'); }); addEventListener('dragleave', () => { if (--dentro <= 0) { dentro = 0; document.body.classList.remove('solta'); } });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); dentro = 0; document.body.classList.remove('solta'); if (e.dataTransfer.files.length) recebe([...e.dataTransfer.files]); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', desenha);
daPasta();
})();
