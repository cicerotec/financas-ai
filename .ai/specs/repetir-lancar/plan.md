# Plan: Repetir unificado no Lançar

Como construir o que o [`intent.md`](intent.md) pede, a partir do código de hoje (`web/js/app.js`, `web/index.html`, `web/recorrencia.js`, `backend/service/lancamento.go`, `backend/service/recorrencias.go`).
O roteiro verificável é o [`spec.md`](spec.md). Demo aprovada: [`demo-lancar-v10-repetir-unificado`](../../demos/demo-lancar-v10-repetir-unificado.html).

**Estado:** rascunho para aprovação (2026-12-23). **Sem exceção às regras de privacidade e isolamento** (ver o fim). Sem campo, chave ou rota nova.

## Decisões já tomadas pelo dono (2026-12-23)

- O desenho é o da `demo-lancar-v3-repetir` (aprovado antes), sobre a base da v9 do Lançar; a demo v10 foi aprovada.
- A tela abre com o **aviso desligado**.
- Em **Só este**, aviso só com data futura; em **N vezes** e **Recorrente**, em qualquer data (o aviso vale para as cópias).
- "Repetir quantas vezes" é **além deste** (a conta do Prever).

## Perguntas em aberto (proposta que vale se o dono não contestar)

1. **Fatias:** esta é a **fatia 1 (Lançar, lançamento novo e cópia)**. Histórico e Futuros (botão único **Repetir** no lugar de Prever e Tornar recorrente, Estender, Parar recorrência, lote, seis lugares da
   tabela do computador) é a **fatia 2**, com demo própria.
2. **Edição de um lançamento** (E4) não está na demo. Proposta: **fica como hoje** nesta fatia (a caixa Avisar só com data futura, sem Repetir e sem Recorrente). Isso mantém `htmlAviso` e `atualizarCampoAviso` no
   código até a fatia 2, que traz uma demo `v11` da edição. É dívida declarada, não escondida.

## Onde o código está hoje

| Fato | Onde | Consequência |
|---|---|---|
| O Lançar tem **três** desenhos soltos: blocos de Repetir (`htmlRepeticao('fr')`, só com data futura e lançamento novo), a linha **🔁 Recorrente** (`fRecAbrir`, tela cheia só com o intervalo) e a caixa **Avisar** (`htmlAviso('f')`, só com data futura) | `web/js/app.js:128`, `:190`, `:285`, `:1969`; `web/index.html:134-140` | Os três saem do **lançamento novo**; entra uma linha só |
| A regra de data é do **front** (`dataFuturaForm()`, compara o campo Data com hoje) e só **mostra ou esconde**; o servidor decide `previsto` por data na gravação (`derivar` → `PrevistoPorData`, hoje não é futuro) | `web/js/app.js:44`; `backend/service/previsto.go:35`, `backend/domain/previsto.go:30` | O front continua calculando "data futura" **só para mostrar** (como hoje); quem decide o que o aviso faz é o servidor (S1 e S2 do spec) |
| `POST /tx` **grava o item do aviso sem olhar a data**: `criar` chama `SincronizarAviso` com o corpo | `backend/service/lancamento.go:212`; `backend/service/avisos.go:103` | Um lançamento de hoje com aviso hoje ganha item em `AVISOS#ATIVOS` que não aparece em lugar nenhum (P2) |
| `POST /tx` com `recorrente` cria o lançamento e chama `Recorrencias.Iniciar`, que **copia o aviso do original** para a primeira cópia (`aviso` nulo = herda) | `backend/service/lancamento.go:140-161`; `backend/service/recorrencias.go:58-90` | Se o original deixar de guardar o aviso (S1), a cópia perderia o aviso: `Iniciar` precisa receber o aviso explícito, como o `Marcar` já recebe |
| `Marcar` (Tornar recorrente) já sabe passar o aviso explícito e só o dá ao original previsto que não venceu (R17 do spec da recorrência) | `backend/service/recorrencias.go:58-85`, `:115-153` | É o precedente a copiar para a criação |
| A repetição "N vezes" do Lançar é montada **no navegador**: o lançamento com `serie` e **um `POST /tx` por cópia** (`criarEventos`), com o aviso em cada cópia | `web/js/app.js:211`, `:2151-2166`, `:2182-2190` | Não muda. Cada cópia passa por S1: só as de data futura guardam o aviso |
| A tela cheia (`#tc`, estado `pv`) já tem as telas Avisar, Intervalo (lista e rodas), "Repetir quantas vezes" (rodas) e a dica de "sem canal ativo" | `web/js/app.js:357-686` | **Reaproveitar**, não copiar (regra do `repetir-unificado`): o Lançar passa a ser mais um **modo** da casca, no lugar do modo "Recorrência (Lançar)" (`pv.rec.form`) |
| As quatro telas de Histórico e Futuros (Prever, Estender, Tornar recorrente, lote) **continuam** com as telas deles nesta fatia | `web/js/app.js:464-532` | A fatia 2 as junta; nesta, o que o Lançar usa vem das mesmas funções (Avisar, rodas) |

