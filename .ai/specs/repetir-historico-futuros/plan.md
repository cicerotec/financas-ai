# Plan: botão único Repetir em Histórico e Futuros

Como construir o que o [`intent.md`](intent.md) pede, a partir do código de hoje (`web/js/app.js`, `web/recorrencia.js`). O roteiro verificável é o [`spec.md`](spec.md). Demos aprovadas:
[`demo-historico-v6-repetir`](../../demos/demo-historico-v6-repetir.html) e [`demo-futuros-v5-repetir`](../../demos/demo-futuros-v5-repetir.html).

**Estado:** rascunho para aprovação (2026-12-23). **Sem exceção às regras de privacidade e isolamento** (ver o fim). Sem campo, chave ou rota nova; **sem mudança no `backend/`**.

## Decisões já tomadas pelo dono (2026-12-23)

- Um botão só, **Repetir** (resposta à pergunta 1 do `repetir-unificado`); a tela é a do Lançar (v11), com duas posições.
- **Estender série** é o mesmo botão (ícone e nome de sempre quando há série), não uma posição da tela.
- Ícone do botão único: as **setas de repetir**. **Parar recorrência** continua no lugar 5.
- O aviso abre **do lançamento, senão desligado**.
- Lote, fatura e aviso padrão do Cartão ficam como estão (perguntas 3 e 8).

## Decisões que tomei e o dono aprovou ao aprovar as demos

- **Já recorrente → só N vezes.** Se `l.recorrente` (o servidor manda), a tela não oferece Recorrente (o servidor recusa marcar de novo: "o lançamento já é recorrente").
- **Sem permissão de alterar → só N vezes.** Tornar recorrente grava uma marca no lançamento (o servidor recusa com `ErrSoDono` para membro em lançamento alheio); a posição Recorrente só aparece quando `podeMexer(l)`.
  Prever, que só cria lançamentos novos, não exigia isso e continua assim.

## Onde o código está hoje

| Fato | Onde | Consequência |
|---|---|---|
| As ações do evento: `prever` (ou `estender` se há série) e `tornarRec` (só `podeMexer` e sem `recorrente`); `pararRec` na ponta | `acoesDoEvento`, `web/js/app.js:2403` | Os dois primeiros viram `repetir`; `pararRec` fica |
| Lugares fixos da tabela: `prever` 4, `avisar` 4, `recorrente` 5, `pararRec` 5 | `LUGAR_ACAO`, `app.js:2439` | `repetir` ocupa o 4; o 5 fica só com `pararRec` (nenhum ícone muda de coluna) |
| O gesto chama `preverLancamento` (lê lançamentos e previstos, acha a última da série, abre `abrirPrever`) ou `abrirRecorrencia` | `app.js:abrirRecorrencia`, `abrirPrever`, `preverLancamento` e o despacho em `:3115` | Passam por **uma** função, `abrirRepetirLancamento(id)`, que lê o mesmo que `preverLancamento` hoje |
| Três telas principais hoje: Prever/Estender (`pvTelaPrincipal` e `pvTelaRepetir`), Tornar recorrente (`pvTelaRecorrente` e `pvTelaRepetirRec`) e a do Lançar (`pvTelaLancar`, `pvTelaIntervalo`) | `app.js:213-230` (Tornar recorrente), `:389-428` (Lançar), `:429-470` (Prever/Estender) | Ficam **uma**: a do Lançar generalizada (`pvTelaRepetirUnica`) |
| `pvCriar` cria cópias em loop (`criarEventos`, um `POST /tx` por cópia) e `ativarRecorrencia` chama `db.marcarRecorrencia(id, dataEvento, meses, aviso)` | `app.js:590`, `:231` | As duas gravações continuam; só mudam de quem as chama |
| `pv` serve ao Lançar (`pv.lancar`), Prever/Estender, Tornar recorrente (`pv.rec`), lote (`pv.lote`) e fatura (`pv.fatura`) | `app.js:357+` | Saem os modos Prever/Estender e Tornar recorrente; entra `pv.repetir` com `origem: 'form' \| 'lancamento'` |
| O servidor aceita o aviso na recorrência (`POST /recorrencias`: `null` sem aviso, omitido herda) e descarta o aviso de lançamento criado que não é previsto (S1 da fatia 1) | `backend/service/recorrencias.go`, `lancamento.go` | Nada a mudar; a tela só conta quantas cópias têm data futura |

## Desenho (só front)

- **Ações** (`acoesDoEvento`): sai `prever`/`tornarRec`; entra `{k:'repetir', i: l.serie ? 'estender' : 'repetir', t: l.serie ? 'Estender série' : 'Repetir'}` para quem não é transferência (com `bloq` por meio
  desativado, como hoje). `ICONES_ACAO.repetir` = as setas; `LUGAR_ACAO.repetir = 4`. O despacho (`app.js:3115`) troca as duas linhas por `if(acao==='repetir') abrirRepetirLancamento(id)`.
- **Abertura** (`abrirRepetirLancamento`): `await lerDadosParaDuplicados()`, acha a base (a última da série, se há) e monta `pv = {repetir:true, origem:'lancamento', base, ctx, ...}`; `modo` começa em N vezes. A posição
  Recorrente só existe se `podeMexer(l) && !l.recorrente && !l.serie`. Aviso inicial: o do lançamento, senão desligado (`avisoInicial`, uma função, no lugar das leituras de `base.aviso`).
