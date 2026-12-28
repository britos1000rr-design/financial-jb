/* MOTOR: lê os extratos, valida e só depois calcula. Não toca na tela nem na rede, por isso também roda nos testes (Node).
   Usa o leitor do aplicativo (fonte/leitor.js) para entender o formato de cada banco e sugerir as categorias.
   Todo valor é guardado em centavos inteiros. */
(function (raiz) {
'use strict';
const sem = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const limpa = t => String(t ?? '').replace(/\s+/g, ' ').trim();
const DIA = 864e5, ms = d => Date.parse(d + 'T00:00:00Z'), iso = n => new Date(n).toISOString().slice(0, 10);
const dias = (a, b) => Math.round((ms(b) - ms(a)) / DIA);
const fimDoMes = m => iso(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0));
const maisMes = (m, n) => iso(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)).slice(0, 7);
const mediana = l => { const s = [...l].sort((a, b) => a - b), k = s.length >> 1; return s.length ? (s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2) : 0; };
const reais = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const brData = d => d.split('-').reverse().join('/');
const soma = (l, f) => l.reduce((a, x) => a + f(x), 0);
const resumo = t => { let a = 5381, b = 52711; for (const c of t) { const n = c.codePointAt(0); a = (a * 33 ^ n) >>> 0; b = (b * 31 ^ n) >>> 0; } return a.toString(36) + b.toString(36); };

/* ---------- categorias: as mesmas do aplicativo, no formato que o leitor espera ---------- */
const SUB = {
  Moradia: ['Aluguel', 'Crédito Imobiliário', 'Condomínio', 'IPTU', 'Energia', 'Água', 'Taxa de Lixo', 'Gás', 'Internet', 'Manutenção', 'Jardineiro', 'Pedreiro', 'Faxina/Limpeza', 'Lavanderia'],
  Transporte: ['Combustível', 'Manutenção', 'Pedágio', 'Aluguel', 'Financiamento', 'IPVA', 'Seguro', 'Transporte público', 'Aplicativo de mobilidade', 'Outros'],
  Saúde: ['Convênio médico', 'Medicamentos', 'Consultas', 'Tratamentos', 'Dentista', 'Procedimentos médicos', 'Outros'],
  Alimentação: ['Mercado', 'Café da manhã', 'Almoço', 'Jantar', 'Feira', 'Padaria', 'Aplicativos', 'Outros'],
  Pets: ['Veterinário', 'Ração', 'Medicamentos', 'Vacinas', 'Brinquedos', 'Outros'],
  Lazer: ['Custos de Viagens', 'Hotel', 'Passagem Aérea', 'Passagem Rodoviária', 'Passagem Ferroviária', 'Hobbies', 'Passeios', 'Outros'],
  Família: ['Escola', 'Materiais Escolares', 'Esportes', 'Cursos', 'Outros'],
  Pessoais: ['Roupas', 'Calçados', 'Acessórios', 'Estética', 'Apostas com jogos', 'Gastos com beleza', 'Higiene', 'Assinaturas', 'Lavanderia', 'Transferência entre contas titular', 'Recebimento de outra conta titular', 'Outros'],
  'Despesas Bancárias': ['Tarifas', 'Mensalidades', 'Anuidade', 'Consórcio', 'Empréstimos', 'Empréstimo Pessoal', 'Empréstimo Consignado', 'Empréstimo no Cartão', 'Crediário', 'Limite de Conta', 'Seguros', 'Outros'],
  'Pagamentos a terceiros de Renda Extra': ['Outros'],
  'Fatura de Cartão de Crédito': ['Pagamento da fatura', 'Outros'] };
const ENTR = ['Salário', 'Bônus', 'Férias', '1ª parcela 13°', '2ª parcela 13°', 'Vendas', 'Renda Extra', 'Empréstimos', 'Recebimento de outra conta titular', 'Outros'];
const PAG = ['Pix', 'Boleto', 'Débito em conta', 'Cartão de Crédito', 'Cartão de Débito', 'Dinheiro'], INVE = ['Poupança', 'CDB', 'Ações', 'Tesouro Direto'];
const NOME = {}, COD = (() => { const l = [], p = (c, t, n) => { NOME[c] = n; l.push(`${c} ${t}: ${n}`); };
  ENTR.forEach((n, i) => p('E' + (i + 1), 'entrada', n));
  Object.entries(SUB).forEach(([n, s], i) => { p('D' + (i + 1), 'despesa', n); s.forEach((x, j) => p(`D${i + 1}.${j + 1}`, 'subcategoria', x)); });
  INVE.forEach((n, i) => p('I' + (i + 1), 'investimento', n)); PAG.forEach((n, i) => p('P' + (i + 1), 'pagamento', n)); return l.join('\n'); })();
