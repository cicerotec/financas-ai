# Guardrails: regras para a IA que programa neste repositório

Leia antes de mexer em qualquer coisa. Estas regras valem para toda tarefa, sem exceção. Se um pedido do dono
contrariar uma regra daqui (segurança, arquitetura ou uma decisão registrada), **aponte o conflito antes de fazer** em
vez de obedecer. Se a história não cobre um caso, **pergunte** em vez de decidir.

## Arquitetura e dados
Referência: [`arquitetura.md`](arquitetura.md) (decisões de 2026-10-10).
- **O front não decide.** Toda regra de negócio fica no backend e chega pronta pela API, nunca por etiqueta (nome de
  status ou de banco).
- **O front só exibe e não é fonte de número (2026-10-18).** Saldo, fechamento, total, fatura, "é futuro", "afeta o
  saldo" e "fora do total" são calculados e decididos pelo servidor. O front pode montar e até calcular **para mostrar**
  (a aba Tendências, por exemplo), mas **nunca envia um valor calculado como verdade**: o backend rejeita campo derivado
  que venha do cliente, e quem sabe forjar a requisição não ganha nada. Antes de aceitar um campo novo na API, pergunte
  se o servidor consegue recalculá-lo; se sim, ele não entra no corpo. Detalhes e o que falta fazer em
  [`arquitetura.md`](arquitetura.md) e [`security.md`](security.md).
- **Status é do backend; o front não trata status de forma nenhuma (2026-10-24).** O backend **manda a lista** de status; o front só a
  exibe, guarda a escolha da pessoa e a devolve como veio. Nada de nome de status, lista fixa, predicado por nome (`ehFuturo`,
  `afetaSaldo`, `ehCredito`...), cor ou regra escondida em nome, nem `excluirDoTotal` calculado no navegador. Ver
  [`decisoes.md`](decisoes.md).
- **Nomes na tela (2026-11-07):** o campo `banco` aparece como **"Meio de pagamento"** e o campo `status` como **"Forma de pagamento"**, por extenso, em todo rótulo. Só o texto muda; campo, JSON e
  Dynamo seguem `banco` e `status`. "Banco de dados" não muda. Ver [`decisoes.md`](decisoes.md).
- Camadas `controller` → `service` → `domain`, adaptadores atrás de interfaces e dependências por construtor, sem
  globais. Em `backend/` cada camada é uma pasta (`controller/`, `service/`, `repository/`, `auth/`, `domain/`) e o
  teste `arquitetura_test.go` falha se um pacote importar o que não pode (por exemplo, `service` importando a AWS).
  Código novo entra na pasta da sua responsabilidade; o que ainda está na raiz migra por fatia (item 32).
- **Não crie, renomeie nem remova chave ou campo no DynamoDB sem discutir com o dono.** Cada campo (como
  `faturaAjuste`) carrega uma decisão que não é óbvia no código. **A conversa começa por quatro perguntas, e as
  respostas vão por escrito na história, numa tabela de padrões de acesso, antes de qualquer código:**
  1. **Já existe?** O dado é uma variação de algo que o projeto já guarda? Um aviso é um item de `AVISOS#`; uma
     recorrência é um lançamento comum com data futura. Chave nova só se a resposta for "não existe", dita com o
     que foi procurado.
  2. **Quem lê, por qual chave, quantos itens e em que ordem?** Toda leitura nomeada: a tela ou rotina, a chave
     exata ou a consulta, quantos itens volta e como são ordenados ou limitados. Se a tela precisa dos "últimos N"
     ou de um período, a chave tem de permitir isso sem ler a partição inteira. Não pode haver `Scan` nem leitura
     de partição inteira para responder a uma tela (os 5 RCU não aguentam).
  3. **Como cresce e como sai?** Quantos itens existem com 1 pessoa, com 1.000 e com a carga do passado inteiro.
     Todo item tem de poder ser apagado ou substituído **por chave exata**, ou a feature diz qual regra o expira.
     Dado que entra e não sai não é aprovado (a tabela não tem TTL).
  4. **Existe precedente a copiar?** Procure no `modelo-de-dados/README.md` e em `repository/` um item com o mesmo
     papel (por exemplo, o `MFACODIGOS#PENDENTE`: um por pessoa, que o próximo substitui). Se existir, copie o
     desenho; se não, diga por que o novo não cabe no que existe.

  Campo novo em item que já existe passa pelas mesmas quatro perguntas (a 2 vale para quem lê o item inteiro, como
  `GET /me`). Sem as respostas escritas e a aprovação do dono, a chave ou o campo não nasce, e **carga em massa de
  dado antigo é medida antes**: o volume da carga entra na pergunta 3.
