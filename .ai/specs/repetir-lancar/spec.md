# Spec: Repetir unificado no Lançar

Roteiro verificável do [`intent.md`](intent.md) e do [`plan.md`](plan.md). Demo: [`demo-lancar-v10-repetir-unificado`](../../demos/demo-lancar-v10-repetir-unificado.html) (aprovada em 2026-12-23).

**Estado:** aprovado pelo dono e implementado em 2026-12-23 (servidor S1/S2 com testes em `backend/repetir_lancar_test.go`; tela em `web/js/app.js`, testes em `web/repetir-lancar.test.js`). Falta a conferência do dono no `dev` (RL-F11). Regras de tela (T) e de servidor (S). Cada premissa do `plan.md` tem a sua regra (P1 → S2; N1 → S1; N2 → T11 e S1; N3 → S1 e T10; N4 → T12; N5 → T15; N6 → T6).

## Revisão de 2026-12-23 (teste do dono no dev): "Só este" saiu da tela

O dono testou e viu que **Só este** abria a tela sem efeito (a linha continuava "Não"). Decisão dele: retirar. **Isto vale sobre as regras T1 a T13 abaixo, onde falarem de "Só este"** (a demo [`v11`](../../demos/demo-lancar-v11-repetir-avisar.html), aprovada em 2026-12-23, é o desenho final):

- A tela Repetir tem **duas posições: N vezes e Recorrente** (como em Histórico e Futuros). A linha Repetir mostra "Não" até **Concluir** guardar uma delas; o botão **Não repetir** (só com repetição guardada) volta ao padrão.
- O aviso de um lançamento **sem repetir** fica numa **linha Avisar em "Mais"** (só com data futura) que abre **a mesma tela Avisar** do Prever (prazos de até 30 dias, Insistir, dica de canal); o aviso vale ao voltar. Vale também na edição. A caixa de marcar antiga saiu. Escolhendo Repetir, a caixa some e vale o aviso da tela Repetir, em qualquer data.
- O servidor (S1 e S2) não muda. A demo v10 mostra o "Só este" e foi substituída pela **v11**, que registra esta tela.

## Regras de tela (lançamento novo e cópia)

- **T1.** Em "Mais" do Lançar **novo** há **uma** linha, **Repetir** (`fRepAbrir`), sempre visível (sem regra de data), com a frase de apoio "Repete este lançamento nas próximas datas, um número de vezes ou sem data final, e avisa."
  Não existem mais, no lançamento novo, os blocos Repetir, a linha Recorrente nem a caixa Avisar. **Na edição** a linha Repetir não aparece e a caixa Avisar continua como hoje (T15).
- **T2.** O valor da linha resume o que foi concluído: `Não` (Só este), `3× mensal` e `3× mensal · 🔔` (N vezes, com aviso), `🔁 Mensal, sem fim` e `🔁 Mensal, sem fim · 🔔` (Recorrente). O resumo só leva o 🔔 quando o aviso está ligado **e**
  vale (T7).
- **T3.** Tocar na linha abre a tela cheia **Repetir** (camada do botão voltar), com ← "Voltar sem guardar", o título, a linha de contexto (descrição, valor, forma de pagamento e data do formulário), o seletor
  **Só este · N vezes · Recorrente** (`role="radiogroup"`; a pilha em N vezes e o ícone de recorrente), os cartões do modo e o rodapé **Concluir**. Abre sempre no estado guardado (`formRep`); a primeira vez é **Só este**, 3 vezes,
  mensal, **aviso desligado**.
- **T4.** **Só este:** nota "Cria só este lançamento, sem cópias." (com "O aviso vale para ele." quando a data é futura). Sem linha de intervalo nem de quantidade.
- **T5.** **N vezes:** linha **Intervalo** (resumo, abre a tela Intervalo: Mensal, Trimestral, Semestral, Anual e "Outro intervalo" com rodas de 1 a 120 meses) e linha **Repetir quantas vezes** ("Além deste lançamento", o número à
  direita, rodas de 1 a 36). Prévia: "Cria **N** eventos: datas… (até 4 e "mais k")", "Total R$ …" e "Dia que não existe no mês vira o último (31/01 mensal: 28/02, 31/03)." Limites à vista; erro na própria tela.
- **T6.** "Repetir quantas vezes" é **além deste** (N cópias, N+1 ocorrências); o total da prévia é o valor vezes N, como no Prever. A frase "Total de ocorrências (com este)" não existe mais.
- **T7.** **Aviso:** a linha **Avisar** mostra o resumo ("Desligado", "1 dia antes e no dia, insiste depois") e abre a **mesma tela Avisar** do Prever (interruptor, prazos, "Outro prazo" de até 30 dias e 6 prazos, "Insistir", prévia
  neutra "Assim chega: a contagem…", dica de "sem canal ativo" com Ligar um canal). **Só este** sem data futura: a linha fica **apagada**, sem toque, com "Só com data futura, ou escolha Repetir ou Recorrente". **N vezes** e **Recorrente**: sempre
  ativa, em qualquer data. Ao ligar o interruptor pela primeira vez vêm marcados 1 dia antes, no dia e "Insistir". Mudar de modo mantém o aviso escolhido.