- **Tela única** (`pvTelaRepetirUnica`, generaliza `pvTelaLancar`): o mesmo desenho do Lançar; o que muda por `origem`: contexto (formulário ou lançamento; "A partir de:" no Estender), seletor (só se há as duas
  posições), data base (campo Data ou `dataEvento` da base), interruptor de numeração de parcelas e card de duplicados (N vezes, só `origem: 'lancamento'`), rodapé (**Concluir** no Lançar; **Criar N eventos** ou
  **Ativar recorrência** no lançamento). `pvCalcular` devolve cópias, duplicados e erro para as duas origens (hoje há dois cálculos: o do Prever e o do Lançar).
- **Gravação:** `Criar N eventos` = `pvCriar` como hoje (um `POST /tx` por cópia, aviso em cada); `Ativar recorrência` = `db.marcarRecorrencia` como hoje (aviso `null` se desligado). O toast e as mensagens de erro
  são os de hoje.
- **Sai do código:** `abrirPrever`, `preverLancamento`, `abrirRecorrencia`, `ativarRecorrencia`, `novoPvRec`, `pvTelaRecorrente`, `pvTelaRepetirRec`, o ramo Prever/Estender de `pvTelaPrincipal`, `pvTelaRepetir` e
  `pvBarra`, e a nota própria de cada um em `pvTelaAvisar`. Fica: lote (`pv.lote`), fatura (`pv.fatura`), `pvTelaAvisar` com as notas de cada uso, as rodas e `criarEventos`.
- **Camadas do botão voltar:** iguais (`pv`, `pv.tela`, `pv.sheet`). Seta e Esc fecham sem criar.
- **Demos como referência:** o que a demo mostra é o que o app faz; qualquer desvio se avisa ao dono antes do PR (memória "Igual à demo").

## Premissas (guardrail de 2026-11-03)

| # | Premissa | Depende de | Se a outra deixar de valer |
|---|---|---|---|
| P6 | O botão voltar do celular conta `pv`, `pv.tela` e `pv.sheet` | o estado global `pv` | trocar o modo sem manter a contagem faz o voltar fechar o app (teste de camadas) |
| P7 | Transferência não tem Repetir (o servidor recusa recorrência de transferência) | `transferParId` | a ação não pode aparecer para transferência |
| P8 | "Parar recorrência" só na ponta (`recorrenciaDe`, lê `recAtivas`) | `GET /recorrencias` | sem a leitura das recorrências a ação some; fica como hoje |
| P9 | Estender precisa dos lançamentos **e** dos previstos carregados | `lerDadosParaDuplicados()` | sem ela a "última da série" é a errada; a abertura continua lendo |
| P10 | A tabela do computador tem seis lugares fixos | `LUGAR_ACAO` | `repetir` fica no 4 e `pararRec` no 5: nenhum outro ícone anda |
| N1 | "Já recorrente" é `l.recorrente`, um fato que o **servidor** manda | o campo no lançamento | a tela só deixa de mostrar uma posição; quem recusa é o servidor |
| N2 | Quem não pode alterar o lançamento (membro, lançamento alheio) só vê N vezes | `podeMexer(l)` | só esconde; o servidor recusa de qualquer jeito (`ErrSoDono`) |
| N3 | Em N vezes a nota diz quantas cópias têm data futura e serão avisadas; o servidor descarta o aviso das que não são futuras | S1 da fatia 1 | em Histórico (data passada) boa parte das cópias pode não ser avisada; a tela diz "k de n" |
| N4 | O aviso abre do lançamento (antes o Tornar recorrente abria ligado) | decisão do dono | quem estava acostumado com o aviso já ligado liga com um toque |

**Revisão independente:** dispensada pelo dono em 2026-11-13; as premissas foram levantadas lendo o código. Se o dono quiser a revisão nesta feature, é só pedir.

## Riscos

- **A tela única passa a servir a duas origens:** um erro numa quebra as duas. O teste cobre o HTML e o corpo das chamadas das duas origens.
- **Remover cinco funções de uma vez:** o teste de código procura as funções removidas e falha se uma voltar.
- **Estender com dados não carregados:** a abertura espera a leitura (P9); se falhar, a tela não abre e avisa.
- **Menu do celular e ícones da tabela têm dois caminhos:** o teste confere a lista de ações para os quatro tipos de lançamento.

## O que muda quando houver milhares de usuários desconhecidos

- **Custo:** nada novo. Cada cópia de N vezes é um `POST /tx` (limite de 36 por vez); a recorrência é um item de aviso por recorrência, sem limite por espaço (pendência do item 65, já registrada).
- **Privacidade (LGPD):** nada novo é guardado, enviado ou lido; o aviso continua levando só a contagem.
- **Isolamento:** o `sid` vem do token; nenhuma rota nova.
- **Abuso:** as validações do servidor (`ValidarTx`, `ValidarAviso`, intervalo e quantidade) continuam as mesmas.

## Exceções às regras do `AGENTS.md`

Nenhuma.

## Documentos a atualizar na entrega

`.ai/padrao-de-telas.md` (Histórico v6 e Futuros v5 viram o padrão; tabela de ações e ícones; lugares da tabela), `.ai/guardrails.md` (resumo), `.ai/specs/repetir-unificado/inventario.md` (E6 a E9) e `plan.md`
(perguntas 2, 3, 7 e 8), `.ai/specs/recorrencia/spec.md` (Telas), `.ai/eventos-futuros.md` (Prever, Estender e Tornar recorrente). O `BACKLOG.md` só quando o dono pedir.
