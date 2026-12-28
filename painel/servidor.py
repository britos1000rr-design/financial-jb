#!/usr/bin/env python3
"""Servidor local do painel. Uso: python3 painel/servidor.py [--porta 8765] [--dados PASTA] [--sem-navegador]

Só atende este computador (127.0.0.1), só lê, e só entrega os arquivos listados abaixo.
Não precisa instalar nada além do Python 3.8+.
"""
import argparse, json, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent
TIPOS = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json'}
EXTRATOS = {'.csv', '.tsv', '.txt', '.ofx', '.xlsx', '.xls'}
FIXOS = {'/' + n: RAIZ / n for n in ('painel/index.html', 'painel/estilo.css', 'painel/motor.js', 'painel/app.js', 'painel/lib/chart.umd.js', 'docs/lib/xlsx.full.min.js', 'fonte/leitor.js')}


def extratos(pasta):
    """Nome relativo -> caminho. Ignora ocultos, temporários do Excel e atalhos que saem da pasta."""
    base, o = pasta.resolve(), {}
    if not base.is_dir():
        return o
    for p in sorted(base.rglob('*')):
        rel = p.relative_to(base)
        if any(x.startswith(('.', '~$')) for x in rel.parts) or not p.is_file() or base not in p.resolve().parents:
            continue
        if p.suffix.lower() in EXTRATOS or rel.as_posix() == 'regras.json':
            o[rel.as_posix()] = p
    return o


class Pedido(BaseHTTPRequestHandler):
    server_version, sys_version = 'painel', ''

    def do_GET(self):
        # outro site aberto no navegador não consegue ler os dados usando um nome de domínio apontado para cá
        if self.headers.get('Host', '') not in self.server.hosts:
            return self.responde(403, b'Acesso negado', 'text/plain')
        u = unquote(urlsplit(self.path).path)
        if u in ('/', '/painel', '/painel/'):
            self.send_response(302)
            self.send_header('Location', '/painel/index.html')
            self.send_header('Content-Length', '0')
            return self.end_headers()
        for prefixo, pasta in (('/dados/', self.server.dados), ('/exemplos/', AQUI / 'exemplos')):
            if u == prefixo:
                return self.responde(200, json.dumps(list(extratos(pasta))).encode(), TIPOS['.json'])
            if u.startswith(prefixo):
                return self.arquivo(extratos(pasta).get(u[len(prefixo):]))
        self.arquivo(FIXOS.get(u))

    def arquivo(self, p):
        try:
            corpo = p.read_bytes() if p else None
        except OSError:
            corpo = None
        if corpo is None:
            return self.responde(404, b'Nao encontrado', 'text/plain')
        self.responde(200, corpo, TIPOS.get(p.suffix.lower(), 'application/octet-stream'))

    def responde(self, codigo, corpo, tipo):
        self.send_response(codigo)
        for k, v in (('Content-Type', tipo), ('Content-Length', str(len(corpo))), ('Cache-Control', 'no-store'), ('X-Content-Type-Options', 'nosniff'),
                     ('Referrer-Policy', 'no-referrer'), ('Cross-Origin-Resource-Policy', 'same-origin'), ('X-Frame-Options', 'DENY')):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(corpo)

    def log_message(self, *a):  # nomes de arquivos não ficam no terminal
        pass


def main():
    a = argparse.ArgumentParser(description='Painel financeiro local')
    a.add_argument('--porta', type=int, default=8765)
    a.add_argument('--dados', type=Path, default=AQUI / 'dados', help='pasta dos extratos (padrão: painel/dados)')
    a.add_argument('--sem-navegador', action='store_true')
    o = a.parse_args()
    if not o.dados.is_dir():
        a.error(f'pasta não encontrada: {o.dados}')
    try:
        s = ThreadingHTTPServer(('127.0.0.1', o.porta), Pedido)
    except OSError as e:
        a.error(f'não foi possível usar a porta {o.porta} ({e.strerror}). Tente --porta 8766')
    s.dados, s.hosts = o.dados, {f'{h}:{o.porta}' for h in ('127.0.0.1', 'localhost')}
    url = f'http://127.0.0.1:{o.porta}/'
    print(f'Painel em {url}\nExtratos lidos de {o.dados.resolve()}\nCtrl+C para encerrar', flush=True)
    if not o.sem_navegador:
        webbrowser.open(url)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        print('\nEncerrado')


if __name__ == '__main__':
    main()
