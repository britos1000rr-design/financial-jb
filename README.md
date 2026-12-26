# Financial JB

Aplicativo de finança pessoal para celular. Funciona pelo navegador, instalado na tela inicial, em tela cheia e sem internet.

Os dados ficam somente no aparelho de quem usa. Nada é enviado para fora, e nenhum dado pessoal está neste repositório.

- `docs/`: o aplicativo pronto (GitHub Pages, pasta `docs`).
- `fonte/`: o código. `original.html` é a base; `montar.py` gera `docs/`.

Montar: `python3 fonte/montar.py fonte/original.html PASTA_DAS_BIBLIOTECAS`, com os pacotes npm `pdfjs-dist@3.11.174`, `xlsx@0.18.5` e `@fontsource/poppins@6.0.0` baixados.

A cada mudança, acrescente a versão no topo de `fonte/versoes.json` (número e novidades): é o que aparece na caixa "Nova versão disponível" ao abrir o aplicativo.
