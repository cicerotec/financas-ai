# Plan: recorrência automática de lançamentos (item 51)

Como construir o que o [`intent.md`](intent.md) pede, a partir do código de hoje (`backend/service/avisos.go`, `repository/avisos.go`, `domain/aviso.go`, `service/lancamento.go`,
`web/recorrencia.js`, `web/js/app.js`). O roteiro verificável é o [`spec.md`](spec.md).

**Estado:** rascunho para aprovação (2026-10-29). Este plan **não cria chave nem tipo de registro novo**; o que ele propõe de dado novo (o atributo `recorrente` e o item auxiliar da recorrência) está em
"Propostas que o dono pode contestar", porque a regra do projeto é discutir antes de mexer em campo ou item do DynamoDB.

## Onde o código está hoje

| Fato | Onde | Consequência |
|---|---|---|
| Cada lançamento com `aviso` tem um **item auxiliar** em `PK = AVISOS#ATIVOS`, `SK = <sid>#<id>`; a fatura do cartão tem outro, do `tipo: "fatura"`, **sem lançamento por trás** | `service.Avisos.Sincronizar`, `SincronizarFatura`, `repository/avisos.go` | A recorrência é mais um `tipo` na **mesma partição**, sem chave nova. Já há precedente de item auxiliar que não é espelho de lançamento |
| **Não existe índice secundário** na tabela: o `AVISOS#ATIVOS` existe justamente para a rotina diária não varrer a tabela | `repository/avisos.go` | Um atributo no lançamento sozinho não seria achado sem varredura; quem comanda a criação é o item auxiliar |
| A rotina diária faz **uma Query** em `AVISOS#ATIVOS` e decide pelas datas; só então lê o lançamento (`Buscar`), e o `Buscar` devolve também o **excluído** (`excluidoEm`), que a rotina descarta | `Avisos.Rodar` | A rotina de recorrência entra no mesmo evento `{"acao":"avisos"}` e no mesmo horário (08:00 em São Paulo), sem agendamento novo |
| **Criar** um lançamento não grava versão no `HIST#`; só alterar e excluir gravam (R4 do histórico) | `repository.Lancamentos.Salvar` | A cópia criada pela rotina é uma gravação só, sem histórico |
| Excluir pelo app apaga o item de aviso do lançamento (`RemoverAviso`) e deixa o lançamento com `excluidoEm` | `service/lancamento.go` | O item da recorrência é **outro item** (outra `SK`): excluir uma cópia não mexe nele, e é isso que faz o "pular o mês" funcionar |
| As cópias do Prever levam `status`, `tipo`, `valor`, `descricao`, `nota`, `dataEvento`, `banco`, `tags`, `aviso` e `serie`; dia que não existe no mês vira o último, sempre a partir do dia base | `web/recorrencia.js` (`montarCopias`, `gerarDatas`) | A cópia da recorrência leva os mesmos campos, **menos `serie`**, mais a marca. A conta de datas é a mesma e precisa existir no servidor (Go) |
| O servidor marca como previsto todo lançamento de data futura; a cópia leva o status da origem | `service/lancamento.go`, `domain` | Nenhuma tela pergunta status |
| Escrever lançamento passa pelas permissões `tx.criar` e `tx.editar` e pela trava do mês fechado | `auth/authz.go`, `Travas.Checar` | A recorrência usa as mesmas permissões; as cópias são de data futura, portanto livres da trava |

## Desenho

- **No lançamento (`TX#`):** `recorrente: { intervalo }` (inteiro de 1 a 120, em meses), um objeto como `serie` e `aviso`. Serve para a tela mostrar e para ligar e desligar. As cópias nascem com o
  mesmo objeto. O item auxiliar guarda o intervalo também, porque é ele que a rotina lê: ela não precisa abrir o lançamento só para saber de quanto em quanto tempo copiar.
- **No `AVISOS#ATIVOS`:** um item por recorrência, `SK = <sid>#recorrencia#<id do primeiro registro>` (estável, não muda a cada ciclo), com `tipo: "recorrencia"`, `id`, `ultimoId` (a ponta: a cópia
  futura mais recente), `dataUltimo` (a `dataEvento` dela, que é parte da chave do `TX#`), `intervalo` (meses, 1 a 120, como `serie.intervalo`) e `dia` (o dia do mês original, para o 31 não virar 28 para
  sempre). Não há campo `proxima` nem janela: a próxima cópia é `dataUltimo` mais `intervalo` meses. O item **não é espelho**: é a única fonte da regra, e por isso entra no backup.
- **A cópia nasce na hora de marcar** (decidido pelo dono em 2026-10-30): ao marcar, o servidor cria a primeira cópia em `data do lançamento + intervalo` e ela já aparece em Futuros. Assim IPVA, IPTU e seguro
  (anuais ou semestrais) ficam à vista com meses de antecedência, em vez de surgirem 30 dias antes. Se essa data não é futura (marcou um lançamento antigo), avança de intervalo em intervalo até passar de hoje.
