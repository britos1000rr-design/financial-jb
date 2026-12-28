/* Gera os extratos FICTÍCIOS desta pasta, com erros de propósito para mostrar a validação. Uso: node painel/exemplos/gerar.mjs */
import { writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url)), XLSX = createRequire(import.meta.url)('../../docs/lib/xlsx.full.min.js');
let s = 7; const ale = (a, b) => { s = (s * 16807) % 2147483647; return Math.round((a + (s / 2147483647) * (b - a)) * 100) / 100; }, z = n => String(n).padStart(2, '0'), br = v => v.toFixed(2).replace('.', ',');
/* conta corrente: jan a jul de 2026; julho para no dia 14 */
const c = []; const add = (m, d, n, v) => { if (m === 2 && d > 28) d = 28; if (m < 7 || d <= 14) c.push([m, d, n, v]); };
for (let m = 1; m <= 7; m++) {
  add(m, 5, 'PAGTO SALARIO EMPRESA MODELO LTDA', 8200); add(m, 6, 'PIX ENVIADO IMOBILIARIA HORIZONTE ALUGUEL', -2100); add(m, 8, 'DEB AUT ENEL ENERGIA', -ale(150, 260)); add(m, 9, 'DEB AUT SABESP AGUA', -ale(70, 110)); add(m, 10, 'PAGTO FATURA CARTAO NUBANK', -[1480.2, 1711.35, 1602.9, 1834.1, 1690.75, 1922.4, 1755.6][m - 1]);
  add(m, 11, 'DEB AUT VIVO FIBRA INTERNET', -119.9); add(m, 12, 'PIX ENVIADO RESERVA CONTA PICPAY', -500); add(m, 15, 'APLICACAO CDB', -800); add(m, 16, 'PIX ENVIADO JOAO MODELO', -ale(80, 240)); add(m, 20, 'COMPRA CARTAO DEBITO FEIRA LIVRE', -ale(40, 90)); add(m, 27, 'PIX RECEBIDO RENDA EXTRA AULAS', ale(400, 900)); add(m, 29, 'TARIFA PACOTE DE SERVICOS', -34.9); }
c.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let sd = 3000; const L = c.map(([m, d, n, v]) => { sd = Math.round((sd + v) * 100) / 100; return [m, `${z(d)}/${z(m)}/2026;${n};${br(v)};${br(sd)}`]; });
const cab = 'Data;Lançamento;Valor;Saldo', um = L.filter(([m]) => m <= 4).map(x => x[1]), dois = L.filter(([m]) => m >= 4).map(x => x[1]); /* abril está nos dois: sobreposição */
dois.push('31/06/2026;COMPRA CARTAO DEBITO DATA ERRADA;-10,00;0,00'); writeFileSync(join(aqui, 'itau-2026-01-a-04.csv'), [cab, ...um].join('\n') + '\n'); writeFileSync(join(aqui, 'itau-2026-04-a-07.csv'), [cab, ...dois].join('\n') + '\n');
/* cartão */
const k = []; for (let m = 1; m <= 7; m++) { const p = (d, t, v) => { if (m === 2 && d > 28) d = 27; if (m < 7 || d <= 14) k.push(`2026-${z(m)}-${z(d)},${t},${v.toFixed(2)}`); };
  p(2, 'Netflix.com', m < 5 ? 44.9 : 59.9); p(4, 'Spotify', 23.9); if (m < 5) p(7, 'Globoplay', 27.9); p(10, 'Smart Fit', 119.9); if (m <= 5) p(13, `Loja Kalunga - Parcela ${m}/5`, 89.9);
  for (const d of [3, 9, 14, 18, 24, 28]) p(d, 'Supermercado Modelo', ale(90, 260)); for (const d of [5, 12, 19, 26]) p(d, 'Ifood *Restaurante', ale(35, 95)); for (const d of [6, 11, 17, 22, 29]) p(d, 'Uber *Trip', ale(14, 42)); p(16, 'Posto Ipiranga', ale(150, 240)); p(21, 'Drogasil', ale(30, 140));
  if (m === 3) { p(19, 'Padaria Central', 18.5); p(19, 'Padaria Central', 18.5); } if (m === 4) { p(15, 'Renner', 259.9); p(23, 'Estorno Renner', -259.9); } }
writeFileSync(join(aqui, 'fatura-nubank-2026.csv'), ['date,title,amount', ...k].join('\n') + '\n');
/* carteira em XLSX; maio não tem nenhum lançamento */
const w = [['Data', 'Descrição', 'Valor', 'Categoria']]; for (const m of [1, 2, 3, 4, 6, 7]) { const p = (d, n, v, cat) => { if (m < 7 || d <= 14) w.push([new Date(2026, m - 1, d, 12), n, v, cat]); }; p(3, 'Compra débito Papelaria Bairro', -ale(10, 40), 'Família'); p(12, 'Pix recebido reserva', 500, ''); p(14, 'Pix enviado Petz Ração', -ale(80, 140), 'Pets'); p(23, 'Pix enviado Cinema', -ale(30, 70), 'Lazer'); p(28, 'Rendimento', ale(3, 9), ''); }
const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(w), 'Extrato'); writeFileSync(join(aqui, 'picpay-2026.xlsx'), Buffer.from(XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true })));
