#!/usr/bin/env python3
"""Monta o aplicativo independente (pasta docs/) a partir do mesmo código do aplicativo original.
Uso: python3 montar.py CAMINHO_DO_INDEX_ORIGINAL PASTA_DAS_BIBLIOTECAS"""
import sys,os,shutil,hashlib,json,re
A=os.path.dirname(os.path.abspath(__file__));SAI=os.path.join(A,'..','docs');s=open(sys.argv[1],encoding='utf-8').read();L=sys.argv[2]
ler=lambda n:open(os.path.join(A,n),encoding='utf-8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:120]);s=s.replace(a,b)
# cabeça da página
s=re.sub(r'<meta name="claude:search"[^>]*>\n?','',s,count=1)
r('<title>Finança pessoal</title>','<title>Financial JB</title>')
r('<meta name="viewport" content="width=device-width,initial-scale=1">','''<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta name="format-detection" content="telephone=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';font-src 'self' data:;img-src 'self' data: blob:;media-src 'self' data: blob:;connect-src 'self';worker-src 'self' blob:;manifest-src 'self';base-uri 'none';form-action 'none'">
<meta name="theme-color" content="#03050f"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Financial JB"><meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icone-180.png"><link rel="icon" type="image/png" href="icone-192.png">''')
r('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap">','<style>'+''.join(f"@font-face{{font-family:Poppins;font-weight:{w};font-display:swap;src:url(fontes/poppins-{t}-{w}.woff2) format('woff2');unicode-range:{u}}}" for w in (400,500,600) for t,u in (('latin-ext','U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0'),('latin','U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')))+'</style>\n<script src="leitor.js"></script><script src="aparelho.js"></script><script src="atualiza.js"></script>')
i=s.index('<body');j=s.index('>',i)+1;s=s[:j]+ler('instalar.html')+s[j:]
# leitura feita no aparelho
r("lsample.json(voz?pedido(c,txt,voz):pedidoArq(c,txt),{signal:ctl.signal,cache:false})","(voz?LEITOR.frase(txt,c.t):(lidoA?.de===linhas?lidoA:lidoA={de:linhas,l:LEITOR.arquivo(linhas,c.t)}).l.filter(x=>x.l>i&&x.l<=i+B))")
r("async function separar(linhas,via){","let lidoA=null;\nasync function separar(linhas,via){")
r("if(blocos.length>15)return falha(`O arquivo tem ${linhas.length} linhas, e o limite é ${B*15}. Divida em partes menores, por exemplo, por mês.`);","if(linhas.length>5000)return falha(`O arquivo tem ${linhas.length} linhas, e o limite é 5000. Divida em partes menores, por exemplo, por ano.`);")
r("desc:pdesc(o.n,v.duv||q[o.l]>1?'':s)","desc:o.x?pjunto(o.n).slice(0,120):pdesc(o.n,v.duv||q[o.l]>1?'':s)")
r("'Não encontrei lançamentos. Diga o valor, o dia e o que foi, ou confira o arquivo.'","voz?'Não encontrei lançamentos. Diga o valor, o dia e o que foi. Por exemplo: paguei 150 reais de energia dia 10.':'Não encontrei lançamentos neste arquivo. Se o banco oferecer, baixe o extrato em Excel ou CSV, que são lidos com mais precisão.'")
r("const CDN='https://cdn.jsdelivr.net/npm/'","const CDN='lib/'")
r("s.integrity=h;s.crossOrigin='anonymous';","")
r("'pdfjs-dist@3.11.174/build/pdf.min.js'","'pdf.min.js'");r("'pdfjs-dist@3.11.174/build/pdf.worker.min.js'","'pdf.worker.min.js'");r("'xlsx@0.18.5/dist/xlsx.full.min.js'","'xlsx.full.min.js'")
# espaço entre as linhas do PDF: diz a qual movimentação pertence uma linha extra
r("const out=[];for(let n=1;n<=d.numPages;n++){","const out=[],vaos=[];for(let n=1;n<=d.numPages;n++){")
r("for(const r of ls)out.push(r.p.sort((a,b)=>a[0]-b[0]).map(q=>q[1]).join('  '))}","ls.forEach((r,i)=>{vaos.push(i?ls[i-1].y-r.y:99);out.push(r.p.sort((a,b)=>a[0]-b[0]).map(q=>q[1]).join('  '))})}")
r("Baixe o extrato em PDF pelo site ou aplicativo do banco.'};return out}","Baixe o extrato em PDF pelo site ou aplicativo do banco.'};LEITOR.vaos=vaos;return out}")
# depois de atualizar, vai direto à saudação
r('else bye(6000);','else bye(window.ATUALIZOU?150:6000);')
# textos
r("O Claude lê este texto, na sua conta, para separar os lançamentos.","O texto é separado aqui no aparelho. Diga o valor, o dia e o que foi.")
r("O texto do arquivo é enviado ao Claude, na sua conta, para montar a lista e sugerir as categorias. Você pode trocar antes de salvar.","O arquivo é lido aqui no aparelho e não é enviado para fora. Confira a lista e troque as categorias antes de salvar.")
r("Entre na sua conta Claude para salvar as escolhas.","Não foi possível abrir os dados guardados. Feche e abra o aplicativo.");r("Entre na sua conta Claude para preencher seus dados.","Não foi possível abrir os dados guardados. Feche e abra o aplicativo.")
r("Peça ajuda na conversa com o Claude.","Se você tiver uma cópia de segurança, reinstale o aplicativo e restaure a cópia.")
r("'O Claude não está disponível aqui. Abra o aplicativo pela sua conta Claude ou lance item a item.'","'Ainda abrindo os dados. Tente de novo em instantes.'")
i=s.index("const ERRO={");j=s.index("\n",i);s=s[:i]+"const ERRO={};"+s[j:]
r("'A leitura falhou. Confira a conexão e tente de novo.'","'Não foi possível ler. Tente de novo ou lance item a item.'")
r("'Já pode fechar o aplicativo'","'Para fechar, deslize a tela de baixo para cima'",2)
for a in ('pedidoArq=','pedido='):  # instruções que só serviam ao Claude
    i=s.index('const '+a);j=s.index('${txt}`;',i)+8;s=s[:i]+s[j:]
s=s.replace('/* leitura pelo Claude:','/* leitura:')
r('Entre na sua conta Claude ou confira a internet.','Feche e abra o aplicativo.');r('a que o Claude copiou','a lida');r('quem protege a base é a conta do Claude','os dados ficam no aparelho, sem cifra')
for a,b in ((' Confira a conexão e tente de novo.',' Tente de novo.'),(' Confira a conexão.',''),(' Confira a internet.',''),('A conexão caiu.','Os dados não puderam ser lidos.'),('Sem conexão com a base.','Os dados ainda não abriram.'),('Ainda sem conexão com a base.','Os dados ainda não abriram.'),('Sem conexão:','Dados não abertos:')):s=s.replace(a,b)
r("/* repetição mensal e BASE DE DADOS */",'''#atu{position:fixed;inset:0;box-sizing:border-box;width:min(100% - 40px,340px);max-width:none;max-height:calc(100% - 40px);margin:auto;padding:28px 24px 18px;overflow:auto;border:1px solid #ffffff33;border-radius:32px;background:linear-gradient(155deg,#4a45a0 0,#2a2870 40%,#1e1e56 75%,#3b3a92 100%);color:#fff;box-shadow:0 22px 50px #0009;text-align:center;font:400 15px/1.45 Poppins,system-ui,sans-serif}#atu::backdrop{background:#03050fcc}
#atu img{display:block;width:76px;height:76px;margin:0 auto 14px;border-radius:18px;box-shadow:0 6px 18px #0006}#atu h2{margin:0;font-size:20px;font-weight:600;color:#fff}#atu h2:focus{outline:none}#atu p{margin:2px 0 0;color:#d9d9ee}#atu .m{font-size:13px}#atu .m:not(:empty){margin-top:12px}
#atu ul{display:grid;gap:8px;margin:16px 0 0;padding:14px 16px 14px 32px;border-radius:16px;background:#ffffff14;list-style:disc;text-align:left;font-size:14px;color:#fff}#atu li{display:list-item;margin:0;padding:0;border:0}
#atu .bar{display:block;box-sizing:border-box;height:6px;min-height:0;padding:0;margin:18px 0 0;border-radius:3px;background:#ffffff2e;overflow:hidden}#atu .bar[hidden],#atu button[hidden]{display:none}#atu .bar i{display:block;height:6px;min-height:0;margin:0;padding:0;width:4%;border-radius:3px;background:#fff;transition:width .3s}
#atu button{display:block;text-decoration:none;width:100%;min-height:48px;margin:18px 0 0;border:0;border-radius:15px;background:#fff;color:#1e1e56;font:600 16px Poppins,system-ui,sans-serif}#atu button:disabled{opacity:.7}#atu .nao{min-height:44px;margin-top:4px;background:none;color:#fff;font-weight:500;font-size:14px;text-decoration:underline;text-underline-offset:3px}#atu button:focus-visible{outline:2px solid #fff;outline-offset:2px}
/* repetição mensal e BASE DE DADOS */''')
# cópia de segurança
i=s.index('<main id="ca"');j=s.index('</main>',i)
s=s[:j]+'''
<section id="cs"><h2>Cópia de segurança</h2><p>Seus dados ficam só neste aparelho. Se o ícone for apagado ou o aparelho for perdido, só a cópia traz tudo de volta. O arquivo é protegido por uma senha que você cria na hora.</p><p id="cs-q"></p><button type="button" class="lgo" id="cs-s">Salvar uma cópia</button><button type="button" id="cs-r">Restaurar uma cópia</button><input type="file" id="cs-f" accept=".json,application/json" hidden><p class="le" id="cs-m" role="alert"></p></section>'''+s[j:]
r("/* repetição mensal e BASE DE DADOS */",".csp{display:grid;gap:12px;margin:12px 0}.csp .f{display:grid;margin:0}.csv{display:flex;align-items:center;gap:10px;min-height:40px;margin:0;font-size:14px}#cs p{margin:6px 0;font-size:13px;line-height:1.45;color:var(--soft)}#cs p.le{color:var(--err)}#cs .lgo{margin-top:8px}#cs #cs-r{display:block;width:100%;min-height:48px;margin:4px 0;background:none;color:var(--acc);font-size:14px;font-weight:500;text-align:center;text-decoration:underline;text-underline-offset:3px}\n/* repetição mensal e BASE DE DADOS */")
r("\nbuild();draw();\n","\n"+ler('copia.js')+"\nbuild();draw();\n")
assert not re.search('Claude|jsdelivr|googleapis',s),re.findall(r'.{0,60}(?:Claude|jsdelivr|googleapis).{0,40}',s)
# arquivos
shutil.rmtree(SAI,ignore_errors=True);os.makedirs(SAI+'/lib');os.makedirs(SAI+'/fontes')
open(SAI+'/index.html','w',encoding='utf-8').write(s)
for n in ('leitor.js','aparelho.js'):shutil.copy(os.path.join(A,n),SAI)
VS=json.loads(ler('versoes.json'));NUM=VS[0]['n'];open(SAI+'/atualiza.js','w',encoding='utf-8').write(ler('atualiza.js').replace('@@NUMERO@@',NUM))
for n in ('icone-180.png','icone-192.png','icone-512.png','icone-m-192.png','icone-m-512.png'):shutil.copy(os.path.join(A,'icones',n),SAI)
P=L+'/pdfjs-dist-3.11.174/package/';X=L+'/xlsx-0.18.5/package/';F=L+'/pop/package/'
shutil.copy(P+'build/pdf.min.js',SAI+'/lib');shutil.copy(P+'build/pdf.worker.min.js',SAI+'/lib');shutil.copy(P+'LICENSE',SAI+'/lib/LICENSE-pdfjs.txt')
shutil.copy(X+'dist/xlsx.full.min.js',SAI+'/lib');shutil.copy(X+'LICENSE',SAI+'/lib/LICENSE-xlsx.txt');shutil.copy(F+'LICENSE',SAI+'/fontes/LICENSE-poppins.txt')
for w in (400,500,600):
    for t in ('latin','latin-ext'):shutil.copy(f'{F}files/poppins-{t}-{w}-normal.woff2',f'{SAI}/fontes/poppins-{t}-{w}.woff2')
json.dump({'name':'Financial JB','short_name':'Financial JB','lang':'pt-BR','start_url':'./','scope':'./','display':'standalone','background_color':'#03050f','theme_color':'#1e1e56','icons':[{'src':f'icone-{t}{n}.png','sizes':f'{n}x{n}','type':'image/png','purpose':p} for n in (192,512) for t,p in (('','any'),('m-','maskable'))]},open(SAI+'/manifest.webmanifest','w',encoding='utf-8'),ensure_ascii=False,indent=1)
open(SAI+'/.nojekyll','w').close()
fs=sorted(os.path.relpath(os.path.join(d,f),SAI) for d,_,l in os.walk(SAI) for f in l if not f.startswith('.') and 'LICENSE' not in f)
somas={f:hashlib.sha256(open(os.path.join(SAI,f),'rb').read()).hexdigest() for f in fs};ID=hashlib.sha256(json.dumps(somas,sort_keys=True).encode()).hexdigest()[:12]
shutil.copy(os.path.join(A,'sw.js'),SAI)
json.dump({'n':NUM,'id':ID,'versoes':VS[:12],'arquivos':somas},open(SAI+'/versao.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('versão',NUM,ID,len(fs),'arquivos',sum(os.path.getsize(os.path.join(SAI,f)) for f in fs)//1024,'KB')