- Nada se sobrescreve sem versão no histórico (item 31 do backlog).
- **Cada tela lê só o que é dela, e só quando está aberta (2026-10-27).** A subida (tela Lançar) lê `listas`, `aparencia`,
  `tags` e `combos` e nada mais. Os 1000 lançamentos são do Histórico e da Tendências (`sobDemanda` em `web/api.js`,
  `irParaAba` em `web/js/app.js`); `/futuros` é da aba Futuros e dos gestos que olham a série (Prever, Estender, repetir
  ao lançar); as recorrências ativas (`GET /recorrencias`) são do Histórico e de Futuros, onde fica o "Parar recorrência"
  (`garantirRecorrencias`, item 61; `web/recorrencias-carga.test.js`); scripts pesados (`tendencias.js`, `versoes.js`, `xlsx`) vêm na primeira visita. Recarregar é pelo nome
  (gravar `tags` relê só `tags`), nunca "tudo", e o timer só confere o `seq` se alguma tela já leu lançamentos.
  `web/carga.test.js` falha se a subida voltar a ler o que não é dela. Tela nova declara o que lê em `irParaAba`.
  As consultas salvas da Tendências (`GET /consultas`, item 53) só são lidas **quando a janela "Consultas salvas" abre** ou, desde o item 55, **uma vez, quando a Tendências é mostrada com uma seção de visões que precisa delas aberta** (Comparar ou Ao longo do mês); **nunca na subida do app**. O `carga.test.js` prova isso.
  Excluir ou desfazer um previsto de ano antigo (buscado a pedido, fora de `GET /futuros`) relê só aquele ano, nunca
  `/futuros` nem os outros anos: `GET /futuros/ano` não tem cache e estourou os 5 RCU em 2026-10-27 (`futuros ano:
  ProvisionedThroughputExceededException` no log).

## Telas
Regra de 2026-10-08: **nenhuma alteração de tela vai para o código antes de uma demo aprovada** pelo dono. Ele vê só o
visual e decide; quem propõe diz o que faz sentido, o que não faz e o que a proposta faz perder. Vale para telas novas
e para ajustes em telas que já existem.
- A demo é uma página interativa publicada com link que abre no celular (artefato privado). O widget inline do chat só
  aparece no app de desktop, então não serve como entrega.
- **Demos versionadas (item 52):** cada tela tem a demo-padrão `.ai/demos/demo-<tela>-v1.html`, captura fiel do app. Toda
  mudança parte da **última versão** da tela e gera `demo-<tela>-v<N>-<assunto>.html`; ao aprovar, ela vira a padrão. As
  demos antigas de assunto ficam em `.ai/demos/arquivo/` como registro. Detalhes em `.ai/padrao-de-telas.md`.
