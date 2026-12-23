# Spec: botão único Repetir em Histórico e Futuros

Roteiro verificável do [`intent.md`](intent.md) e do [`plan.md`](plan.md). Demos: [`Histórico v6`](../../demos/demo-historico-v6-repetir.html) e [`Futuros v5`](../../demos/demo-futuros-v5-repetir.html)
(aprovadas em 2026-12-23). Tela de partida: a do Lançar ([`spec` da fatia 1](../repetir-lancar/spec.md), demo [`v11`](../../demos/demo-lancar-v11-repetir-avisar.html)).

**Estado:** implementado (2026-12-23); exceções: nenhuma. Regras de tela (T) e de dados (D). O servidor **não muda**.

## Regras de tela

- **T1. Ações.** Em Histórico e Futuros, na janela de ações do celular e nos ícones da tabela do computador, **Prever próximas datas** e **Tornar recorrente** não existem mais. Existe **Repetir** (ícone das
  setas, **lugar 4** da tabela, no lugar do Prever) para todo lançamento que não é transferência. **Parar recorrência** continua como hoje (lugar 5, só na cópia mais recente, só para quem pode alterar).
  Meio desativado deixa a ação apagada com o motivo, como as outras.
- **T2. Estender série.** Num lançamento com série o mesmo botão se chama **Estender série**, com o ícone de sempre, no mesmo lugar 4.
- **T3. Janela do celular.** A ordem fica Editar, Copiar, Repetir (ou Estender série), Parar recorrência (quando cabe), Ocultar, Excluir; "Já paguei" continua no topo em Futuros e no Histórico quando a linha
  é prevista, como hoje.
- **T4. Posições da tela.** O seletor tem **N vezes** e **Recorrente** (`role="radiogroup"`). **Recorrente só existe** se o lançamento não é recorrente, não tem série e a pessoa pode alterá-lo; nos outros casos
  não há seletor e a tela é só de N vezes. Abre sempre em N vezes.
- **T5. Título e contexto.** "Repetir" ou, com série, "Estender a série". A linha de contexto mostra descrição, valor, forma de pagamento e data do lançamento (no Estender, "A partir de:" e a última da série).
- **T6. N vezes.** Linhas **Intervalo** (o da série, no Estender) e **Repetir quantas vezes** ("Além deste lançamento", 1 a 36, por rodas), linha **Avisar**, nota "Cria **N** eventos: datas (até 4 e "mais k"),
  Total R$ …, Dia que não existe no mês vira o último…". Com parcela na descrição ("2/10") há o interruptor **Continuar a numeração das parcelas**; a quantidade respeita as parcelas que faltam e a nota diz
  "a numeração só comporta mais N". Cópias que **já existem** aparecem no cartão "k já existem: datas" com **Pular os que já existem** (padrão) e **Criar mesmo assim**.
- **T7. Recorrente.** Linha **Intervalo** e linha **Avisar**; nota "Ao ativar, a próxima cópia nasce agora, em **dd/mm/aaaa**, e já aparece em Futuros. Depois, uma nova a cada vez que a última chega. Sem data
  final. Cada cópia leva valor, meio de pagamento, tags e nota deste lançamento." (a data é prévia do front; quem cria é o servidor).
- **T8. Aviso ao abrir.** A tela Avisar (a mesma do Lançar e do Prever de hoje) abre com **o aviso que o lançamento já tem** e, sem aviso, **desligado** (ao ligar, 1 dia antes, no dia e Insistir). Mudar de posição
  mantém o aviso escolhido.
- **T9. Quantas cópias são avisadas.** Com o aviso ligado, a nota diz "Aviso: k de n cópias têm data futura e serão avisadas" (em Recorrente, "a primeira cópia será avisada"); a conta compara cada data com hoje, só
  para mostrar: o servidor decide (S1 da fatia 1).
- **T10. Aviso na Recorrente.** A nota da tela Avisar diz que vale para a primeira cópia; se o lançamento é previsto e ainda não venceu, diz que vale também para ele (desligado, ficam sem aviso), como hoje.
- **T11. Rodapé.** Um botão: **Criar N eventos** (N = o que será criado, sem os pulados; "Criando i/N…" durante) ou **Ativar recorrência** ("Ativando…"). A seta ← e o Esc fecham sem criar (e, durante a
  gravação, não fecham).
