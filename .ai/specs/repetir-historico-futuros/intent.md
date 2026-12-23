# Intent: botão único Repetir em Histórico e Futuros (fatia 2 da trilha B do `repetir-unificado`)

O quê e por quê; o como está no [`plan.md`](plan.md) e o roteiro verificável no [`spec.md`](spec.md). Continua a [fatia 1 (Lançar)](../repetir-lancar/intent.md), já mergeada, e o
[`repetir-unificado`](../repetir-unificado/intent.md).

**Estado:** demos aprovadas pelo dono em 2026-12-23 ([`Histórico v6`](../../demos/demo-historico-v6-repetir.html) e [`Futuros v5`](../../demos/demo-futuros-v5-repetir.html)); roteiro **aguardando aprovação**.

## Por quê

Hoje um lançamento já criado tem **duas ações** para a mesma ideia, "continuar isto nas próximas datas": **Prever próximas datas** (N cópias, ou **Estender série** quando há série) e **Tornar recorrente**
(cópias sem fim). São duas telas com o mesmo assunto (intervalo e aviso) e dois ícones na tabela do computador. O Lançar já tem uma tela só, com **N vezes** e **Recorrente** (fatia 1). Histórico e Futuros
precisam falar a mesma língua, senão o dono aprende duas telas para o mesmo gesto.

## O que queremos

1. **Um botão só, `Repetir`**, no lugar de Prever e Tornar recorrente, no menu de ações do celular e na tabela do computador (ícone das setas, lugar 4). Abre a **mesma tela Repetir do Lançar** (N vezes · Recorrente),
   com o rodapé que **cria na hora** (**Criar N eventos** ou **Ativar recorrência**).
2. **Estender série** continua sendo o mesmo botão: num lançamento com série ele se chama "Estender série" (ícone de sempre) e a tela parte da última da série, sem seletor, com a numeração das parcelas.
3. **Já recorrente:** a tela tem só N vezes (não se torna recorrente de novo). **Parar recorrência** fica onde está (lugar 5, só na cópia mais recente).
4. **O aviso abre como o lançamento já está** (ligado se ele tem aviso, desligado se não tem). Antes, o Tornar recorrente abria sempre ligado.

## Limites (o que fica de fora)

- O **lote "Tornar previstos"** do Histórico, o **aviso da fatura** (Futuros) e o **aviso padrão do Cartão** não mudam.
- A **edição** do lançamento (formulário) não muda.
- **Nenhuma rota, campo ou chave nova** e nenhuma mudança no `backend/`: as chamadas são as de hoje (`POST /tx` por cópia e `POST /recorrencias`).
- A trilha A (teste de unicidade das telas) e o limite de recorrências por espaço continuam pendentes.

## Custo (também está nas demos)

Quem só queria tornar recorrente abre Repetir e escolhe **Recorrente**: um toque a mais. O ícone do calendário com "+" deixa de existir na tabela.

## Pronto quando

O botão único e a tela estão no app, iguais às demos nos dois temas e nas duas larguras; o roteiro (`spec.md`) está verde com os testes; o dono conferiu no `dev` o menu de ações do celular e os ícones do computador;
`padrao-de-telas.md` aponta as demos novas.
