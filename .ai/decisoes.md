# Decisões de produto fechadas e descartadas

Decisões pequenas que não pertencem a um documento de assunto. As de arquitetura estão em
[`arquitetura.md`](arquitetura.md), as de permissão em [`security.md`](security.md) e as de hospedagem em
[`hospedagem.md`](hospedagem.md).

## Histórico de versões: a versão só nasce na alteração (2026-10-23)
Fechado com o dono; o raciocínio está em [`specs/historico/plan.md`](specs/historico/plan.md) (decisão 8).
- **Criar e importar `id` novo não gravam versão.** Um lançamento é um lançamento; quem criou e quando já estão nele.
- **A versão 1 nasce na primeira edição, exclusão ou sobrescrita**, com o estado de antes, junto da versão 2. Na tela ela
  chama-se **"Original"** (só o texto; o valor `insert` no banco não muda).
- Importar um `id` que já existe é sobrescrita e continua gravando versão.
- **Exceção (escolhida pelo dono):** a criação ou importação que exigiu confirmação de mês fechado grava a versão 1 com a confirmação.
- **Ocultar** continua sendo edição e gerando versão. O que ocultar significa para o saldo fica para o item 40 do BACKLOG.
- As versões `insert` de importações anteriores ficam; o dono pode apagá-las no DynamoDB, só as de lançamentos nunca alterados.
- Perde-se o rastro de quem importou e quando. Não cria chave nem campo no DynamoDB.

## Futuros, status e números no servidor (2026-10-18; decididas, nada implementado)
O raciocínio completo está em [`arquitetura.md`](arquitetura.md), nas seções "Saldo e totais calculados no servidor" e
"Futuros, status e saldo no servidor". Resumo do que foi fechado com o dono:
- **O front não calcula verdade.** Mostra, e no máximo calcula para exibir (Tendências). O servidor rejeita número
  derivado vindo do cliente. Motivo: o navegador fica no computador de quem usa, e qualquer um pode trocar a conta.
- **Marcador `previsto` no lançamento** no lugar dos status `PREVISTO`, `TRANSFERINDO` e `CREDITANDO`. O lançamento
  futuro tem o status real; o marcador só o tira do saldo e do total do Histórico até ser confirmado. **Campo novo no
  Dynamo: `previsto`, booleano gravado só quando ligado (aprovado em 2026-10-24).** Foi descartado manter o status `PREVISTO` (a tela de Futuros não mostraria o status real) e
  descartado ter data de congelamento (a tela não precisa; o servidor entrega cada aba pronta).
- **Quem liga o marcador (2026-10-24):** o servidor, em todo lançamento com data depois de hoje; o Prever e o "Repetir ao
  lançar" também criam previstos.
- **Atrasados (2026-10-24):** os previstos vencidos **continuam em Atrasados, dentro de Futuros**, como hoje. O Histórico só
  mostra o que já aconteceu (nunca um previsto). O mesmo critério alimenta o aviso do Telegram. Saem do front o resumo "A pagar e A receber"
  e o saldo por mês de Futuros que ele soma hoje; o servidor manda o que for mostrado.
- **Confirmar (demo aprovada em 2026-10-24):** gesto A, com janela de **Valor**, **Data** e **Status**, cada um já preenchido
  e alterável. Textos: **Confirmar**, "Já paguei" (saída) e "Já recebi" (entrada). Botão verde na tabela do computador.
  Aviso de 6 s com Desfazer. Em mês fechado a data sugerida é hoje. O gesto B (direto, um toque) foi descartado.
- **Status (2026-10-24, regra do dono): o front não trata status de forma nenhuma.** O backend manda a lista (`["PAGO",
  "CREDITO"]` no corte; no futuro `PIX`, `DREX`, `DEBITO`...); o front só exibe a lista, guarda a escolha e a devolve como veio
  (o texto da opção). A lista fixa de `app.js:5` deixa de existir e um teste de CI barra nomes de status em `web/`. O servidor
  manda pronto o que o front deduzia: `previsto`, `bancos[].cartao`, `excluirDoTotal`, a fatura efetiva. `CREDITO IN` e
  `CREDITO EX` não entram na lista de escolha (o `faturaAjuste` os substitui) e só aparecem, como texto, nos registros antigos.