## Desenho

### Front (`web/js/app.js`, `web/index.html`, `web/css/app.css`)

- **Linha `Repetir` em "Mais"** (id `fRepAbrir`), com o resumo no valor ("Não", "3× mensal · 🔔", "🔁 Mensal, sem fim · 🔔"), no lugar de `fRepetirWrap`, `fRecWrap` e `fAvisoMount` **no lançamento novo**. Na
  edição, a linha some e a caixa Avisar de hoje continua (Pergunta 2).
- **Estado do Lançar:** `formRep = {modo:'uma'|'vezes'|'rec', qtd, meses, aviso:{on,dias,insistir}}` (substitui `formRec` e os campos `frQtd`/`frMeses`). Só existe depois do **Concluir**; ← descarta; Limpar, salvar e Cancelar edição o
  zeram (`uma`, 3 vezes, mensal, aviso desligado: `{on:false, dias:[1,0], insistir:true}`).
- **Tela:** novo modo da casca `pv` (`pv.lancar`), com `pvTelaPrincipal` desenhando o seletor, as linhas Intervalo e "Repetir quantas vezes", a linha Avisar, a prévia e o rodapé **Concluir**. A tela
  **Intervalo** (lista, "Outro intervalo") é nova, porque no Prever o intervalo e a quantidade estão juntos; a **Avisar**, as **rodas**, `tcOpcao`, `tcLinha` e a dica de canal são as de hoje. O modo `pv.rec.form` e o bloco
  `htmlRepeticao` saem (só o Lançar os usava).
- **Aviso nas três posições:** **Só este** com data futura → linha Avisar normal; sem data futura → linha apagada com "Só com data futura, ou escolha Repetir ou Recorrente" (sem janela, sem toque).
  **N vezes** e **Recorrente** → sempre normal. A tela Avisar usa como vencimento de referência a data do lançamento (Só este) ou a da primeira cópia.
- **Salvar:** `salvarLancamentoInterno` lê `formRep` no lugar de `lerRepeticao('fr')`, `lerAvisoDoFormulario()` e `formRec`:
  - `uma`: um `POST /tx` (aviso no corpo só se a data é futura e o aviso está ligado);
  - `vezes`: como hoje, `serie` no original e uma cópia por `POST /tx` (`Recorrencia.montarCopias`), com **quantidade além deste** (`qtd`) e o aviso em cada cópia;
  - `rec`: `POST /tx` com `recorrente: {intervalo}` e `aviso` no corpo (o servidor leva para a primeira cópia).