- **T12. Gravação.** N vezes: um `POST /tx` por cópia, como hoje, cada uma com o `aviso` escolhido, a série e (se numera) a descrição numerada; recorrente: `POST /recorrencias?de=` com `{id, intervalo, aviso}`
  (`aviso: null` quando desligado), como hoje. O front **não envia** campo derivado (`previsto`, `excluirDoTotal`). Mensagens de sucesso e de erro são as de hoje (o que foi criado fica como "já existem" na
  segunda tentativa).
- **T13. Camadas do voltar.** A tela, a subtela (Avisar ou Intervalo) e a janela de rodas são camadas; o voltar fecha **uma** por vez; Esc igual.
- **T14. Leituras.** Abrir Repetir lê o que o Prever lê hoje (`lerDadosParaDuplicados`, para a última da série e os duplicados) e nada além; a subida do app não lê lançamentos (`web/carga.test.js`).
- **T15. Não muda.** O lote "Tornar previstos" (e sua seleção), o aviso da fatura, o aviso padrão do Cartão, a edição e o Lançar ficam como estão.
- **T16. Medidas.** Tokens, alvos de 56 px, 560 px de coluna no computador, os dois temas, nomes "Meio de pagamento" e "Forma de pagamento", datas com ano, nenhum nome de status antigo.

## Regras de dados

- **D1.** Nenhuma rota, campo ou chave nova; nenhum arquivo de `backend/` muda; `api.md` não muda.
- **D2.** Permissões e isolamento são os de hoje: quem não pode alterar um lançamento não consegue marcá-lo recorrente (o servidor recusa); `sid` vem do token.
- **D3.** O passado não é tocado: nenhum lançamento existente é alterado por esta entrega.

## Testes

| # | Cenário | Esperado |
|---|---|---|
| RH-F1 | `acoesDoEvento` para lançamento comum, com série, recorrente (ponta e não ponta), transferência, de membro em lançamento alheio, de meio desativado | a lista de T1 a T3; sem `prever` nem `tornarRec` |
| RH-F2 | Botões da tabela (`botoesDoEvento`) para os mesmos casos | `repetir` no lugar 4; `pararRec` no 5; nenhum outro lugar muda |
| RH-F3 | Tela de um lançamento comum, de série, recorrente e de membro (HTML) | seletor com 2 posições só no comum; sem seletor nos outros (T4); título e contexto (T5) |
| RH-F4 | N vezes: datas, total, numeração com parcelas que faltam, duplicados com pular e criar | T6 |
| RH-F5 | Recorrente: nota com a data da primeira cópia | T7 |
| RH-F6 | Aviso ao abrir com e sem aviso no lançamento; mudar de posição mantém; nota "k de n" | T8 a T10 |
| RH-F7 | Corpo e rota de **Criar N eventos** (com série, numeração e aviso) e de **Ativar recorrência** (aviso objeto e `null`), com um `db` de teste | T12, iguais aos de hoje; sem campo derivado |
| RH-F8 | Rodapé: texto com e sem pulados, durante a gravação, e Esc/seta | T11 |
| RH-F9 | `camadasAbertas()` e `fecharCamadaTopo()` com tela, subtela e rodas | 1, 2 e 3 camadas; fecha uma por vez |
| RH-F10 | Código: sem `abrirPrever`, `preverLancamento`, `abrirRecorrencia`, `ativarRecorrencia`, `novoPvRec`, `pvTelaRecorrente`, `pvTelaRepetirRec` e sem as ações `prever` e `tornarRec` | passa; **falha** se uma voltar (quebrar de propósito uma vez) |
| RH-F11 | `carga.test.js`, `voltar.test.js`, `recorrencia.test.js`, `repetir-lancar.test.js`, `sem-status.test.js`, `consultas-camadas.test.js` | continuam verdes (o teste de `recorrencia-aviso.test.js` passa para a tela nova) |
| RH-F12 | Conferência no `dev`, no celular (≈ 390 px) e na janela larga (≥ 1280 px), nos dois temas: comum, série, recorrente, Parar recorrência, duplicados | iguais às demos |

## Telas

As demos **Histórico v6** e **Futuros v5** (cada uma parte da demo-padrão da tela: Histórico v5 e Futuros v4). A tela Repetir é a do Lançar v11. Quem implementar devolve ao padrão o que descobrir (demo,
`padrao-de-telas.md`, `guardrails.md`) **na mesma entrega** e avisa o dono do desvio antes do PR.

## Fora desta entrega

Lote "Tornar previstos"; aviso da fatura e aviso padrão do Cartão; edição; a trilha A; limite de recorrências por espaço.