const SEM = 'Sem categoria', FATURA = 'Fatura de Cartão de Crédito', TRANSF = 'Transferência interna';

/* ---------- leitura ---------- */
const celula = c => { if (c instanceof Date) { const d = new Date(c.getTime() + 29e3), z = n => String(n).padStart(2, '0'); return d.getFullYear() < 1901 ? '' : `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }
  return typeof c === 'number' ? String(Math.round(c * 100) / 100) : limpa(c).replace(/ \| /g, ' / '); };
const texto = bytes => { try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); } };
/* célula entre aspas pode ter quebra de linha dentro */
const emLinhas = t => { const o = []; let a = '', q = false; for (const c of t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')) { if (c === '"') q = !q; if (c === '\n' && !q) { o.push(a); a = ''; } else a += c === '\n' ? ' ' : c; } o.push(a);
  return q ? t.replace(/^\uFEFF/, '').split(/\r\n?|\n/) : o; };

function ofx(t) {
  const campo = (b, k) => limpa((b.match(new RegExp('<' + k + '>([^<\\r\\n]*)', 'i')) || [])[1] || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), dt = s => /^\d{8}/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : '';
  /* um arquivo pode ter mais de uma conta */
  const secoes = t.split(/(?=<(?:CC)?STMTRS>)/i).filter(s => /^<(CC)?STMTRS>/i.test(s));
  return (secoes.length ? secoes : [t]).map(s => ({ cartao: /<CCACCTFROM>|<CCSTMTRS>/i.test(s), num: campo(s, 'ACCTID'), org: campo(t, 'ORG'), ini: dt(campo(s, 'DTSTART')), fim: dt(campo(s, 'DTEND')),
    linhas: ['Data;Valor;Identificador;Descrição', ...s.split(/<STMTTRN>/i).slice(1).map(b => { const v = campo(b, 'TRNAMT').replace(',', '.'), n = [campo(b, 'NAME'), campo(b, 'MEMO')].filter((x, i, l) => x && l.indexOf(x) === i).join(' ') || campo(b, 'TRNTYPE') || 'Sem descrição';
      return [dt(campo(b, 'DTPOSTED')), v, campo(b, 'FITID'), n].map(x => '"' + x.replace(/"/g, "'") + '"').join(';'); })] }));
}

/* arquivo -> partes, cada uma com as linhas de texto de uma conta ou aba */
function abrir(nome, bytes, XLSX) {
  const ext = (nome.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
  if (ext === 'csv' || ext === 'txt' || ext === 'tsv') return [{ linhas: emLinhas(texto(bytes)) }];
  if (ext === 'ofx') return ofx(/CHARSET:\s*(1252|ISO)/i.test(new TextDecoder('latin1').decode(bytes.slice(0, 400))) ? new TextDecoder('windows-1252').decode(bytes) : texto(bytes));
  if (ext === 'xlsx' || ext === 'xls') { const w = XLSX.read(bytes, { type: 'array', cellDates: true, dense: true });
    return w.SheetNames.map(aba => ({ aba, linhas: XLSX.utils.sheet_to_json(w.Sheets[aba], { header: 1, raw: true, blankrows: false }).map(r => Array.from(r, celula).join(' | ')) })).filter(p => p.linhas.some(l => /[^\s|]/.test(l))); }
  throw new Error('formato não aceito (use CSV, XLSX, XLS ou OFX)');
}

/* ---------- colunas: para conferir o que o leitor deixou de fora, o saldo, a conta e a categoria do próprio arquivo ---------- */
const partes = (s, sep) => { if (sep === '|') return s.split(' | ').map(limpa); const o = []; let a = '', q = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '"') { if (q && s[i + 1] === '"') { a += c; i++; } else q = !q; } else if (c === sep && !q) { o.push(limpa(a)); a = ''; } else a += c; } o.push(limpa(a)); return o; };
function numero(t) { const s = limpa(t), m = s.match(/^\(?\s*([-+\u2212])?\s*(?:R\$)?\s*([-+\u2212])?\s*(\d[\d.,]*)\s*([-\u2212])?\s*([DC])?\s*\)?$/i); if (!m) return null;
  let n = m[3]; const dec = n.match(/[.,](\d{1,2})$/); n = dec ? n.slice(0, -dec[0].length).replace(/\D/g, '') + '.' + dec[1] : n.replace(/\D/g, '');
  const neg = /^\(/.test(s) || /[-\u2212]/.test((m[1] || '') + (m[2] || '') + (m[4] || '')) || /d/i.test(m[5] || ''); return Math.round(+n * 100) * (neg ? -1 : 1); }
const COL = [['data', /^(data|date|dt)\b/], ['saldo', /saldo|balance/], ['conta', /^(conta|cartao|banco|instituicao|carteira|account)$/], ['cat', /^(categoria|category)$/], ['sub', /^subcategoria$/], ['id', /^(identificador|id|fitid|id da transacao|codigo da transacao|nsu|autenticacao)$/],
  ['deb', /debito|saida/], ['cre', /credito|entrada/], ['valor', /valor|amount|quantia|montante/]];
function colunas(ls) {
  for (let i = 0; i < Math.min(ls.length, 60); i++) for (const sep of ['|', ';', '\t', ',']) { const p = partes(ls[i], sep); if (p.length < 3) continue; const c = {};
    p.forEach((x, j) => { const y = sem(x); if (!y || y.length > 40 || /\d{3}/.test(y)) return; const k = COL.find(([, r]) => r.test(y))?.[0]; if (k && c[k] === undefined) c[k] = j; });
    if (c.data !== undefined && (c.valor !== undefined || c.deb !== undefined || c.cre !== undefined)) return { ...c, sep, linha: i }; }
  return null; }

const PAGTO_FATURA = /(pag\w*|pgto|deb\w*).{0,24}\bfatura|fatura.{0,14}\bcart|pag\w*.{0,12}cartao (de )?cred|pagamento recebido/;
const ESTORNO = /estorno|devolu|reembolso|chargeback/, INTERNA = /entre contas|mesma titularidade|mesmo titular|transferencia (para|de) conta propria/;

/* ---------- conta ---------- */
const mascara = n => { const d = String(n).replace(/\W/g, ''); return d.length > 4 ? '•' + d.slice(-4) : d; };
function nomeDaConta(arq, parte, cartao, L) {
  const p = arq.split('/'), base = p.at(-1).replace(/\.\w+$/, '');
  if (p.length > 1) return p.at(-2) + (cartao && !/cart/i.test(p.at(-2)) ? ' (cartão)' : '');
  const b = L.banco(parte.linhas, p.at(-1)) || (parte.org && L.banco([], parte.org)) || '';
  const n = b || limpa(base.replace(/[\d_().-]+/g, ' ').replace(/\b(extrato|fatura|export|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\w*\b/gi, ' ')) || 'Conta sem nome';
  return n + (parte.num ? ' ' + mascara(parte.num) : '') + (cartao ? ' (cartão)' : '');
}

/* ---------- 1. ler todos os arquivos ---------- */
function ler(arquivos, { LEITOR: L, XLSX, hoje }) {
  const av = [], mov = [], vistos = new Map(), info = [], h = new Date(hoje + 'T12:00:00');
  const avisa = (nivel, tipo, titulo, itens = [], extra = {}) => av.push({ nivel, tipo, titulo, itens, ...extra });
  for (const { nome, bytes } of [...arquivos].sort((a, b) => a.nome.localeCompare(b.nome))) {
    const u8 = new Uint8Array(bytes), marca = u8.length + ':' + resumo(new TextDecoder('latin1').decode(u8));
    if (vistos.has(marca)) { avisa('corrigido', 'arquivo-repetido', `${nome} é cópia idêntica de ${vistos.get(marca)} e foi ignorado`); continue; } vistos.set(marca, nome);
    let ps; try { ps = abrir(nome, u8, XLSX); } catch (e) { avisa('erro', 'arquivo-ilegivel', `${nome}: não foi possível ler`, [e.message]); continue; }
    let total = 0;
    ps.forEach((parte, np) => {
      const rot = nome + (parte.aba && ps.length > 1 ? ` [${parte.aba}]` : ''), ls = parte.linhas, col = colunas(ls);
      let o; try { o = L.arquivo(ls, COD, h); } catch (e) { avisa('erro', 'arquivo-ilegivel', `${rot}: não foi possível interpretar`, [String(e.message)]); return; }
      /* quem decide se é fatura é o leitor: nela, toda compra sai como cartão de crédito */
      const de = o.filter(x => x.t === 'd'), cartao = parte.cartao || /fatura/.test(sem(nome.split('/').at(-1))) || de.length > 0 && de.filter(x => NOME[x.p] === 'Cartão de Crédito').length >= de.length * .8 && !o.some(x => /\bpix\b|\bted\b/.test(sem(x.tx)) && x.t === 'e');
      const conta0 = nomeDaConta(nome, parte, cartao, L), lidas = new Set(o.map(x => x.l)), pula = [], chega = [];
      for (const x of o) {
        const c = col ? partes(ls[x.l - 1], col.sep) : [], cent = Math.round(x.v * 100);
        if (!/^\d{4}-\d\d-\d\d$/.test(x.d)) { pula.push(`linha ${x.l}: data inválida · ${limpa(ls[x.l - 1]).slice(0, 110)}`); continue; }
        const propria = col?.conta !== undefined && c[col.conta] ? c[col.conta] : '', cc = propria ? /cart|credito|card/.test(sem(propria)) : cartao;
        const conta = propria ? (/^[\d.\-\/ ]+$/.test(propria) ? 'Conta ' + mascara(propria) : propria) : conta0;
        chega.push({ arq: nome, parte: rot, np, linha: x.l, conta, cartao: cc, data: x.d, mes: x.d.slice(0, 7), cent, sinal: x.t === 'e' ? 1 : -1, t: x.t, desc: x.n || limpa(x.tx), det: x.m || '', bruto: limpa(x.tx), y: sem(x.tx),
          id: col?.id !== undefined ? c[col.id] || '' : '', forma: NOME[x.p] || '', cat: NOME[x.c] || SEM, sub: NOME[x.s] || '', catArq: col?.cat !== undefined ? c[col.cat] || '' : '', subArq: col?.sub !== undefined ? c[col.sub] || '' : '',
          saldo: col?.saldo !== undefined ? numero(c[col.saldo] || '') : null, val: col?.valor !== undefined ? numero(c[col.valor] || '') : null });
      }
      if (col) for (let i = col.linha + 1; i < ls.length; i++) { if (lidas.has(i + 1)) continue; const c = partes(ls[i], col.sep), y = sem(ls[i]); if (c.filter(Boolean).length < 2) continue;
        if (/\bsaldo\b|\btotal\b|limite/.test(y) || partes(ls[col.linha], col.sep).join() === c.join()) continue;
        const v = [col.valor, col.deb, col.cre].filter(k => k !== undefined).map(k => c[k]).find(Boolean), n = v ? numero(v) : null;
        if (cartao && /pagamento|pagto/.test(y)) continue; /* pagamento que aparece dentro da própria fatura: não é gasto nem receita */
        pula.push(`linha ${i + 1}: ${n === null ? 'sem valor válido' : n === 0 ? 'valor zero' : !/\d/.test(c[col.data] || '') ? 'sem data' : 'data inválida ou linha não reconhecida'} · ${limpa(ls[i]).slice(0, 110)}`); }
      if (pula.length) avisa('atencao', 'linha-ignorada', `${rot}: ${pula.length} linha(s) fora do cálculo`, pula);
      if (!chega.length) { avisa('erro', 'sem-movimentacao', `${rot}: nenhuma movimentação reconhecida`, ['Confira se há colunas de data, descrição e valor.']); return; }
      if (!cartao && chega.length >= 5 && chega.every(x => x.sinal === chega[0].sinal)) avisa('atencao', 'sinal', `${rot}: todos os lançamentos são ${chega[0].sinal > 0 ? 'entradas' : 'saídas'}`, ['Confira se o arquivo traz o sinal do valor ou uma coluna de tipo.']);
      if (cartao && chega.length >= 5 && chega.filter(x => x.sinal > 0 && !PAGTO_FATURA.test(x.y)).length > chega.length / 2) avisa('erro', 'sinal', `${rot}: os sinais da fatura parecem invertidos`, ['A maior parte das compras foi lida como crédito. Confira antes de usar os totais.']);
      confereSaldo(chega, rot, avisa); mov.push(...chega); total += chega.length;
      if (parte.ini && parte.fim) info.push({ conta: conta0, ini: parte.ini, fim: parte.fim > hoje ? hoje : parte.fim });
    });
    if (total) avisa('info', 'arquivo', `${nome}: ${total} lançamentos lidos`);
  }
  return { mov, av, periodos: info, avisa };
}

/* o saldo de cada linha tem que ser o anterior mais o valor; aceita extrato do mais antigo ao mais novo ou o contrário */
function confereSaldo(l, rot, avisa) {
  const s = l.filter(x => x.saldo !== null); if (s.length < 3 || s.length < l.length * .9 || new Set(l.map(x => x.conta)).size > 1) return;
  const testa = q => { const e = []; for (let i = 1; i < q.length; i++) { const dif = q[i].saldo - q[i - 1].saldo - q[i].sinal * q[i].cent; if (Math.abs(dif) > 1) e.push(`${brData(q[i].data)} · ${q[i].desc}: diferença de ${reais(dif)} em relação ao saldo do banco (linha ${q[i].linha})`); } return e; };
  const a = testa(s), b = testa([...s].reverse()), e = a.length <= b.length ? a : b;
  if (e.length > s.length / 2) return; /* saldo só no fim do dia: não dá para conferir linha a linha */
  if (e.length) avisa('atencao', 'saldo', `${rot}: o saldo não fecha em ${e.length} ponto(s)`, [...e, 'Pode faltar lançamento ou haver valor alterado.']); else avisa('info', 'saldo-ok', `${rot}: saldo conferido linha a linha, sem diferenças`);
}

/* ---------- 2. duplicidades ---------- */
const chave = x => [x.conta, x.data, x.sinal * x.cent, x.id ? 'id:' + x.id : '', x.y].join('|');
function duplicados(mov, avisa, excluidos) {
  const grupos = new Map(), fora = new Set(), certos = []; for (const x of mov) { const k = chave(x); (grupos.get(k) || grupos.set(k, []).get(k)).push(x); }
  for (const g of grupos.values()) { if (g.length < 2) continue;
    if (g[0].id) { for (const x of g.slice(1)) { fora.add(x); certos.push(x); } continue; } /* mesmo identificador do banco: repetição certa */
    /* entre arquivos com períodos sobrepostos, vale a maior quantidade vista em um só arquivo */
    const porArq = new Map(); for (const x of g) (porArq.get(x.parte) || porArq.set(x.parte, []).get(x.parte)).push(x);
    const fica = [...porArq.values()].sort((a, b) => b.length - a.length)[0]; for (const x of g) if (!fica.includes(x)) { fora.add(x); certos.push(x); } }
  if (certos.length) avisa('corrigido', 'duplicado', `${certos.length} lançamento(s) repetido(s) entre arquivos ou com o mesmo identificador foram removidos`, certos.map(x => `${brData(x.data)} · ${x.desc} · ${reais(x.sinal * x.cent)} (${x.parte}, linha ${x.linha})`));
  const fica = mov.filter(x => !fora.has(x)), sus = new Map(), n = new Map();
  for (const x of fica) { const k = chave(x), i = n.get(k) || 0; n.set(k, i + 1); x.id2 = resumo(k + '#' + i); }
  /* iguais dentro do mesmo arquivo podem ser duas compras de verdade: a pessoa decide */
  const suspeitos = [];
  const v = new Map(); for (const x of fica) { const k = [x.conta, x.data, x.sinal * x.cent].join('|'); (v.get(k) || v.set(k, []).get(k)).push(x); }
  for (const g of v.values()) { if (g.length < 2) continue; const vi = [];
    for (const x of g) { const igual = vi.find(z => z.y === x.y && !(z.id && x.id) || z.parte !== x.parte && z.y !== x.y); if (igual) { x.suspeito = true; suspeitos.push(x); } vi.push(x); } }
  for (const x of fica) x.excluido = excluidos.has(x.id2);
  if (suspeitos.length) avisa('atencao', 'suspeito', `${suspeitos.length} possível(is) duplicidade(s) para você decidir`, suspeitos.map(x => `${brData(x.data)} · ${x.desc} · ${reais(x.sinal * x.cent)} (${x.conta})`), { mov: suspeitos });
  return fica;
}

/* ---------- 3. natureza: receita, despesa, investimento ou transferência ---------- */
const comerciante = x => { const w = sem(x.desc).replace(/\bparc\w*\b|\b\d+\s*(\/|de)\s*\d+\b/g, ' ').replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(p => p.length > 1 && !/^(ltda|sa|com|br|pix|pagamento|pag|compra|cartao|debito|deb|aut|automatico|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)$/.test(p)); return w.slice(0, 3).join(' ') || sem(x.desc); };
function classificar(mov, avisa, regras, L) {
  const rs = Object.entries(regras?.categorias || {}).map(([k, v]) => [sem(k), String(v)]).filter(([k]) => k), cartoes = [...new Set(mov.filter(x => x.cartao).map(x => x.conta))];
  for (const x of mov) { x.com = comerciante(x); x.nat = x.t === 'e' ? 'receita' : x.t === 'i' ? 'investimento' : 'despesa'; x.valor = x.cent;
    if (x.catArq) { const [c, s] = x.catArq.split(/\s*[>\/]\s*/); x.cat = c; x.sub = x.subArq || s || ''; }
    const r = rs.find(([k]) => (x.y + ' ' + sem(x.desc)).includes(k)); if (r) { const [c, s] = r[1].split(/\s*>\s*/); x.cat = c; x.sub = s || ''; x.regra = true; if (sem(c) === sem(TRANSF)) x.nat = 'transferencia'; } }
  const util = mov.filter(x => !x.excluido), gastoDe = new Map();
  for (const x of util) if (x.nat === 'despesa' && !gastoDe.has(x.com)) gastoDe.set(x.com, x);
  for (const x of util) { if (x.regra) continue;
    if (/^(transferencia entre contas|recebimento de outra conta)/.test(sem(x.sub || x.cat)) || /^transferencias? (interna|entre contas)/.test(sem(x.cat)) || INTERNA.test(x.y)) x.nat = 'transferencia';
    else if (x.cartao && x.t === 'e') { if (/pagamento|pagto|\bpgto/.test(x.y)) x.nat = 'transferencia'; else x.estorno = true; }
    else if (x.t === 'e' && ESTORNO.test(x.y)) x.estorno = true;
    else if (x.t === 'e' && /resgate/.test(x.y)) { x.nat = 'investimento'; x.valor = -x.cent; if (x.cat === SEM) x.cat = 'Resgate'; }
    if (x.estorno) { x.nat = 'despesa'; x.valor = -x.cent; const o = gastoDe.get(x.com) || util.find(z => z.nat === 'despesa' && !z.estorno && z.com.length > 3 && x.y.includes(z.com)); x.cat = o ? o.cat : 'Estornos'; x.sub = o ? o.sub : ''; } }

  /* pagamento de fatura: as compras já entram pela fatura; contar os dois dobraria a despesa */
  const neutros = [], soltos = [];
  for (const x of util) { if (x.cartao || x.nat !== 'despesa' || x.estorno || x.regra || !(x.cat === FATURA || PAGTO_FATURA.test(x.y))) continue; x.cat = FATURA;
    const b = L.banco([], x.bruto + '.x'), quais = b && cartoes.some(c => sem(c).includes(sem(b))) ? cartoes.filter(c => sem(c).includes(sem(b))) : b && !cartoes.every(c => !L.banco([], c + '.x')) ? [] : cartoes;
    if (util.some(z => quais.includes(z.conta) && z.nat === 'despesa' && dias(z.data, x.data) >= 0 && dias(z.data, x.data) <= 45)) { x.nat = 'transferencia'; neutros.push(x); } else soltos.push(x); }
  if (neutros.length) avisa('corrigido', 'fatura', `${neutros.length} pagamento(s) de fatura (${reais(soma(neutros, x => x.cent))}) não somam como despesa`, ['As compras já estão contadas pela fatura do cartão.', ...neutros.map(x => `${brData(x.data)} · ${x.desc} · ${reais(x.cent)}`)]);
  if (soltos.length) avisa('atencao', 'fatura-sem-cartao', `${soltos.length} pagamento(s) de fatura contam como despesa única`, ['A fatura correspondente não foi carregada. Adicione o arquivo do cartão para ver o detalhe por categoria.', ...soltos.map(x => `${brData(x.data)} · ${x.desc} · ${reais(x.cent)}`)]);

  /* sai de uma conta e entra em outra, mesmo valor, até 3 dias, e o texto fala em transferência */
  const pares = [], TR = /\bpix\b|\bted\b|\bdoc\b|\btev\b|transf/, ent = util.filter(x => x.nat === 'receita' && !x.regra && TR.test(x.y));
  for (const s of util.filter(x => x.nat === 'despesa' && !x.estorno && !x.regra && !x.cartao && TR.test(x.y))) {
    const e = ent.filter(z => z.nat === 'receita' && z.conta !== s.conta && z.cent === s.cent && Math.abs(dias(s.data, z.data)) <= 3).sort((a, b) => Math.abs(dias(s.data, a.data)) - Math.abs(dias(s.data, b.data)))[0];
    if (e) { s.nat = e.nat = 'transferencia'; pares.push([s, e]); } }
  if (pares.length) avisa('corrigido', 'transferencia', `${pares.length} transferência(s) entre as suas contas não somam como receita nem despesa`, pares.map(([s, e]) => `${brData(s.data)} · ${reais(s.cent)} · ${s.conta} → ${e.conta}`));
  for (const x of mov) if (x.nat === 'transferencia') { x.cat = TRANSF; x.sub = ''; } else if (x.nat === 'investimento' && x.cat === SEM) x.cat = 'Investimentos';
    else if (x.nat === 'receita' && x.cat === SEM) x.cat = /rendiment|\brend\b/.test(x.y) ? 'Rendimentos' : 'Outras receitas';
  const nc = util.filter(x => x.nat === 'despesa' && x.cat === SEM); if (nc.length) avisa('info', 'sem-categoria', `${nc.length} despesa(s) sem categoria (${reais(soma(nc, x => x.valor))})`, ['Crie regras em painel/dados/regras.json para classificá-las (veja o README).', ...[...new Set(nc.map(x => x.desc))].slice(0, 40)]);
}

/* ---------- 4. meses completos, conta por conta ---------- */
function cobertura(mov, periodos, hoje) {
  const por = {}; for (const x of mov) { if (x.data > hoje) continue; (por[x.conta] ||= new Set()).add(x.data); }
  const c = {}; for (const [conta, s] of Object.entries(por)) { const d = [...s].sort(), pd = periodos.filter(p => p.conta === conta), v = d.slice(1).map((x, i) => dias(d[i], x)).sort((a, b) => a - b);
    /* conta com pouco movimento tem espaços naturais maiores: a folga acompanha o ritmo dela */
    const folga = Math.min(15, Math.max(5, v.length ? v[Math.floor((v.length - 1) * .9)] : 5)); c[conta] = { d, pd, folga, ini: [d[0], ...pd.map(p => p.ini)].sort()[0], fim: [d.at(-1), ...pd.map(p => p.fim)].sort().at(-1) }; }
  return c; }
function situacao(mes, contas, cob, hoje) {
  const r = [], a = mes + '-01', z = fimDoMes(mes); if (z >= hoje) r.push('mês ainda em andamento');
  for (const n of contas) { const c = cob[n]; if (!c) { r.push(`sem lançamentos até hoje de ${n}`); continue; }
    if (c.pd.some(p => p.ini <= a && p.fim >= z)) continue;
    if (z < c.ini || a > c.fim) { r.push(`sem dados de ${n}`); continue; }
    if (dias(a, c.ini) > c.folga) r.push(`${n} começa em ${brData(c.ini)}`); if (z < hoje && dias(c.fim, z) > c.folga) r.push(`${n} termina em ${brData(c.fim)}`);
    const d = c.d.filter(x => x >= a && x <= z); if (!d.length) r.push(`nenhum lançamento de ${n} no mês`);
    else { const q = [a > c.ini ? a : c.ini, ...d, z < c.fim ? z : c.fim]; for (let i = 1; i < q.length; i++) if (dias(q[i - 1], q[i]) > Math.max(15, c.folga * 2)) { r.push(`${n} sem lançamentos entre ${brData(q[i - 1])} e ${brData(q[i])}`); break; } } }
  return r; }

/* ---------- 5. recorrências ---------- */
function recorrencias(mov, cob) {
  const g = new Map(), o = [];
  for (const x of mov) { if (x.excluido || x.estorno || !['despesa', 'receita'].includes(x.nat) || x.cat === FATURA) continue; const k = [x.conta, x.nat, x.com].join('|'); (g.get(k) || g.set(k, []).get(k)).push(x); }
  for (const l of g.values()) { l.sort((a, b) => a.data < b.data ? -1 : 1); const x = l.at(-1), meses = new Set(l.map(z => z.mes)), sub = x.sub === 'Assinaturas' || /^assinatura/.test(sem(x.cat)), parc = l.some(z => /parc\w*\W*\d|\b\d{1,2}\s?\/\s?\d{1,2}\b(?!\/)/.test(z.y.replace(/\d{1,2}\/\d{1,2}\/\d{2,4}/g, '')) && /parc/.test(z.y));
    const val = l.map(z => z.cent), med = mediana(val), int = l.slice(1).map((z, i) => dias(l[i].data, z.data)), mi = mediana(int);
    if (meses.size < (sub ? 2 : 3) || l.length > meses.size * 1.25) continue;
    const ritmo = mi >= 25 && mi <= 36 ? 'Mensal' : mi >= 55 && mi <= 66 ? 'Bimestral' : mi >= 85 && mi <= 97 ? 'Trimestral' : ''; if (!ritmo) continue;
    const alvo = { Mensal: 30, Bimestral: 61, Trimestral: 91 }[ritmo]; if (int.filter(n => Math.abs(n - alvo * Math.max(1, Math.round(n / alvo))) <= 8).length < int.length * .7) continue;
    const varia = Math.max(...val.map(v => Math.abs(v - med))) / med, conta = /^(moradia|saude|familia|despesas bancarias)$/.test(sem(x.cat)); if (varia > .35 && !conta && x.nat === 'despesa') continue;
    const fim = cob[x.conta]?.fim || x.data, passou = dias(x.data, fim);
    o.push({ nome: x.desc, conta: x.conta, nat: x.nat, tipo: parc ? 'Parcelamento' : x.nat === 'receita' ? 'Receita recorrente' : sub ? 'Assinatura' : conta || varia <= .02 ? 'Conta fixa' : 'Gasto habitual', cat: x.cat, sub: x.sub, ritmo, vezes: l.length, ultimo: x.cent, medio: Math.round(soma(l, z => z.cent) / l.length), mensal: Math.round(x.cent * 30 / alvo), data: x.data,
      mudou: varia <= .35 && val.length > 1 && Math.abs(x.cent - val[0]) > val[0] * .01 && varia > .005 ? x.cent - val[0] : 0, ativo: passou <= alvo + 10 }); }
  return o.sort((a, b) => b.ativo - a.ativo || b.mensal - a.mensal); }

/* ---------- tudo junto ---------- */
function processar(arquivos, opc) {
  const hoje = opc.hoje, { mov: cru, av, periodos, avisa } = ler(arquivos, opc), mov = duplicados(cru, avisa, new Set(opc.excluidos || []));
  const fut = mov.filter(x => x.data > hoje); if (fut.length) { for (const x of fut) x.futuro = true; avisa('atencao', 'futuro', `${fut.length} lançamento(s) com data futura ficam fora do cálculo`, fut.map(x => `${brData(x.data)} · ${x.desc} · ${reais(x.sinal * x.cent)}`)); }
  const util = mov.filter(x => !x.futuro); classificar(util, avisa, opc.regras, opc.LEITOR); for (const x of fut) { x.nat = 'futuro'; x.valor = x.cent; x.com = comerciante(x); }
  const contas = [...new Set(mov.map(x => x.conta))].sort((a, b) => a.localeCompare(b)), cob = cobertura(util, periodos, hoje), ds = util.map(x => x.mes).sort(), meses = [];
  if (ds.length) for (let m = ds[0]; m <= ds.at(-1) && meses.length < 600; m = maisMes(m, 1)) meses.push(m);
  const inc = meses.map(m => [m, situacao(m, contas, cob, hoje)]).filter(([, r]) => r.length); if (inc.length) avisa('atencao', 'mes-incompleto', `${inc.length} mês(es) incompleto(s)`, inc.map(([m, r]) => `${m.slice(5)}/${m.slice(0, 4)}: ${r.join('; ')}`));
  const ordem = { erro: 0, atencao: 1, corrigido: 2, info: 3 }; av.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
  return { mov: mov.sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : 0), contas, meses, avisos: av, recorrencias: recorrencias(util, cob), situacao: (m, cs) => situacao(m, cs?.length ? cs : contas, cob, hoje) }; }

/* totais de uma seleção; transferência, excluído e data futura nunca entram */
function kpis(l) { const v = l.filter(x => !x.excluido && !x.futuro), s = n => soma(v.filter(x => x.nat === n), x => x.valor), receitas = s('receita'), despesas = s('despesa');
  return { receitas, despesas, saldo: receitas - despesas, taxa: receitas > 0 ? (receitas - despesas) / receitas : null, investido: s('investimento'), n: v.length }; }
function porCategoria(l, campo = 'cat') { const m = new Map(); for (const x of l) if (!x.excluido && !x.futuro && x.nat === 'despesa') m.set(x[campo] || 'Sem subcategoria', (m.get(x[campo] || 'Sem subcategoria') || 0) + x.valor); return [...m].map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor); }

raiz.MOTOR = { processar, kpis, porCategoria, sem, reais, brData, maisMes };
})(globalThis);