- **Datas:** a ocorrência seguinte é `dataUltimo` mais `intervalo` meses, no dia `dia` (ou o último do mês), com a hora do último registro. A conta é a mesma de `gerarDatas`, escrita em Go e testada
  em tabela (31/01 mensal: 28/02, 31/03, 30/04; 29/02 anual: 28/02/2029 e volta a 29/02 em 2032).
- **Rotina:** depois dos avisos, no mesmo evento, `Avisos.Rodar` percorre os itens `tipo: "recorrencia"` que a mesma Query já trouxe. Para cada um: se a ponta venceu (`dataUltimo ≤ hoje`), cria a **seguinte**;
  se não, não faz nada (nenhuma leitura além da Query). **Não existe janela de antecedência nem a constante `JanelaRecorrencia`:** sempre há uma cópia à vista, a um intervalo de distância. Se a rotina
  ficou parada, cria **uma** cópia, na primeira data depois de hoje, sem recuperar os ciclos perdidos.
- **Criar a cópia** (ao marcar ou pela rotina): lê o registro de origem (`Buscar(dataUltimo, ultimoId)`, que devolve também o excluído) e monta a cópia (campos acima, sem `serie`, com o mesmo `recorrente`,
  `criadoPor` do último). Entra pelo **caminho normal de criação** do service (validação, aviso, `Sincronizar` do aviso da própria cópia), sem versão no histórico. O `id` da cópia é **derivado** da
  recorrência e da data (`hash(id da recorrência, data da cópia)`, no formato de `ReID`), e a gravação é condicional (`attribute_not_exists`): rodar duas vezes, ou rodar depois de uma falha no meio,
  **não duplica**.
- **Avançar:** só depois de criada (ou de a cópia já existir), atualiza o item (`ultimoId`, `dataUltimo`). Se cair entre as duas, a próxima rodada tenta criar de novo, a condição acusa que já existe e ela
  só avança. Apagar a cópia à vista (exclusão lógica) não mexe no item: quando a data dela chega, a rotina cria a seguinte normalmente, e o ciclo apagado fica pulado.
- **O valor segue a ponta no dia em que ela vence:** a seguinte nasce com os dados da ponta naquele dia. Quem ajusta o valor de água ou luz depois dessa data só muda a outra cópia, a seguinte; para valer
  já, edita a cópia futura antes.
- **Se o último registro não existe mais** (apagado direto no banco): o item é removido e a recorrência para, com uma linha no log. Excluído pelo app não é esse caso: ele continua lido.
- **Desligar:** `DELETE` do item auxiliar e tira o `recorrente` do registro vivo (uma alteração do dono, que grava versão como qualquer edição). Cópias futuras já criadas, inclusive a que está à vista, ficam
  como estão.
- **Religar:** marca de novo o lançamento mais recente com um novo item; a cópia nasce na hora, na primeira data **depois de hoje, sempre para frente**, sem recuperar os ciclos parados.
- **Marcar:** na criação (formulário) ou num lançamento existente (uma alteração: grava a versão do que mudou). O servidor valida o `intervalo`, recusa transferência, e cria o item e a primeira cópia na
  mesma operação.
- **Permissões:** quem pode criar ou editar lançamento pode marcar e desligar; a rotina escreve como o servidor, com o `criadoPor` do registro de origem.
- **Limite por rodada:** no máximo 50 cópias por execução (5 WCU, uma gravação de cada vez); o que sobrar vai para o dia seguinte. Com cerca de 20 recorrências, nunca chega perto.
- **Desempenho:** dia sem ponta vencida = nenhuma leitura além da Query de `AVISOS#ATIVOS`, que já existe. Criar uma cópia = 1 leitura (o registro de origem), 1 gravação do lançamento, 1 do
  aviso dela (se tiver) e 1 do item.

## API (proposta)

```
POST   /spaces/{sid}/recorrencias        { "id": "<lançamento>", "intervalo": 1 }   -> 201 { id, intervalo, dataUltimo }  (marca o lançamento, cria o item e a primeira cópia)
DELETE /spaces/{sid}/recorrencias/{id}                                              -> 200  (desliga: apaga o item e tira a marca do registro)
GET    /spaces/{sid}/recorrencias                                                   -> 200 [{ id, ultimoId, intervalo, dataUltimo }]  (as ativas)
```

Ao criar um lançamento (`POST /tx`) com `recorrente: { intervalo }`, o item e a primeira cópia nascem na mesma operação (o formulário não faz duas chamadas). A leitura de lançamentos devolve `recorrente`.

## Fases (cada uma é um PR)