- **Padrão aprovado (celular primeiro, com versão para computador):** leia `.ai/padrao-de-telas.md` e abra as
  demos de `.ai/demos/` antes de desenhar ou alterar qualquer tela. Em resumo:
  - **Celular:** uma linha-resumo que abre tela cheia; lista que acumula com check redondo (ou escolha única);
    interruptor no topo; "Outro..." com rodas de número e unidade numa janela de baixo, com resumo ao vivo e erro na
    própria janela; contador de limite visível; um evento por linha, com as ações numa janela de baixo; busca do
    componente `web/busca.js` no Histórico e em Futuros (demo `demo-futuros-v6-busca`); em Futuros o total dos
    atrasados fica na linha do título "Atrasados"; valores que nunca quebram; saldo do mês à direita do título
    de cada mês (só o valor, com sinal e cor); total da lista no Histórico à direita do contador (soma de renda
    menos gasto do que está exibido; **retirado até o item 42**); linhas de pelo menos 56 px; excluir e salvar uma edição pedem confirmação e
    depois mostram um aviso de 6 s com Desfazer (padrão 11b, provisório até o histórico de versões).
  - **Data e hora** (demo `demo-lancar-v14-data.html`, 2026-12-26): sempre `dd/mm/aaaa hh:mm`, escrita pelo app (`web/js/data-hora.js`), nunca pelo idioma do navegador; campo novo chama `DataHora.ligar`.
  - **Lançar** (demo `demo-lancar-layout.html`): valor grande primeiro, Data/Banco/Status com seletor nativo, Tags em janela de baixo e Salvar fixo no celular; IA e Tags à direita no computador; Transferência é um modo no topo.
  - **Histórico** (demos `demo-historico-layout.html` e `demo-historico-periodo.html`): período 30d · 90d · 180d · 📅 (um mês) no topo, abrindo em 30d; busca só no que está marcado, com "Buscar em tudo" e aviso; Filtros numa janela com fichas; linha como a de Futuros agrupada por dia (por mês, com soma, na busca e na tabela de períodos longos); nota só em ícone e tags em uma linha.
  - **Configurações** (demo `demo-configuracoes.html`, antes aba Importar, só do dono): três seções recolhidas, Cartão de crédito (fechamentos da planilha), Importar (planilha, colar dados, backup) e Exportar; a aba Cartão de crédito não guarda aviso do que saiu.
  - **Aba Cartão de crédito (2026-11-09):** é o nome na tela da antiga aba "Cartão" (menu, abas, título e a seção de Configurações); o id continua `cartao`. Ver [`decisoes.md`](decisoes.md).
  - **Painel do cartão em seções (demo `demo-cartao-v4-separadores`, 2026-11-10):** cada seção do cartão aberto é um `.cc-sec`, com uma linha fina entre elas (a de "Fechamento mensal" de Saldos); a linha fica fora do trecho que recolhe.
  - **Conferência das compras do cartão (demo `demo-cartao-v6-conferencia`, 2026-11-27, implementada):** link **Selecionar** / **Selecionados · N** em Compras; no modo, tocar na linha marca (círculo à direita do valor, e só ele muda). Só visual e em memória: nada é gravado; mudou algo na aba, apaga as marcas. Ver [`bmad/cartao-conferencia/`](bmad/cartao-conferencia/EXPERIENCE.md).
  - **Forma de pagamento** (demo `demo-forma-pagamento.html`): um cartão só para status e cores; interruptor "Cores nas linhas" (igual a "Mostrar ocultos") e, por status, a bolinha de cor com a linha de exemplo do Histórico e de Futuros; sem fichas de estilo em Aparência; a paleta do seletor tem 16 cores em 2 linhas de 8 (demo `demo-listas-v2-novas-cores.html`) e toda cor padrão de status do backend precisa estar nela.
  - **Tags de Listas** (demo `demo-listas-v9-tags.html`, 2026-11-09): busca, as 8 criadas recentemente e "Ver todas as tags (N)" com ordem e "Mostrar mais 30"; chip com × que exclui; excluir sempre pergunta e a janela abre no toque ("Conferindo…", depois o andamento). É o componente `web/lista-tags.js`, hoje só de Listas.
  - **Previstos em lote** (demo `demo-previstos-em-lote.html`): no Histórico, a frase "Marque os lançamentos para torná-los previstos" liga a seleção, que marca os lançamentos e abre o fluxo do Prever com um mês de destino, Repetir e Avisar; **nunca pergunta status** (o previsto sai com o status da origem); até 100 por vez.
  - **Abertura** (demos `demo-abertura-v1.html` e `demo-abertura-v2-icone.html`, 2026-11-10): o ícone igual ao do splash do Android (círculo de 224 px no centro), nome e indicador cobrem o app até `listas`, `tags` e `combos` chegarem (mínimo de 0,6 s, aviso aos 4 s, erro com "Tentar de novo"); sem sessão ela mostra o botão "Entrar" e o login só abre no toque: no app Android (`demo-abertura-v3-sem-sessao.html`, 2026-11-12) e, desde 2026-11-19, também no navegador e na PWA (R33a do `mfa-opcional`); é `web/js/abertura.js`, avisado pelo `init`. Não lê nada do servidor e não é camada do botão voltar.; no app o splash do Android mostra o mesmo ícone e a Abertura o usa com 192 px (`demo-abertura-v4-splash-nativo.html`, 2026-11-12)
  - **Bloqueio** (demo `demo-bloqueio-v1.html`, 2026-11-12, só no app Android): duas chaves em Listas, Aparência, Segurança; com a trava ligada, a tela de bloqueio cobre o app ao abrir e depois de 1 minuto fora, e só a confirmação do Android (digital, rosto ou senha do aparelho) libera
  - **Avisos** (demos `demo-push-v1.html`, em `arquivo/`, 2026-11-17, push no app Android, e `demo-push-v2-telegram-chave.html`, 2026-11-18, a padrão; o Telegram também tem a chave Receber avisos no Telegram; **desde 2026-11-21 ela é ligada por link** (`demo-listas-v11-telegram-vinculo`: a chave pede um link, abre o Telegram, a pessoa toca em Iniciar e o estado vem de `GET /me`, sem Id digitado nem guardado no aparelho; desligar apaga o destino do servidor; registro em [`specs/telegram-vinculo/`](specs/telegram-vinculo/spec.md); é `web/js/telegram.js`): o cartão **Avisos** de Listas é mestre, com as subseções **Avisos no Telegram** (o conteúdo de sempre, na caixa de Aparência) e **Avisos neste aparelho** (só no app: chave "Receber avisos neste aparelho", explicação antes do pedido do Android, teste, frases de indisponível, bloqueado, limite de 5 e sem internet); a notificação diz só a contagem, no push e no Telegram (`🔔 Avisos de dd/mm/aaaa: 2 atrasados · 1 vence hoje · 1 vence amanhã · 2 vencem nos próximos dias`, sem descrição, valor nem meio de pagamento); **as telas de aviso falam em "Avisar", nunca só em Telegram, e quem liga um aviso sem canal ativo vê a dica com o botão Ligar um canal, que abre a janela `lcOv` por cima da tela, sem bloquear o salvar** (demos `demo-avisar-v3-canal`, `demo-lancar-v9-aviso-canal`, `demo-cartao-v5-aviso-canal`; `web/js/canais.js`); **em Futuros e no Histórico o sino diz "Sem canal ativo"** (`demo-futuros-v4-sem-canal`, `demo-historico-v5-sem-canal`), com o estado de `canais` vindo de `GET /me`; o estado fica em `financas.push` e o Sair tira o aparelho do servidor antes de apagar a sessão; é `web/js/push.js`
  - **Segurança da conta** (demo `demo-listas-v10-mfa.html`, aprovada em 2026-11-19 e **implementada** (verificada no `dev` em 2026-11-20); registro em [`specs/mfa-opcional/`](specs/mfa-opcional/spec.md)): o cartão **Segurança da conta** de Listas (dono e membro, em todos os aparelhos, separado da Segurança do aparelho), com a chave "Verificação em duas etapas"; ligar pede o login do Cognito de novo, o QR code e o código de 6 dígitos, e mostra a **lista de códigos de recuperação** com a frase **"SE PERDER A LISTA, PERDE O ACESSO."** em destaque; a tela **Recuperar o acesso** (sem login) e a **tela de entrada** (Entrar e Perdi o autenticador) que o navegador e o PWA passam a mostrar sem sessão; o nome na tela é "Verificação em duas etapas", nunca a sigla MFA
  - **Repetir e Avisar são um componente (2026-12-24):** `web/js/repetir.js` (`Repetir`) tem a tela cheia, o estado, as regras e a gravação de N vezes, Recorrente, Avisar, Tornar previstos e aviso da fatura/padrão; o app só chama `Repetir.abrirForm/abrirAviso/abrirLancamento/abrirLote/abrirAvisoFatura/abrirAvisoPadrao`. Os blocos visuais são de `web/js/telacheia.js`. **Mudança na tela de repetição ou de aviso se faz só em `repetir.js`; não recrie tela, estado `pv` nem `if` por origem no `app.js`** (`web/componente-repetir.test.js` falha). Registro: [`specs/componente-repetir/`](specs/componente-repetir/spec.md).
  - **Botão voltar** (demo `demo-voltar-navegador.html`): troca de aba e cada janela ou tela cheia é uma entrada do histórico do navegador (`web/js/voltar.js`); o voltar fecha a camada de cima, o aviso de Desfazer fica fora da pilha, o formulário de edição com texto digitado pergunta antes de descartar. **Janela ou tela cheia nova entra em `camadasAbertas()` e `fecharCamadaTopo()` de `web/js/app.js`.**
  - **Computador:** a mesma tela vira uma tabela de largura total (colunas alinhadas, mínimo de 1120 px a partir de
    1160 px de janela, container de até 1200 px) com as ações na própria linha, **só ícones** em seis lugares fixos (demo `demo-icones-acoes.html`), apagadas até o mouse passar ou o foco
    entrar. Mesmos dados e mesmas regras; só o desenho muda com a largura da janela.
  - **Sempre:** cores só pelos tokens do app (claro e escuro), datas com ano (`dd/mm/aaaa`), limites à vista, e a demo
    diz o que a proposta faz perder.
- **Mantenha o padrão em dia (obrigatório):** ao implementar ou testar uma tela e descobrir um ajuste (largura de
  coluna, rótulo, limite, comportamento, token), corrija **na mesma entrega** a demo em `.ai/demos/`, o guia
  `.ai/padrao-de-telas.md` (inclusive uma linha em "Armadilhas já encontradas") e este resumo, e diga ao dono o
  que mudou no padrão. Se só o código do app mudar, a demo deixa de ser a fonte da verdade e a próxima tela repete o
  erro. Antes do PR, confira que `web/` e `.ai/demos/` andam juntos quando o padrão mudou.
- **Antes de entregar uma tela, meça o pior caso:** rótulo mais longo de cada coluna (status, ação, série), banco ou
  descrição comprida, atraso de três dígitos, valor de cinco dígitos, item com todos os adornos, lista vazia e cheia;
  celular (≈ 390 px) e janela larga (≥ 1280 px), nos dois temas. Meça por script que nenhum conteúdo passa da própria
  coluna nem encosta no vizinho, em todas as colunas, e olhe uma captura.
- Demo antes do código, com limites e custos ditos na própria resposta. Se não consegue ver o resultado (toque real no
  celular, por exemplo), diga isso em vez de afirmar que funciona.
- A grande mudança de UX/UI prevista (item 21) segue a mesma regra, tela por tela. O Figma é a ferramenta do time de
  design; o conector ainda não está autorizado nesta conta.

## Histórias
- **O desenvolvimento parte de uma história. Não crie `intent.md`, `plan.md`, `spec.md` nem pasta nova em `.ai/specs/`.** Uma história é **um arquivo só**, `.ai/historias/<assunto>.md`, que dá a quem desenvolve condições de fazer o trabalho
  sem outro documento de planejamento e sem a conversa que a originou. Não há pasta por feature nem README. História que chegue de fora (colada ou de outra ferramenta) é gravada ali antes do código.
- **O que ela precisa conter** (o formato é livre): o que fazer e por quê; critérios de aceite, com os erros; como está hoje (arquivos e funções envolvidos); o contrato das rotas; dados e privacidade; regras e
  decisões que valem para ela, **escritas nela** (um link não basta); o que fica de fora; premissas; testes.
- **Antes de codar:** a história é aprovada pelo dono. Se faltar algo para implementar, **pergunte** e escreva a resposta na história, em vez de decidir sozinho.
- **Uma história pode ter vários PRs** (documentos, a feature, outras implementações). O número de PRs não obriga a dividir a história; em cada PR vale a regra do Git, um assunto por branch e por PR.
- **`.ai/specs/` é o registro do formato anterior.** As regras de lá continuam valendo para o que já foi feito, mas **não é modelo a copiar**. História que muda uma regra de lá diz qual.
- **Premissas escondidas (2026-11-03, obrigatório antes de pedir a aprovação da história):** toda história tem uma seção **Premissas**, com a regra de cada uma.
  Uma premissa é qualquer regra que **só funciona por causa de outra tela, campo ou regra** (esconder um controle por data ou por papel, preencher um valor por padrão, herdar um campo, depender da ordem
  de duas chamadas).
  **Revisão por agente independente: pergunte ao dono, em cada história, antes de pedir a aprovação.** Em muitas ela é desnecessária, em outras é muito importante; a IA diz o que recomenda e por quê, e o dono decide.
  Se ele pedir, quem escreveu a história **não a revisa**: um subagente ou outra sessão, sem o contexto de quem escreveu, lê a história **e o código** e responde por escrito a uma pergunta:
  *"que regra desta história só funciona por causa de outra, e o que acontece se essa outra deixar de valer?"*. A resposta entra na história, mesmo que seja "nenhuma"; se o dono dispensar, a história registra a dispensa.
- **A mesma pergunta ao contrário, antes de mudar uma tela existente:** se a mudança **esconde, limita ou preenche** algo (regra de data, de papel, de modo, valor
  padrão), pergunte *"que outra feature contava com isso?"* e leia o código do servidor que recebe o campo, não só o da tela. Se achar uma dependência que
  ninguém registrou, **avise o dono antes de seguir** e anote na história (ou na spec antiga) da feature que dependia.
- Origem: o Recorrente do Lançar (item 51) herda o aviso do lançamento original para a primeira cópia (`CopiaDeRecorrencia`, R5 e R17 do spec), o que só era
  inofensivo porque o Lançar escondia o aviso quando a data não era futura. A dependência não estava escrita em lugar nenhum e só apareceu quando a tela
  Repetir única (itens 47 e 42) removeu essa regra de esconder. **Resolvido em 2026-12-23** (`specs/repetir-lancar/`): o servidor descarta o aviso de todo
  lançamento criado que não é previsto (S1) e passa o aviso pedido à primeira cópia da recorrência (S2); a tela não decide mais isso.
- **Seção API na história (2026-11-19, obrigatório):** toda história que **cria, muda ou remove uma rota** tem uma seção **"API"** (antes de "Testes"), que é a
  prova das rotas: não há gateway nem documento central, então o contrato de cada rota vive na história (ou spec antiga) que a criou. Uma linha por rota, no estilo `POST /caminho  { corpo }  -> 200 { ... } | 400 | 403`, com
  **método, caminho, corpo, resposta e todos os status que ela pode devolver**, mais, abaixo do bloco, **a ação em `auth/authz.go`** (ou, se a rota for pública, o motivo e onde ela é reconhecida), **quem pode
  chamar** e **o rótulo no log**. O `sub` vem do token, nunca do corpo. Os testes da história cobrem cada status listado, e o PR confere que o código bate com o que a seção diz.
  História sem rota nova escreve "API: sem rotas novas".
  **Índice único (2026-11-19, aprovado pelo dono):** toda rota criada, mudada ou removida também muda uma linha de [`api.md`](api.md), o índice das rotas de hoje (ação, owner, member, token e o documento de origem). O teste `backend/api_doc_test.go` compara o índice com o código e **falha o `go test ./...`** se uma rota existir sem linha, se a linha não existir no código ou se a ação ou a decisão de papel divergirem de `auth.Permitido`. Desenho e limites: [`bmad/api-indice/`](bmad/api-indice/README.md).

## Git
- Rode `git branch --show-current` antes de commitar e use `git push origin <branch>` com o nome da branch. Não commite
  direto em `develop` ou `main`: o push numa branch de trabalho abre o PR sozinho, já pronto para mergear.
- **Aprovado, entregue (2026-10-28):** depois que o dono aprova (a demo, a tela ou a correção), **sempre commite e abra o PR** na
  mesma tarefa, sem esperar que ele peça: teste, commite na branch certa e faça `git push origin <branch>`, que abre o PR.
  Antes da aprovação não se commita nem se envia nada. Um assunto por branch e por PR.
- Depois que o PR de uma branch for mergeado, **não envie mais nada para ela**: o robô abre um PR novo só com esse
  commit (foi o #63, que colidiu com o #64) e o commit pode ficar de fora do merge que você esperava. Abra uma branch
  nova a partir da `develop`.
- **Padrão é padrão:** toda branch daqui segue o padrão. Se o ambiente da sessão (ferramenta de IA) já vier com uma branch criada, ou mandar usá-la, **não a use**: crie a sua pelo mantra, sem perguntar. A pergunta ao dono só existe para **sair** do padrão (inclusive se o ambiente impedir o push da branch padrão).
- **Mantra para começar qualquer trabalho** (sempre, nesta ordem):
  ```
  git fetch
  git checkout develop
  git pull
  git checkout -b <prefixo>/<assunto>
  ```
- Use o prefixo da branch que combina com o assunto (`feature/`, `fix/`, `bug/`, `docs/` ou `chore/`), que é o que faz
  o robô abrir o PR no primeiro push. Antes do mantra, confira o `git status`: se houver alterações não
  commitadas, guarde-as ou commite-as, em vez de arrastá-las para a branch nova. Pelo mesmo motivo, veja o
  `git status` antes de `git add -A` (um `.exe` de build já foi parar num commit).

## Segurança
- **Segredos:** nunca peça nem repita token, chave ou senha no chat, e nunca os passe na linha de comando; guarde no
  SSM e leia com `Read-Host -AsSecureString`. Se um segredo aparecer numa conversa, recomende revogar.
- **Permissões e autenticação:** leia [`security.md`](security.md) antes de mexer em rota, papel, token, CORS ou IAM. Rota
  nova exige ação nova em `auth/authz.go` com teste; o que não está liberado é negado. O front não é fronteira de segurança.
- **Dado real nunca no git** (o repositório é público): exemplos e fixtures só com dados fictícios.

## Testes e deploy
- **Testes:** rode `go test ./...` em `backend/` e cada `node web/*.test.js` (o CI e o deploy rodam todos os que existirem, sem lista) antes de commitar. Quebre o código de
  propósito uma vez para ver o teste falhar. Teste não pode depender de variável de ambiente do CI (o deploy roda com
  `AMBIENTE=dev`).
- **Deploy:** o job verde não basta: confira o changeset e o status final da stack. Permissão nova na infra exige
  atualizar as roles do Actions (`infra/github-oidc.yaml`, uma stack por ambiente, com `Repositorio` explícito) antes do
  merge.

## Conduta
- **Provas:** não escreva "provavelmente" sobre o que dá para ler no log ou no código; leia e mostre a evidência.
- **Windows:** edições com `\n` dentro de heredocs do shell se corrompem; use a ferramenta de edição de arquivos.