- **Botão voltar:** a tela, a subtela Avisar, a subtela Intervalo e a janela de rodas contam como camadas, pela casca que já conta (`camadasAbertas()` e `fecharCamadaTopo()`; P6).
- Remover `htmlRepeticao`, `ligarRepeticao`, `lerRepeticao`, `definirIntervalo` (se ninguém mais usar), `atualizarCampoRepetir`, `atualizarDicaRepeticao`, `abrirRecorrenciaForm`, `pvTelaRepetirRec` no ramo `form`, os ids
  `fRepetirWrap`, `fRepetirMount`, `fRecWrap`, `fRecAbrir`, `fRecValor`, e o ramo `lancar` de `avisoVisivel`/`atualizarAviso` **do lançamento novo** (a caixa fica para a edição). O teste de unicidade da trilha A
  ainda não existe; um teste novo (`web/repetir-lancar.test.js`) falha se esses blocos voltarem.

### Servidor (`backend/service/lancamento.go`, `backend/service/recorrencias.go`)

- **S1, na criação (`criar`, depois de `derivar`):** se o lançamento criado **não é previsto**, o campo `aviso` é descartado do corpo antes de gravar e de sincronizar o item (sem erro: `201` como sempre). É a
  regra do dono "não existe aviso de data de hoje ou que já passou", agora no servidor, e vale para toda criação (inclusive as cópias da repetição). As cópias da recorrência pela rotina já nascem previstas.
- **S2, na criação com `recorrente` (`Criar`):** o aviso pedido no corpo (já validado por `ValidarAviso`, que hoje só roda dentro de `criar`: chamá-lo antes, uma vez, para ler o aviso normalizado) é guardado **antes** de `criar` e passado a `Iniciar` (parâmetro novo `aviso domain.Doc`, mesma convenção de `abrir`: `nil` herda do original,
  vazio = sem aviso). Original **previsto** → `nil` (herda, como hoje). Original **não previsto** → o aviso pedido (ou vazio se não veio): vai para a primeira cópia, e o original fica sem aviso (S1).
- Nenhuma leitura nem gravação a mais (R16 da recorrência continua valendo): só deixa de gravar o item de aviso do original que não é previsto.

## Padrões de acesso (as quatro perguntas do guardrails, respondidas)

Esta fatia **não cria, renomeia nem remove campo ou chave**. Respostas por escrito:

| Pergunta | Resposta |
|---|---|
| 1. Já existe? | Sim: `aviso` e `recorrente` no `TX#`, e os itens de aviso e de recorrência em `AVISOS#ATIVOS`. Procurei em `modelo-de-dados/README.md`, `repository/avisos.go` e `service/recorrencias.go`. Nada novo. |
| 2. Quem lê, por qual chave? | Nada novo é lido. Abrir a tela **não lê nada do servidor**; salvar com N vezes lê `lerDadosParaDuplicados` como hoje. Salvar uma recorrência faz as mesmas leituras de R16 (a origem, uma vez). |
| 3. Como cresce e como sai? | Menos itens: o original que não é previsto deixa de ganhar item em `AVISOS#ATIVOS` (que "entra e não sai" até o lançamento ser excluído). Todo item continua apagável por chave exata (`Remover`). |
| 4. Precedente? | `Marcar`, que já passa o aviso explícito à cópia e só o dá ao original previsto que não venceu (R17 da recorrência). S2 copia esse desenho. |

## Premissas (guardrail de 2026-11-03)

Regra que **só funciona por causa de outra** e o que acontece se a outra deixar de valer. As do inventário (P1 a P10) e as novas desta fatia:

| # | Premissa | Depende de | Se a outra deixar de valer |
|---|---|---|---|
| P1 | (inventário) A cópia da recorrência herda o aviso do original | o Lançar só mostrava o aviso com data futura | **Resolvida aqui:** S2 passa o aviso explícito; a tela não esconde mais nada por data, e a regra mora no servidor |
| N1 | "Só este" sem data futura esconde o aviso na tela | o servidor descartar o aviso de lançamento não previsto (S1) | Sem S1, um cliente que force o corpo grava um aviso mudo e um item em `AVISOS#ATIVOS`; a tela sozinha não protege (o front não é fronteira) |
| N2 | "N vezes" avisa só as cópias com data futura, e a tela diz quantas | cada cópia ser criada por um `POST /tx` e passar por S1 | Se as cópias passassem a ser criadas por outro caminho que não olhe a data, o número da tela ("2 de 3 serão avisadas") não bateria com o servidor |
| N3 | `dataFuturaForm()` (front) concorda com `PrevistoPorData` (servidor) | o fuso: o servidor usa o dia de São Paulo; o front usa o relógio do aparelho | Perto da meia-noite, ou com o aparelho em outro fuso, a tela pode mostrar a linha Avisar ligada e o servidor descartar o aviso. O servidor vence; a tela só mostra |
| N4 | Reaproveitar `pv` para o Lançar | `camadasAbertas()` contar `pv`, `pv.tela` e `pv.sheet` (P6) | Mudar o estado sem mudar a contagem faz o voltar sair do app |
| N5 | A edição continua com a caixa Avisar | `htmlAviso('f')`, `avisoVisivel.f` e `atualizarCampoAviso` ficarem até a fatia 2 | Removê-los antes de haver demo da edição deixaria a edição sem como mudar o aviso |
| N6 | "Além deste" no lugar de "com este" | o texto de cada tela (P3) | Quem lançava "Total 4" para ter 4 ocorrências passa a digitar 3. A tela diz "Além deste lançamento" e a prévia mostra "Cria N eventos" |

**Revisão independente:** o dono dispensou o agente de revisão de premissas em 2026-11-13 (registro de sessão); estas premissas foram levantadas lendo o código acima, por quem escreve o roteiro. Se o dono quiser a
revisão independente nesta feature, é só pedir.

## Riscos

- **S1 muda uma regra de toda criação:** um cliente que mandava aviso em lançamento de hoje passa a ter o aviso descartado em silêncio. É o comportamento desejado; o teste S1 cobre os dois lados (hoje e amanhã).
- **O Lançar vira modo de `pv`:** `pv` já serve a vários modos (inventário, seção 2). Esta fatia tira um (Recorrência pelo Lançar) e põe outro, então o total não cresce; a unificação completa é a trilha A e a fatia 2.
- **Edição fica diferente da criação** até a fatia 2 (a caixa Avisar de um lado, a linha Repetir do outro): custo visível e declarado.
- **Cópias de N vezes com data passada:** a tela diz quantas serão avisadas; o servidor descarta o aviso das que não são futuras. Quem lança em 03/11 uma repetição mensal e avisa terá avisadas só as cópias futuras.

## O que muda quando houver milhares de usuários desconhecidos

- **Custo:** cada cópia de "N vezes" é um `POST /tx` (uma gravação, 5 WCU); o limite de 36 repetições por vez já existe. S1 **reduz** gravações (menos item de aviso). Não existe, no spec da recorrência, limite de
  recorrências por espaço; fica registrado como pendência do item 65.
- **Privacidade (LGPD):** nada novo é guardado, enviado ou lido. O aviso continua levando só a contagem. Nenhum dado financeiro vai a canal de terceiros por esta fatia.
- **Isolamento:** o `sid` vem do token como em todas as rotas; S2 só usa o espaço da requisição. Sem rota nova, sem enumeração nova.
- **Abuso:** o corpo de `POST /tx` já é validado (`ValidarTx`, `ValidarAviso`); S1 só remove um campo.

## Exceções às regras do `AGENTS.md`

Nenhuma. (Ver dado financeiro de terceiros, privacidade por padrão, produção intocável e isolamento não são tocados.)

## Documentos a atualizar na entrega

`.ai/padrao-de-telas.md` (a demo v10 vira a padrão do Lançar na tabela; uma linha em "Armadilhas já encontradas"; seção Lançar), `.ai/guardrails.md` (resumo do Lançar), `.ai/specs/repetir-unificado/inventario.md`
(E1 a E3 mudam; P1 resolvida) e `plan.md` (perguntas 1 e 4 respondidas), `.ai/specs/recorrencia/spec.md` (R17 e a seção Telas apontam para esta feature) e `.ai/eventos-futuros.md` se citar o Lançar. O `BACKLOG.md`
(itens 47 e 42) só é atualizado quando o dono pedir; não o li nesta tarefa.