- **A (backend):** `ValidarRecorrencia` (intervalo e transferência), item auxiliar no `AVISOS#ATIVOS`, rotina de recorrência no evento `avisos`, rotas, testes. Só acrescenta; o app antigo
  não envia `recorrente` e nada muda para ele.
- **B (tela):** demo primeiro, reaproveitando a tela **Repetir** que já existe (Mensal, Trimestral, Semestral, Anual e Outro intervalo), **sem** a linha "Repetir quantas vezes", porque a recorrência não tem fim, com o 🔁 na linha, a lista de recorrências ativas e o botão de parar. A tela não decide
  nada: o servidor calcula a data da cópia e diz quais lançamentos são recorrentes.

O release para a `main` só depois da A **e** da B, porque o backend sozinho não dá como marcar.

## Propostas que o dono pode contestar

1. **Decidido pelo dono (2026-10-29):** `recorrente` no `TX#` é um **objeto** `{ intervalo }`, como `serie` e `aviso`. A data da ponta e o último registro ficam só no item do `AVISOS#`, que repete o intervalo.
2. O item da recorrência é **estável** (SK pelo primeiro registro) e aponta para a ponta em `ultimoId`, em vez de ser recriado a cada mês.
3. A cópia tem **id derivado** da recorrência e da data, para a criação ser idempotente.
4. **Decidido pelo dono (2026-10-30):** a cópia nasce **na hora de marcar** e a seguinte quando a ponta vence; **não há janela de 30 dias**.
5. Marcar um lançamento que **já existe** é uma alteração e grava uma versão no histórico; marcar na criação, não.
6. A rota `GET /recorrencias` e a lista na tela: sem elas não há como saber o que está ativo para desligar.
7. Limite de 50 cópias por rodada.
8. As cópias herdam o `recorrente`; só a ponta (`ultimoId`) tem item auxiliar. A marca nas cópias antigas é só informação.

## Riscos

| Risco | Resposta |
|---|---|
| A rotina cria e cai antes de avançar o item | Id derivado + gravação condicional: a rodada seguinte só avança |
| Item auxiliar sumir (apagado à mão) | A recorrência para; é a única fonte da regra, então entra no backup e no modelo de dados |
| Esquecer uma recorrência ligada | A lista de ativas na tela e o botão de parar; sempre há uma cópia à vista em Futuros, a um intervalo de distância |
| Dia 31 derivar para 28 | O item guarda o `dia` original e a conta parte dele |
| Muitos lançamentos criados de uma vez | Limite de 50 por rodada e 5 WCU: o resto vai para o dia seguinte |
| Excluir pelo app apagar a recorrência | Não apaga: o item é outro, com outra `SK`, e a exclusão só mexe no aviso do lançamento |

## Aviso no lançamento marcado (2026-12-23)

Pedido do dono: em Futuros, o lançamento marcado ainda vai vencer, então o aviso escolhido ao tornar recorrente vale para ele e para as cópias (spec R17 e R19).
Sem rota, chave ou campo novo: o aviso é o campo `aviso` que o lançamento já tem, gravado na mesma alteração que põe `recorrente`, e o item no `AVISOS#ATIVOS`
é o de sempre (um por lançamento previsto com aviso; sai ao confirmar, excluir ou desligar o aviso). Com muitos usuários: no máximo um item de aviso a mais por
recorrência marcada, e a mensagem segue só com a contagem (quem marca passa a contar o original e a cópia, cada um no seu vencimento).

**Demo:** dispensada pelo dono nesta mudança (a tela não muda de desenho: muda o que vem preenchido e uma frase da nota).

### Premissas
- O que é previsto e atrasado vem do servidor, e a rotina de avisos só avisa previsto (`EhPrevisto`). Se a rotina passar a avisar outra coisa, o critério da R17 muda junto.
- O Editar só mostra o campo de aviso com data futura. Depois do vencimento, o aviso com "insistir" só para ao confirmar, excluir ou mudar a data (já era assim para todo aviso).
- A tela usa o aviso que está carregado nela: se ele mudou em outro aparelho e a lista não foi relida, ativar grava o antigo.
- A nota da tela depende de `previsto` vir no lançamento (`GET /futuros` e `GET /tx`).
- A tela sempre manda `aviso` (objeto ou `null`); por isso ela precisa abrir com o do lançamento (R19), senão trocaria o aviso dele sem a pessoa ver.

### Revisão independente (2026-12-23)
Um agente sem o contexto de quem escreveu leu o spec e o código. Achados: (1) o critério inicial (só `previsto`) dava aviso ao atrasado, que o Editar não deixa desligar:
corrigido; (2) as premissas acima; (3) **limite conhecido:** se a cópia for criada e a gravação da marca falhar, tentar de novo com outro aviso muda o do original, mas não o
da cópia já criada (a cópia não é regravada, como antes). Ajusta-se editando a cópia. Nenhuma outra rotina contava com o original não mudar; o Prever a partir dele passa a abrir com o aviso novo.
