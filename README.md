# Financial JB

Aplicativo de finança pessoal para celular. Funciona pelo navegador, instalado na tela inicial, em tela cheia e sem internet.

Os dados ficam somente no aparelho de quem usa. Nada é enviado para fora, e nenhum dado pessoal está neste repositório.

- `docs/`: o aplicativo pronto (GitHub Pages, pasta `docs`).
- `fonte/`: o código. `original.html` é a base; `montar.py` gera `docs/`.

Montar: `python3 fonte/montar.py fonte/original.html PASTA_DAS_BIBLIOTECAS`, com os pacotes npm `pdfjs-dist@3.11.174`, `xlsx@0.18.5` e `@fontsource/poppins@6.0.0` baixados.

A cada mudança, acrescente a versão no topo de `fonte/versoes.json` (número e novidades): é o que aparece na caixa "Nova versão disponível" ao abrir o aplicativo.

## Painel financeiro local (`painel/`)

Painel para computador que lê os extratos do banco em CSV, XLSX, XLS ou OFX e mostra receitas, despesas, saldo, taxa de poupança, categorias, assinaturas e transações. É separado do aplicativo e **não** é publicado no GitHub Pages.

### Rodar

Precisa só do Python 3.8 ou mais novo. Não há nada para instalar.

```
python3 painel/servidor.py
```

O painel abre em `http://127.0.0.1:8765`. No Windows, use `py painel\servidor.py`. Para conhecer sem usar seus dados, clique em **Ver com dados fictícios**.

Opções: `--porta 8766`, `--dados /outra/pasta` (extratos fora do repositório) e `--sem-navegador`.

Sem Python, abra `painel/index.html` no navegador e arraste os arquivos para a página. Nesse modo é preciso arrastar de novo a cada abertura.

### Atualizar os dados

1. Baixe o extrato no site ou aplicativo do banco.
2. Salve em `painel/dados/` (não precisa apagar os antigos: períodos sobrepostos não contam duas vezes).
3. Clique em **Atualizar dados**.

O nome da conta sai do banco reconhecido no arquivo. Para escolher o nome, ou separar duas contas do mesmo banco, use uma subpasta por conta: `painel/dados/Itaú casal/extrato.csv`. Carregue também a fatura do cartão, para ver os gastos dela por categoria.

Para corrigir categorias, copie `painel/regras.exemplo.json` para `painel/dados/regras.json`. Cada regra é `"trecho da descrição": "Categoria > Subcategoria"`. O destino `"Transferência interna"` tira o lançamento dos totais.

### Dados e credenciais

- **Este repositório é público.** O `.gitignore` bloqueia `painel/dados/` e arquivos CSV, TSV, XLS, XLSX, OFX e PDF em qualquer pasta, menos os exemplos fictícios. Antes de um commit, confira com `git status` e nunca use `git add -f` em extratos.
- O painel não pede nem guarda senha, token ou acesso ao banco. Baixe os extratos você mesmo e não escreva credenciais em nenhum arquivo daqui.
- O servidor só atende este computador e só lê. A página não carrega nada da internet nem envia dados para fora.
- O navegador guarda apenas um código dos lançamentos marcados como "Não contar".
- Os extratos ficam no disco sem criptografia. Em computador compartilhado, use uma pasta protegida com `--dados`.

### Como os números são calculados

A validação vem antes dos cálculos e aparece em **Qualidade dos dados**.

| Situação | O que o painel faz |
|---|---|
| Arquivo idêntico, período sobreposto ou mesmo identificador do banco | Remove a repetição |
| Lançamentos iguais no mesmo arquivo | Mantém e pergunta: podem ser duas compras |
| Linha com data ou valor inválido, data futura | Deixa fora e mostra a linha |
| Saldo do extrato que não fecha | Avisa onde está a diferença |
| Mês em andamento, sem dados de uma conta ou com começo, meio ou fim faltando | Marca como incompleto e deixa fora de "Meses completos" |
| Pagamento de fatura | Não soma se a fatura do cartão foi carregada; senão, conta como despesa |
| Mesmo valor saindo de uma conta e entrando em outra em até 3 dias, por Pix, TED ou transferência | Trata como transferência interna |

- Saldo líquido = receitas − despesas. Taxa de poupança = saldo ÷ receitas.
- Aplicações e resgates aparecem como investimento e não entram em receitas nem despesas.
- Estorno diminui a despesa da categoria. Compra no cartão conta no mês da compra, não no do pagamento.
- Recorrência: mesmo nome em intervalos regulares por 3 meses ou mais (2 para assinaturas conhecidas).
- Mês incompleto, recorrência e categoria são deduzidos por regras; confira antes de tomar decisões. PDF não é lido no painel.

### Código e testes

`motor.js` lê, valida e calcula; `app.js` desenha a tela; `servidor.py` entrega os arquivos. O painel usa o `fonte/leitor.js` e as mesmas categorias do aplicativo, copiadas em `motor.js`: ao mudar as de `original.html`, atualize também lá. O Chart.js 4.4.9 está em `painel/lib/`.

```
node --test painel/testes/motor.test.mjs
```