- **Status, meios e o passado (2026-10-24):** **não há data de corte global**; cada coisa tem a sua vigência. O catálogo de status tem uma entrada por nome
  e a marca **selecionável** (nenhum sai dele); `desde` e `ate` só sugerem a lista de uma data. **O passado é do usuário**: qualquer status selecionável
  vale em qualquer data (um `PAGO` de 2018 pode virar `PIX`), por um registro por vez pelo app; a trava de data segue o **efeito no saldo** (`PAGO` para `PIX`
  não é travado) e o histórico de versões torna tudo reversível. Não há troca em massa por admin (item 44 removido em 2026-10-27). O status é mostrado como **forma de pagamento**
  (`PIX`, `DEBITO`, `DREX`, `CRIPTO` são formas; o saldo mora no meio). O `banco` é mostrado como **meio de pagamento** por um de-para em `domain/`, sem mudar o
  Dynamo; **o dono cria e desativa meios** pelo app (item 43). O dono **não criou status além dos sete padrão**. O Histórico sai do servidor pronto: rótulo e cor, filtros
  de status **do uso no período**, **sem total** (o total da lista e a soma por mês saem da tela até o item 42). O saldo **não é calculado desde o começo dos dados**: o que é anterior ao início do controle do banco é histórico e não entra na conta nem na leitura da tabela (`arquitetura.md`, "Início do controle e fechamento verificado"). **O `PREVISTO`
  antigo continua previsto**, em Atrasados.
- **Status e cores de status:** o app não cria nem edita status. A cor por status continua como está. `salvarListas` segue
  gravando bancos, cores, aparência e ordens; o servidor ignora o que mude em status.
- **Ordem do trabalho (2026-10-24):** primeiro o item 40 (saldo, fechamento e conferência no servidor), depois o 33a (faturas do
  cartão) e por último o 41 (Futuros e status). O front só deixa de tratar status quando para de somar. O 33 é fatiado: a fatia b
  (cartão como entidade própria, trava da fatura conferida, migração do `faturaAjuste`) fica para depois. Specs em
  `specs/saldo-servidor/`, `specs/fatura-servidor/` e `specs/futuros-previsto/`.
- **Lançamentos antigos** com os três status antigos **ficam como estão** (eram só previsões): continuam em Futuros, os do
  passado em Atrasados, até alguém tratar (2026-10-24). Sem migração em massa; nada é regravado. Ao confirmar um deles, a
  janela abre com o primeiro status da lista do servidor escolhido (hoje `PAGO`).
- **`CREDITO IN` e `CREDITO EX`** já estão resolvidos pelo `faturaAjuste`. O **`PAGO`** é desmembrado pelo item 56 (decidido em 2026-11-02, `specs/formas-de-pagamento/`): entram **PIX**, **DEBITO**, **DINHEIRO** e **TED**, em ordem de uso com o `PAGO` no fim (selecionável, não mais o padrão), todas válidas para entrada e saída, contando no saldo como o `PAGO` e sem nada novo no Dynamo. **BOLETO** (é o documento, o meio é PIX, DINHEIRO ou CREDITO) e **RECEBIMENTO** (o tipo `entrada` já diz) ficaram de fora. DREX, CRIPTO e outros virão como entradas novas do catálogo, em versões futuras. O **`CONTAS`**
  (transferência entre bancos, `transferParId`) **fica como está** (decidido em 2026-11-02): não é selecionável (só o servidor o grava, nas duas pontas da transferência), conta no saldo e fica fora do total, e nada nas formas novas o toca.
- **Admin** é um complemento ao dono (poderes reduzidos em tela, acesso total internamente); não é decidido agora. Poder
  de mexer em catálogo de status e módulos (PIX, DREX, cripto) seria dele no futuro.
