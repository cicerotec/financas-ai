# Intent: Repetir unificado no Lançar (fatia 1 da trilha B do `repetir-unificado`)

Este documento diz **o quê e por quê**; o como está no [`plan.md`](plan.md) e o roteiro verificável no [`spec.md`](spec.md). Continua o [`repetir-unificado`](../repetir-unificado/intent.md): a trilha B (redesenho)
começa aqui, pelo Lançar.

**Estado:** demo aprovada pelo dono em 2026-12-23 ([`demo-lancar-v10-repetir-unificado`](../../demos/demo-lancar-v10-repetir-unificado.html)); roteiro **aguardando aprovação**.

## Por quê

O dono não consegue lançar já com o aviso que quer. Quem decide hoje se há aviso é a **data**: só com data futura aparece a caixa **Avisar**, e ela oferece só 7, 3, 1 dia antes e no dia (não há 30 dias). O que
ele faz: lança com data futura, vai a **Futuros** e usa **Prever próximas datas** ou **Tornar recorrente**, onde a tela Avisar é completa (Outro prazo, até 30 dias). Ou seja, o Lançar não serve para o que ele
faz, e o mesmo assunto está desenhado em três lugares (a caixa Avisar e os blocos de Repetir do formulário, a linha Recorrente, e a tela cheia do Prever).

## O que queremos

1. **Uma linha só, `Repetir`, em "Mais" do Lançar**, que abre a tela da demo aprovada: o seletor **Só este · N vezes · Recorrente**, o intervalo, "Repetir quantas vezes" e a linha **Avisar**, que abre a **mesma
   tela Avisar** do Prever (com "Outro prazo", até 30 dias). Lançar já com repetição, recorrência e aviso, sem passar por Futuros.
2. **A data deixa de esconder a tela.** A linha **Repetir** aparece sempre. O que a data ainda decide está dito na própria tela:
   - **Só este:** o aviso só vale com data **futura** (lançamento de hoje ou do passado já aconteceu; não há o que avisar). A linha Avisar fica apagada, com o motivo.
   - **N vezes e Recorrente:** o aviso aparece em **qualquer data**, porque vale para as **cópias**.
3. **Abrir com o aviso desligado** (decisão do dono, 2026-12-23), como o Lançar de hoje.
4. **O servidor decide o que o aviso faz no lançamento que está sendo criado**, não a tela: lançamento novo que não é previsto não guarda aviso; na recorrência, o aviso escolhido vai para a primeira
   cópia mesmo que o original seja de hoje. Isto resolve a premissa **P1** do [`inventario`](../repetir-unificado/inventario.md) (o Recorrente herdava o aviso do original porque o Lançar escondia o aviso fora
   da data futura).

## Limites (o que fica de fora)

- **Histórico e Futuros** (Prever, Estender, Tornar recorrente, Parar recorrência, lote): **fatia seguinte**. A demo v10 mostra a mesma tela aberta por eles só como desenho; ela **não cobre** o menu de ações,
  o Estender, o Parar nem o lote, então não basta como demo desses gestos.
- **Editar um lançamento** e **Copiar**: o formulário de edição continua como hoje (caixa Avisar só com data futura, sem Repetir); a demo aprovada não cobre a edição. Copiar abre um formulário novo e limpo,
  portanto já usa a linha nova.
- **Nenhuma rota, campo ou chave nova** no DynamoDB nem na API. O que muda no servidor é uma regra sobre um campo que já existe (`aviso`) na criação (`POST /tx`).
- Não muda o que o servidor faz com datas, séries e a rotina da recorrência.

## Custo (vai na demo e se repete aqui)

Quem só quer avisar passa por uma tela a mais; "Repetir quantas vezes" passa a ser **além deste** (no Lançar de hoje é "Total de ocorrências, com este"); o **Concluir** é um toque antes do Salvar; a tela cheia
cobre o formulário.

## Pronto quando

- O Lançar (novo e cópia) tem a linha Repetir e não tem mais Repetir, Recorrente nem a caixa Avisar soltos; a tela se comporta como a demo, nos dois tamanhos e nos dois temas.
- Lançar com N vezes, Recorrente e aviso de 30 dias funciona sem ir a Futuros.
- O servidor descarta o aviso de lançamento novo que não é previsto e leva o aviso da recorrência para a primeira cópia, com testes.
- `padrao-de-telas.md`, `guardrails.md`, o `inventario` e o spec da recorrência ficam em dia na mesma entrega.
