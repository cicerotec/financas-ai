# Componente Repetir (refatoração, sem mudança de tela)

**Estado:** implementado (2026-12-24). Exceções: nenhuma. API: sem rotas novas. Dados: sem chave nem campo novo.

## Intenção
Um componente só para a tela cheia de **Repetir** (N vezes e Recorrente) e **Avisar**: o dono muda uma vez em `web/js/repetir.js` e todo lugar que abre a tela muda junto. O componente cuida só da **tela** (e do que ela grava); a linha "Repetir ›" do Lançar e os botões das tabelas continuam no app e só chamam o componente.

## Regras
- **R1.** `web/js/repetir.js` guarda o estado (`pv`), as telas, o cálculo das cópias, a prévia, as janelas de rodas, a gravação (`pvCriar`, `ativarRecorrencia`, `pvSalvarFatura`) e os modos `repetir`, `lote` e `fatura` (`MODOS_TC`). `web/js/app.js` não tem nada disso (`web/componente-repetir.test.js`).
- **R2.** Entradas (única porta): `Repetir.abrirForm()` (linha Repetir do Lançar), `abrirAviso()` (linha Avisar do Lançar), `abrirLancamento(id)` (botão Repetir / Estender série), `abrirLote()` (Tornar previstos), `abrirAvisoFatura(f)` e `abrirAvisoPadrao(meio)`. Quem usa não conhece o `pv`.
- **R2a (2026-12-24).** O componente **não lê nem escreve o formulário do Lançar**: `abrirForm({repeticao, lancamento, aoConcluir, aoNaoRepetir})` e `abrirAviso({aviso, lancamento, aoConcluir})` recebem uma foto (`lancamento`: descrição, valor sem sinal, forma, data ISO, `dataFutura`) e devolvem o resultado por callback; `formRep`, `formAviso` e a linha-resumo ficam no app (`fotoDoLancamentoForm`). `web/componente-repetir.test.js` falha se `repetir.js` voltar a ler campo `f…` ou `formRep`/`formAviso`.
- **R2b (2026-12-24).** **Parar recorrência** também é do componente: `Repetir.parar(id)` pergunta, grava (`DELETE /recorrencias/{id}`) e manda reler as recorrências; só vale na ponta da recorrência (`recorrenciaDe`). O botão da tabela só chama. A lista de recorrências ativas (`recAtivas`, carga, chip 🔁) segue no app, que é leitura de dado das telas.
- **R3.** O que o componente precisa do app (dados, avisos, formulário do Lançar) entra uma vez por `Repetir.configurar` (objeto `A`, `get`/`set` para os `let`). O teste falha se o componente usar algo que o `configurar` não oferece.
- **R4.** Telas de fora usam a casca com `Repetir.abrir(rotulo, {externo:{tela, voltar, clique, muda}})` (hoje só Paga a fatura). O botão voltar do celular conta camadas por `Repetir.camadas()`.
- **R5.** Os blocos visuais (cabeçalho, linha, interruptor, opção, roda) são de `web/js/telacheia.js`.
- **R6.** A tela fica igual à demo aprovada (Lançar v12, Histórico v6, Futuros v5): só o lugar do código muda.

## Fora do componente (de propósito)
Linha-resumo "Repetir ›" e "Avisar ›" do Lançar, estado do formulário (`formRep`, `formAviso`), botões de ação das tabelas, a lista de recorrências ativas (`recAtivas`, carga e chip) e Paga a fatura.

## Premissas
Nenhuma regra nova. A dependência do componente com o app (R3) está escrita no `configurar` e provada por teste.

## Testes
`web/componente-repetir.test.js` (R1 a R3 e a mesma tela para o Lançar e para o Histórico), `web/telacheia.test.js` (R5), mais os `web/repetir-*.test.js`, `recorrencia-aviso.test.js` e `paga-fatura-linha.test.js`, que passaram a ler o componente.