- **Em aberto para o spec:** como o servidor encontra todos os previstos sem depender dos 1000 lançamentos mais recentes; o que o Prever faz com o "Status das cópias".
- **Aprovado em 2026-10-24:** o nome do campo do marcador é `previsto`; o atributo `ativoAte` (data AAAA-MM-DD, ausente = ativo) em `CFG#SALDOS.porBanco[meio]` para o item 43; o
  **total do Histórico sai até o item 42**.

## Nomes na tela: "meio de pagamento" e "forma de pagamento" (2026-11-07)
O nome mudou: o que o código e o DynamoDB chamam de `banco` passa a se chamar **meio de pagamento** na tela, e o que chamam de `status` passa a se chamar **forma de pagamento**.
O de-para já existia para o catálogo de status e para Listas (ver "Status, meios e o passado", acima); esta decisão estende o nome a **todos** os rótulos visíveis.
- **Só o texto da tela muda.** `banco` e `status` continuam como nomes de campo no DynamoDB, na API (JSON), no Go e nos ids do HTML (`fBanco`, `fStatus`...). Nada é renomeado no banco de dados
  (regra de `guardrails.md`: chave ou campo só se discute com o dono) e não há migração.
- **Rótulos sempre por extenso**, "Meio de pagamento" e "Forma de pagamento", em campos, filtros, seções, janelas **e cabeçalhos de coluna** (Futuros, Histórico e a verificação de arquivo), sem abreviar
  (decidido pelo dono em 2026-11-07). Em Futuros e Histórico (computador) as duas colunas ficam **iguais, 150 px cada** (antes 90 e 140, desproporcionais); no Lançar do celular o rótulo da linha passa de 72 para 84 px e quebra em duas linhas.
- **"Banco" no texto só quando é de fato o banco de dados.** O extrato não é só de banco (o `SODEXO-REF-IBM` é vale-refeição): "extrato do banco" vira **"extrato do meio de pagamento"**.
- **O que não muda de nome:** "banco de dados" (a tecnologia) e os nomes de coluna da planilha de importação e exportação (`BANCO`, `ST`), que são o formato do arquivo.
- **Onde vale nos documentos:** nos documentos vivos (`guardrails.md`, `padrao-de-telas.md`, `ux.md`, `arquitetura.md`) o termo de tela passa a ser o novo, com o nome de campo entre crases
  quando for o campo. As specs e demos já fechadas ficam como estão, como registro do que foi decidido na época.
- Não tem relação com o item 58 (meio desativado), que segue em análise à parte.
- **Meio desativado (item 58), decidido pelo dono em 2026-11-08:** desativar é **encerrar** a conta: só a partir de hoje, com saldo zero e sem nenhum evento (previsto, futuro, recorrência, fatura em aberto, aviso, pagador);
  depois disso nada novo entra (o R9 do item 43 foi revogado), exceto importar registros anteriores à `dataInicio`; o meio some de Saldos, Cartão e Futuros e fica só no Histórico, com marca. Remover aceita meio com
  lançamentos todos excluídos; restaurar valida o meio. O meio que continua existindo mas não aceita eventos novos é outro conceito, o **congelar**, no item 59. Detalhe no `BACKLOG.md`, item 58.