- **T8.** **Recorrente:** linha **Intervalo** (mesma tela de T5) e nota "Ao salvar, a próxima cópia nasce em **dd/mm/aaaa** e já aparece em Futuros. Depois, uma nova a cada vez que a última chega. Sem data final.
  Cada cópia leva valor, meio de pagamento, tags e nota deste lançamento." (a data é a prévia do front; quem cria é o servidor).
- **T9.** **Concluir** guarda a escolha em `formRep` e fecha; **não grava nada no servidor**. A seta ← e o voltar descartam o rascunho. Limpar, salvar, Cancelar edição e Copiar levam `formRep` a **Só este / aviso desligado**.
- **T10.** A data é lida **do formulário a cada desenho**: trocar a data (Hoje, Ontem ou o seletor) e reabrir a tela muda a linha Avisar de Só este. O "é futuro" que a tela usa é **só para mostrar**; o servidor decide (S1).
- **T11.** Em N vezes e Recorrente com aviso ligado, a nota diz **quantas das cópias têm data futura e serão avisadas** ("2 de 3 serão avisadas") e se o próprio lançamento também é avisado (só se a data é futura).
- **T12.** Camadas do botão voltar: a tela Repetir, a subtela (Avisar ou Intervalo) e a janela de rodas entram em `camadasAbertas()` e `fecharCamadaTopo()`; o voltar fecha **uma** por vez; **Esc** igual.
- **T13.** Salvar: **Só este** = um `POST /tx` (com `aviso` só se a data é futura e o aviso está ligado); **N vezes** = o lançamento com `serie` e um `POST /tx` por cópia (`quantidade` = o número da linha), cada um com o `aviso`;
  **Recorrente** = um `POST /tx` com `recorrente: {intervalo}` e `aviso` no corpo. O front **não envia** campo derivado (`previsto`, `excluirDoTotal`).
- **T14.** Cada tela lê só o que é dela: abrir a tela Repetir **não lê nada do servidor**; N vezes ao salvar lê o que lê hoje (`lerDadosParaDuplicados`); a subida do app não lê mais (`web/carga.test.js`).
- **T15.** **Edição** (`editandoId`): como hoje. A linha Repetir some, a caixa Avisar aparece só com data futura (P4 do inventário) e `iniciarEdicao` abre "Mais" sozinho se houver aviso. Transferência não tem Repetir nem Avisar.
- **T16.** Medidas, tokens e nomes do padrão: cores só por tokens; datas com ano; "Forma de pagamento" como rótulo; alvos de 56 px; tela de 560 px de coluna no computador; os dois temas; a frase de apoio e os rótulos curtos não quebram
  a linha em 320 px.

## Regras de servidor

- **S1.** `POST /spaces/{sid}/tx`: se o lançamento **criado** não é previsto (`derivar` não o marcou: a data não é depois de hoje, dia de São Paulo), o campo `aviso` do corpo é **descartado** antes de gravar e de sincronizar
  o item de aviso. A resposta é `201` como sempre (sem erro e sem `aviso` no lançamento). Vale para toda criação, inclusive as cópias de N vezes. Lançamento previsto guarda o aviso como hoje. A edição não muda nesta fatia.
- **S2.** `POST /spaces/{sid}/tx` com `recorrente`: o aviso **pedido no corpo** vai para a **primeira cópia** (`Iniciar` recebe `aviso`: `nil` herda do original, vazio = sem aviso, o mesmo que `abrir`). Original **previsto**: como hoje (a
  cópia herda o aviso dele e o original o guarda). Original **não previsto**: a cópia leva o aviso do corpo (ou nenhum, se não veio) e o original **não guarda aviso** (S1). As cópias seguintes herdam da ponta (R5 da recorrência). O aviso passado a `Iniciar` é o **já validado e normalizado** (`ValidarAviso`: dias inteiros de 0 a 30, até 6 prazos, dias ou "insistir"), nunca o bruto do corpo; `aviso: null` no corpo vale "sem aviso".
- **S3.** Nenhuma leitura nem gravação a mais (R16 da recorrência); `Iniciar` só ganha um parâmetro; `abrir` e `Marcar` não mudam de comportamento.
- **S4.** Permissões, isolamento (`sid` do token) e a trava de mês fechado não mudam. Aviso inválido continua `400` (`ValidarAviso`, antes de S1).
- **S5.** O passado não é tocado: nenhum lançamento nem item de aviso existente é alterado ou apagado pela entrega.

## API

Sem rotas novas e sem campo novo. Muda o comportamento da criação:

```
POST /spaces/{sid}/tx   { ..., "aviso"?: {dias, insistir}, "recorrente"?: {intervalo}, "serie"?: {...} }  -> 201 { lançamento sem aviso se não é previsto (S1) } | 400 | 403 | 409 (mes_fechado, confirmavel)
```

Ação em `auth/authz.go`: `tx.criar` (já existe, sem mudança); chamam o dono e o membro, com ID token; o `sub` vem do token, nunca do corpo; rótulo no log: `post tx`. `api.md` **não muda** (a linha da rota já existe; `backend/api_doc_test.go`
continua verde). Os status são os de hoje.

## Testes

| # | Cenário | Esperado |
|---|---|---|
| RL-T1 | `POST /tx` de data **futura** com aviso; de **hoje** com aviso; de **ontem** com aviso | futuro: lançamento e item de aviso; hoje e ontem: `201` **sem** `aviso` no lançamento e **sem** item em `AVISOS#ATIVOS` (S1) |
| RL-T2 | `POST /tx` com `recorrente` e aviso, data de hoje | original sem aviso e sem item; a primeira cópia com o aviso do corpo e item de aviso próprio (S2) |
| RL-T3 | `POST /tx` com `recorrente`, data futura, com aviso; sem aviso | original e cópia com aviso; sem aviso nenhum dos dois |
| RL-T4 | `POST /tx` com `recorrente`, data de hoje, **sem** `aviso` no corpo | cópia sem aviso (vazio, não "herda") |
| RL-T5 | Aviso inválido (dia fora de 0 a 30, mais de 6 prazos, vazio sem insistir) com data de hoje, com e sem `recorrente`; `aviso: null` com `recorrente` | `400`, como hoje (S4); `null` = cópia sem aviso |
| RL-T6 | Contagem de leituras e gravações do `POST /tx` com `recorrente` | igual a antes (S3, R16) |
| RL-T7 | `Marcar` (Tornar recorrente) e a rotina da recorrência | iguais a antes (R17, RC-T1 a RC-T23 continuam verdes) |
| RL-T8 | Dois espaços criando com aviso | cada item no seu `sid` (S4) |
| RL-T9 | `authz`: owner e member com `tx.criar`; leitor sem | `201`/`403` como hoje |
| RL-F1 | Tela Só este com data futura, de hoje e de ontem (`web/repetir-lancar.test.js`) | linha Avisar ativa; apagada com o texto de T7; apagada |
| RL-F2 | N vezes e Recorrente com data de hoje | linha Avisar ativa; nota de T11 com "k de n serão avisadas" |
| RL-F3 | Resumo da linha (T2) nos três modos, com e sem aviso, e com aviso que não vale | "Não", "3× mensal · 🔔", "🔁 Mensal, sem fim", sem o 🔔 quando não vale |
| RL-F4 | Concluir, ← e Limpar | `formRep` guardado; descartado; volta a Só este e aviso desligado |
| RL-F5 | Corpo e rota do salvar nos três modos, com um `db` de teste | T13; nenhum campo derivado no corpo |
| RL-F6 | "Além deste": quantidade 3 cria 3 cópias, total da prévia = valor × 3 (T6) | igual |
| RL-F7 | A tela Avisar: 6 prazos, "Outro prazo" de 30 dias, dica de canal | iguais aos de hoje (testes do Prever) |
| RL-F8 | `camadasAbertas()` e `fecharCamadaTopo()` com tela, subtela e rodas | 1, 2 e 3 camadas; fecha uma por vez (T12) |
| RL-F9 | Código: sem `htmlRepeticao`, `abrirRecorrenciaForm`, `fRecAbrir`, `fRepetirWrap`; a edição ainda tem `htmlAviso('f')` | passa; **falha** se um dos blocos voltar (quebrar de propósito uma vez) |
| RL-F10 | `carga.test.js`, `voltar.test.js`, `recorrencia.test.js`, `recorrencia-aviso.test.js`, `sem-status.test.js`, `consultas-camadas.test.js` | continuam verdes |
| RL-F11 | Conferência no `dev`, no celular (≈ 390 px) e na janela larga (≥ 1280 px), nos dois temas: lançar Só este, 3 vezes com aviso de 30 dias e Recorrente, com data futura, de hoje e de ontem | iguais à demo v10 |

## Telas

A tela é a da demo **v10** (parte da v9 do Lançar e traz o desenho aprovado da `demo-lancar-v3-repetir`). Diferenças da v3, todas por decisões posteriores: nomes "Meio de pagamento" e "Forma de pagamento"; "Avisar" sem
"Telegram"; prévia neutra do aviso; dica de canal; aviso desligado ao abrir. Quem implementar devolve ao padrão o que descobrir (demo, `padrao-de-telas.md`, `guardrails.md`) **na mesma entrega** e avisa o dono do desvio
antes do PR.

## Fora desta entrega

Histórico e Futuros (botão único Repetir, Estender série, Parar recorrência, lote, ícones da tabela do computador); a **edição** do lançamento (demo `v11`); a trilha A (teste de unicidade das telas); limite de recorrências
por espaço; avisar lançamento já criado cuja data mudou.