## A aba "Cartão" passa a se chamar "Cartão de crédito" (2026-11-09)
Pedido do dono: "Cartão" era genérico e se confundia. Demos aprovadas: `demo-cartao-v3-nome`, `demo-menu-v3-nome` e `demo-configuracoes-v2-nome`.
- **Onde vale:** o item do menu ⋮, a aba do computador, o título da tela, a seção de Configurações (antes "Cartão", fechamentos da planilha) e toda frase que cita a aba, no app e nas mensagens do servidor.
- **Só o texto muda.** O id da aba (`data-tab="cartao"`, `#tab-cartao`), o endereço `#cartao`, as rotas `/cartoes` e os nomes no código e no DynamoDB ficam como estão.
- **Descartado: "Faturas".** Fora do app, fatura também é a conta de luz ou de telefone (que mora em Futuros), e a palavra ficaria ao lado de "Futuros" no menu, com duas letras de diferença.
- **Custo aceito:** no cabeçalho do celular o título corta com reticências até 390 px de tela ("Cartão de créd…") e cabe inteiro a partir de 412 px; em Configurações, em 320 e 360 px o título da seção quebra em duas linhas e o resumo corta. Um título curto só para o celular foi oferecido e não foi escolhido.
- **Ajuste de 2026-11-09 (pedido do dono):** o `BACKLOG.md` passou a dizer "Cartão de crédito" onde cita a aba, e cada demo-padrão ganhou a versão seguinte com o assunto `nome` (só o nome da aba; lista em `padrao-de-telas.md`). As specs, as versões anteriores das demos, as explorações e `demos/arquivo/` continuam com "Cartão", como registro da época.

## Desenvolvimento a partir de histórias (2026-12-26)
Pedido do dono; a regra está em [`guardrails.md`](guardrails.md) ("Histórias" e "Git").
- **Uma história é um arquivo só**, `.ai/historias/<assunto>.md`. Não há mais `intent.md`, `plan.md` nem `spec.md`; `.ai/specs/` fica como registro do que foi feito antes.
- **Uma história pode ter vários PRs.**
- **A revisão das premissas por agente independente é perguntada ao dono** em cada história.
- **Padrão de branch é padrão:** branch imposta pelo ambiente de uma ferramenta não é usada; só se pergunta para sair do padrão.

## Toda rota é descrita numa seção API (2026-11-19, ajustado em 2026-12-26)
Pedido do dono, registrado em [`guardrails.md`](guardrails.md) ("Histórias").
- **Regra:** toda história que cria, muda ou remove uma rota tem uma seção **"API"** (antes de "Testes"), com método, caminho, corpo, resposta e todos os status, a ação em `auth/authz.go`, quem pode chamar e o rótulo no log.
- **Motivo:** não há gateway nem documento central de rotas, então o contrato de cada rota vive no documento que a criou (a história, ou o `spec.md` nas rotas antigas), e a seção é a **prova das rotas**.
- **Índice único das rotas (aprovado pelo dono em 2026-11-19):** como o contrato de cada rota vive no documento da sua feature, falta uma visão única do que existe hoje. [`api.md`](api.md) é essa visão, **uma linha por rota** (ação em `auth/authz.go`, owner, member, token e o documento de origem), e **toda rota criada, mudada ou removida muda uma linha dele no mesmo PR**. O teste `backend/api_doc_test.go` compara o índice com o código (a mesma função `rotular` que dá o rótulo do log) e **falha o `go test ./...`**, e por isso o CI e o deploy, se uma rota existir sem linha, se a linha não existir no código ou se a ação ou a decisão de papel divergirem de `auth.Permitido`.
- **O que o índice não faz:** não documenta corpo nem resposta (isso é a seção "API"), não cobre os eventos do EventBridge (`avisos`, `combos`, que não são rotas) e não gera OpenAPI nem coleção do Postman. Desenho, limites e como o teste foi conferido: [`bmad/api-indice/`](bmad/api-indice/README.md).

## Outras decisões
- Descartado: bloquear duplicidade por conteúdo (a mesma compra pode ter outro horário e outra descrição).
- Atualização da tela por gatilho (foco da aba, troca de aba, antes de salvar, botão Atualizar, checagem lenta de 3 a
  5 min). **Sem temporizador curto** (15 s foi descartado).

## Aviso ao tornar recorrente um previsto (2026-12-23)
O aviso escolhido em "Tornar recorrente" vale para o lançamento marcado, quando ele é previsto e ainda não venceu, e para as cópias. Data que já passou (acontecido ou atrasado) não ganha aviso. Depois
disso cada registro é independente, e a cópia seguinte nasce da anterior (spec `recorrencia`, R17 e R19). Substitui a regra de 2026-10-30, em que o original não mudava.
