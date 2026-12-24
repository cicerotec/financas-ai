// Componente Repetir: a tela cheia de Repetir (N vezes e Recorrente), de Avisar e de Tornar previstos, com as regras, o calculo das copias e a gravacao.
// Quem usa (web/js/app.js: Lancar, Historico e Futuros, Cartao) so chama Repetir.abrirForm, abrirAviso, abrirLancamento, abrirLote, abrirAvisoFatura ou abrirAvisoPadrao
// e nao conhece o estado `pv`: mudar uma tela aqui muda em todo lugar que a abre. O que o componente precisa do app (dados, avisos, formulario do Lancar)
// entra uma vez por Repetir.configurar(), objeto `A` abaixo. Os blocos visuais sao do TelaCheia (web/js/telacheia.js).
// Spec: .ai/specs/repetir-lancar/, .ai/specs/repetir-historico-futuros/ e .ai/specs/componente-repetir/. Testes: web/repetir-*.test.js, web/telacheia.test.js.
(function (raiz) {
let A = null; // o que o app oferece (Repetir.configurar)
// As duas telas do Lancar (abrirAvisoForm e abrirRepetirLancar) nao leem o formulario nem guardam nada nele: o app entrega uma foto do lancamento
// (`lancamento`: {descricao, valor (sem sinal), forma, data (ISO), dataFutura}) e o que ja estava escolhido, e recebe o resultado por aoConcluir.
function copia(x){ return JSON.parse(JSON.stringify(x)); }
function abrirAvisoForm({aviso, lancamento, aoConcluir}){
  fecharPrever();
  pv = {repetir:true, origem:'form', posicoes:['vezes','rec'], soAviso:true, base:{}, ctx:{}, tela:'avi', sheet:null, erro:'', ocupado:false, progresso:'', dup:'pular', modo:'uma', qtd:3, meses:1,
    aviso:copia(aviso), form:lancamento, aoConcluir};
  montarTc('Avisar');
}
function montarTc(rotulo){
  TelaCheia.abrir(rotulo, {clique:pvClique, desenhar:pvRender,
    muda:e=>{ if(pv && pv.externo && pv.externo.muda) pv.externo.muda(e); }});
}
// Aviso com que a tela Repetir abre: o que o lancamento ja tem; sem aviso, desligado (ao ligar, 1 dia antes, no dia e insistir).
function avisoInicial(base){
  const salvo = base && base.aviso && typeof base.aviso === 'object' ? base.aviso : null;
  return salvo ? {on:true, dias:Array.isArray(salvo.dias) ? [...salvo.dias] : [], insistir:salvo.insistir === true} : {on:false, dias:[1,0], insistir:true};
}
function abrirRepetirLancar({repeticao, lancamento, aoConcluir, aoNaoRepetir}){
  fecharPrever();
  pv = {repetir:true, origem:'form', posicoes:['vezes','rec'], base:{}, ctx:{}, tela:'main', sheet:null, erro:'', ocupado:false, progresso:'', dup:'pular',
    modo:repeticao.modo === 'uma' ? 'vezes' : repeticao.modo, qtd:repeticao.qtd, meses:repeticao.meses, aviso:copia(repeticao.aviso),
    form:lancamento, repeticaoGuardada:repeticao.modo !== 'uma', aoConcluir, aoNaoRepetir};
  montarTc('Repetir');
}
// Parar recorrencia (so na ponta da recorrencia, `recorrenciaDe`): nao tem tela, so a pergunta. Cria nada; as copias ja feitas ficam em Futuros.
async function pararRecorrencia(id){
  const l = A.acharLancamento(id), r = l && A.recorrenciaDe(l);
  if(!r || !A.db) return;
  if(!(await A.confirmarModal(`Parar a recorrência de "${l.descricao}" (${Recorrencia.rotuloIntervalo(r.intervalo)})? Nenhuma cópia nova será criada. As cópias que já estão em Futuros continuam lá; exclua uma a uma se não as quiser.`, 'Parar recorrência'))) return;
  try{
    await A.db.pararRecorrencia(r.id);
    A.toast('✓ Recorrência parada. As cópias já criadas continuam em Futuros.');
    A.carregarRecorrencias();
  }catch(err){
    console.error(err);
    A.toast(A.msgErro(err, 'Não foi possível parar a recorrência. Tente de novo.'), true);
  }
}
function pvPreviaRec(){
  const d = Recorrencia.proximaCopiaRecorrente(new Date(pv.base.dataEvento), pv.meses, new Date());
  return d ? pvData(d) : '';
}
async function ativarRecorrencia(){
  if(!pv || !pv.repetir || pv.origem !== 'lancamento' || pv.modo !== 'rec' || pv.ocupado || !A.db) return;
  const l = pv.base, meses = pv.meses, aviso = Recorrencia.avisoDoEstado(pv.aviso);
  if(aviso === 'incompleto'){ pv.erro = 'Escolha pelo menos um prazo de aviso ou ligue "Insistir depois do vencimento".'; return pvRender(false); }
  pv.ocupado = true; pv.erro = ''; pvRender(false);
  try{
    const r = await A.db.marcarRecorrencia(l.id, l.dataEvento, meses, aviso);
    fecharPrever();
    A.toast(`✓ Recorrência ativada. Primeira cópia criada em Futuros: ${r && r.dataUltimo ? pvData(r.dataUltimo) : 'veja lá'}${aviso ? ', com aviso' : ''}.`);
    A.carregarRecorrencias();
  }catch(err){
    console.error(err);
    if(!pv) return;
    pv.ocupado = false; pv.erro = A.msgErro(err, 'Não foi possível ativar a recorrência. Tente de novo.');
    pvRender(false);
  }
}
// ---------- Prever e Estender no padrao de telas (.ai/padrao-de-telas.md) ----------
// Tela cheia com tres linhas-resumo (Status das copias, Repetir, Avisar), a previa das datas e o botao de
// criar. Cada linha abre uma tela cheia propria; "Outro..." abre rodas numa janela de baixo. As datas, os prazos e as
// frases vem de recorrencia.js (testado em node). Demo: .ai/demos/arquivo/demo-repeticao-e-aviso.html.
let pv = null;

// Os blocos de tela cheia vivem em web/js/telacheia.js (componente TelaCheia); aqui so os apelidos usados pelas telas.
const {ck:tcCk, cabeca:tcCabeca, linha:tcLinha, interruptor:tcInterruptor, opcao:tcOpcao, roda:tcRoda} = TelaCheia;
function pvData(iso){ return new Date(iso).toLocaleDateString('pt-BR'); }

// Copias a criar, com o que ja existe marcado, a partir do estado das telas.
function pvCalcular(){
  if(pv.repetir && pv.origem === 'form') return pvCalcularLancar();
  if(pv.repetir && pv.modo === 'rec'){ // recorrencia de um lancamento que ja existe: a unica copia que a tela mostra e a primeira, na data da previa
    const d = Recorrencia.proximaCopiaRecorrente(new Date(pv.base.dataEvento), pv.meses, new Date());
    return {docs:[{...pv.base, dataEvento:(d || new Date()).toISOString()}], iguais:new Set(),
      erro: Recorrencia.avisoDoEstado(pv.aviso) === 'incompleto' ? 'Escolha pelo menos um prazo de aviso ou ligue "Insistir depois do vencimento".' : ''};
  }
  if(pv.fatura) return {docs:[pv.base], iguais:new Set(), erro:''}; // o aviso da fatura nao cria copias
  if(pv.lote) return pvCalcularLote();
  const aviso = Recorrencia.avisoDoEstado(pv.aviso);
  let erro = Recorrencia.validar(pv.meses, pv.qtd);
  if(!erro && aviso === 'incompleto') erro = 'Escolha pelo menos um prazo de aviso ou ligue "Insistir depois do vencimento".';
  let docs = [];
  if(!erro) docs = Recorrencia.montarCopias(pv.base, {intervaloMeses:pv.meses, quantidade:pv.qtd, status:pv.status,
    aviso: aviso || null, numerar:pv.numerar, serieId:pv.ctx.serieId, indiceInicial:pv.ctx.indiceInicial});
  const existentes = A.chavesExistentes();
  const iguais = new Set();
  docs.forEach((d,i)=>{ if(existentes.has(Recorrencia.chaveDuplicado(d))) iguais.add(i); });
  return {docs, iguais, erro};
}

// ---- Tornar previstos em lote (Historico): o mesmo fluxo do Prever, com varios lancamentos de partida e um mes de destino ----
// Demo: .ai/demos/arquivo/demo-previstos-em-lote.html. Os previstos saem com o status da propria origem (a data futura e que os faz
// previstos, como no Prever); a tela nao pergunta status.
function pvStatusDaCopia(o){ return A.listas.status.includes(o.status) ? o.status : A.listas.status[0]; }
function pvDestinosLote(){
  const hoje = new Date(), r = [];
  for(let k=1; k<=3; k++){ const d = new Date(hoje.getFullYear(), hoje.getMonth()+k, 1); r.push({ano:d.getFullYear(), mes0:d.getMonth(), ym:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}); }
  return r;
}
function pvCalcularLote(){
  const aviso = Recorrencia.avisoDoEstado(pv.aviso), L = pv.lote;
  let erro = pv.rep ? (Recorrencia.validar(pv.meses, pv.qtd) || '') : '';
  if(!erro && aviso === 'incompleto') erro = 'Escolha pelo menos um prazo de aviso ou ligue "Insistir depois do vencimento".';
  let docs = [];
  if(!erro){
    const d = L.destinos[L.dest];
    const itens = Recorrencia.montarLote(L.origens, {ano:d.ano, mes0:d.mes0, intervaloMeses:pv.meses, quantidade:pv.rep ? pv.qtd : 0,
      aviso: aviso || null, statusDe:pvStatusDaCopia, serieIdDe:o=>L.series[o.id] || (L.series[o.id] = A.novoSerieId())});
    docs = itens.map(i=>i.doc);
    if(docs.length > Recorrencia.MAX_LOTE) erro = `Este lote criaria ${docs.length} previstos e o máximo é ${Recorrencia.MAX_LOTE} por vez. Marque menos lançamentos ou repita menos meses.`;
  }
  const existentes = A.chavesExistentes(), iguais = new Set();
  docs.forEach((d,i)=>{ if(existentes.has(Recorrencia.chaveDuplicado(d))) iguais.add(i); });
  return {docs, iguais, erro};
}
function pvTelaLote(){
  const c = pv.calc = pvCalcular(), L = pv.lote, n = L.origens.length;
  const ex = c.docs[0];
  const novos = c.docs.length - (pv.dup==='pular' ? c.iguais.size : 0);
  const meses = pv.rep ? pv.qtd + 1 : 1;
  let h = tcCabeca('Tornar previstos', 'fechar');
  h += `<p class="tc-ctx">${n} lançamento${n===1?'':'s'} do Histórico</p>`;
  h += `<div class="tc-card">${tcLinha('dest','Mês de destino',A.esc(A.rotuloMes(L.destinos[L.dest].ym)))}${tcLinha('rep','Repetir',pv.rep ? Recorrencia.fraseRepeticao(pv.qtd,pv.meses).replace('além deste','além do primeiro mês') : 'Só em ' + A.esc(A.rotuloMes(L.destinos[L.dest].ym).split(' ')[0].toLowerCase()))}${tcLinha('avi','Avisar',Recorrencia.fraseAviso(pv.aviso))}</div>`;
  if(!c.erro){
    const datas = ex ? c.docs.filter(d=>d.descricao===ex.descricao).slice(0,3).map(d=>pvData(d.dataEvento)).join(', ') : '';
    const soma = c.docs.reduce((s,d,i)=>s + ((pv.dup==='pular' && c.iguais.has(i)) ? 0 : (d.tipo==='entrada'?1:-1)*Number(d.valor)), 0);
    const parc = L.origens.filter(o=>Recorrencia.copiasRestantesNaParcela(o.descricao) === 0).length;
    h += `<p class="tc-nota">Cria <b>${novos}</b> previsto${novos===1?'':'s'}: ${n} lançamento${n===1?'':'s'} × ${meses} ${meses===1?'mês':'meses'}${pv.dup==='pular' && c.iguais.size ? ` − ${c.iguais.size} que já existem` : ''}`+
      `${ex ? `<br>Exemplo, ${A.esc(ex.descricao)}: <b>${datas}</b>` : ''}<br>Soma <b>${soma<0?'-':soma>0?'+':''}${A.fmtMoeda(Math.abs(soma))}</b>`+
      `${L.origens.some(o=>Recorrencia.lerParcela(o.descricao)) ? '<br>Parcelas (2/10) seguem a numeração e param na última.' : ''}${parc ? `<br>${parc} já na última parcela, de fora.` : ''}</p>`;
  }
  if(c.iguais.size){
    const lista = [...c.iguais].slice(0,4).map(i=>`${A.esc(c.docs[i].descricao)} em ${pvData(c.docs[i].dataEvento)}`).join('; ') + (c.iguais.size>4 ? ` e mais ${c.iguais.size-4}` : '');
    h += `<div class="tc-card" style="margin-top:10px"><div class="tc-dup"><b>${c.iguais.size}</b> já exist${c.iguais.size===1?'e':'em'} em Futuros: ${lista}.</div>`+
      `${tcOpcao('radio','dup','Pular os que já existem',pv.dup==='pular','data-v="pular"')}${tcOpcao('radio','dup','Criar mesmo assim',pv.dup==='criar','data-v="criar"')}</div>`;
  }
  const msg = pv.erro || c.erro;
  if(msg) h += `<div class="tc-erro" role="alert">${A.esc(msg)}</div>`;
  return h;
}
function pvTelaDestino(){
  const L = pv.lote;
  const linhas = L.destinos.map((d,i)=>tcOpcao('radio','dest',A.esc(A.rotuloMes(d.ym)),i===L.dest,`data-v="${i}"`)).join('');
  return tcCabeca('Mês de destino','voltar')+`<div class="tc-card">${linhas}</div>`+
    '<p class="tc-nota">Cada previsto fica no dia do lançamento de origem. Dia que não existe no mês vira o último (31 vira 30/11).</p>';
}
function pvTelaRepetirLote(){
  let h = tcCabeca('Repetir','voltar')+`<div class="tc-card">${tcInterruptor('swRep','Repetir','',pv.rep)}</div>`;
  if(!pv.rep) return h + `<p class="tc-nota">Sem repetir, cada lançamento vira um previsto só, no mês de destino.</p>`;
  const ehPre = Recorrencia.INTERVALOS.some(i=>i.meses===pv.meses);
  let linhas = Recorrencia.INTERVALOS.map(i=>tcOpcao('radio','int',i.rotulo,i.meses===pv.meses,`data-m="${i.meses}"`)).join('');
  if(!ehPre){ const t = Recorrencia.rotuloIntervalo(pv.meses); linhas += tcOpcao('radio','int',t.charAt(0).toUpperCase()+t.slice(1),true,`data-m="${pv.meses}"`); }
  const c = pvCalcular(), ex = c.docs[0];
  const datas = ex ? c.docs.filter(d=>d.descricao===ex.descricao).map(d=>pvData(d.dataEvento)).join(', ') : '';
  return h+`<div class="tc-card">${linhas}</div>`+
    '<div class="tc-card"><button type="button" class="tc-li" data-a="janela" data-tipo="int"><span class="t">Outro intervalo</span><span class="go" aria-hidden="true">›</span></button></div>'+
    `<div class="tc-card"><button type="button" class="tc-li" data-a="janela" data-tipo="qtd"><span class="t"><b>Repetir quantas vezes</b><span class="s">Além do primeiro mês · ${pv.qtd} de ${Recorrencia.MAX_OCORRENCIAS}</span></span><span style="color:var(--muted)">${pv.qtd}</span><span class="go" aria-hidden="true">›</span></button></div>`+
    (c.erro ? '' : `<p class="tc-nota">Datas${ex ? ' de ' + A.esc(ex.descricao) : ''}: <b>${datas}</b></p>`);
}

// ---- Repetir do Lancar (spec repetir-lancar, demo v10): Só este · N vezes · Recorrente, com a linha Avisar ----
const SVG_REP = p=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-4px">${p}</svg>`;
const IC_PILHA = SVG_REP('<rect x="3" y="3" width="14" height="5" rx="1.5"/><rect x="7" y="9.5" width="14" height="5" rx="1.5"/><rect x="3" y="16" width="14" height="5" rx="1.5"/>');
const IC_REC = SVG_REP('<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>');
// A data da primeira copia (ou do proprio lancamento) que a tela mostra. Quem cria as copias e decide o que e futuro e o servidor.
function pvCalcularLancar(){
  const ini = new Date(pv.form.data), hoje = new Date();
  if(pv.soAviso) return {docs:[{dataEvento:ini.toISOString()}], iguais:new Set(), erro:Recorrencia.avisoDoEstado(pv.aviso) === 'incompleto' ? 'Escolha pelo menos um prazo de aviso ou ligue "Insistir depois do vencimento".' : ''};
  const ref = pv.modo === 'rec' ? (Recorrencia.proximaCopiaRecorrente(ini, pv.meses, hoje) || ini) : Recorrencia.somarMeses(ini, pv.meses);
  let erro = Recorrencia.validar(pv.meses, pv.modo === 'vezes' ? pv.qtd : 1);
  if(!erro && Recorrencia.avisoDoEstado(pv.aviso) === 'incompleto') erro = 'Escolha pelo menos um prazo de aviso ou ligue "Insistir depois do vencimento".';
  return {docs:[{dataEvento:ref.toISOString()}], iguais:new Set(), erro:erro || ''};
}
function pvTelaRepetirUnica(){
  const c = pv.calc = pvCalcular(), existente = pv.origem === 'lancamento', b = pv.base;
  const futura = !existente && pv.form.dataFutura, ini = existente ? new Date(b.dataEvento) : new Date(pv.form.data);
  const valor = existente ? Math.abs(A.valorAssinado(b)) : pv.form.valor;
  const desc = existente ? b.descricao : pv.form.descricao;
  const forma = existente ? b.status : pv.form.forma;
  const rot = {vezes:`${IC_PILHA} ${pv.qtd} vezes`, rec:`${IC_REC} Recorrente`};
  const intervalo = tcLinha('rep','Intervalo',A.esc(A.capitalizar(Recorrencia.rotuloIntervalo(pv.meses))));
  const hojeDia = Recorrencia.diaLocal(new Date());
  let h = tcCabeca(pv.ctx.estender ? 'Estender a série' : 'Repetir','fechar');
  h += `<p class="tc-ctx">${pv.ctx.estender ? 'A partir de: ' : ''}${A.esc(desc)} · ${A.fmtMoeda(valor)} · ${A.esc(forma)} · ${ini.toLocaleDateString('pt-BR')}</p>`;
  if(pv.posicoes.length > 1) h += '<div class="seg" role="radiogroup" aria-label="Repetição">'+pv.posicoes.map(m=>`<button type="button" role="radio" aria-checked="${pv.modo===m}" data-a="modo" data-m="${m}">${rot[m]}</button>`).join('')+'</div>';
  if(pv.modo === 'vezes') h += `<div class="tc-card">${intervalo}<button type="button" class="tc-li" data-a="janela" data-tipo="qtd"><span class="t"><b>Repetir quantas vezes</b><span class="s">Além deste lançamento</span></span><span style="color:var(--muted)">${pv.qtd}</span><span class="go" aria-hidden="true">›</span></button></div>`;
  if(pv.modo === 'rec') h += `<div class="tc-card">${intervalo}</div>`;
  h += `<div class="tc-card">${tcLinha('avi','Avisar',Recorrencia.fraseAviso(pv.aviso))}</div>`;
  if(pv.modo === 'vezes'){
    if(existente && pv.temParcela) h += `<div class="tc-card">${tcInterruptor('num','Continuar a numeração das parcelas','2/10 vira 3/10, 4/10…',pv.numerar)}</div>`;
    if(!existente || !c.erro){
      const datas = existente ? c.docs.map(d=>new Date(d.dataEvento)) : Recorrencia.gerarDatas(ini, pv.meses, pv.qtd), n = datas.length;
      const lista = datas.slice(0,4).map(d=>pvData(d)).join(', ') + (n>4 ? ` e mais ${n-4}` : '');
      const nFut = datas.filter(d=>Recorrencia.diaLocal(d) > hojeDia).length;
      h += `<p class="tc-nota">Cria <b>${n}</b> evento${n===1?'':'s'}: <b>${lista}</b><br>Total <b>${A.fmtMoeda(valor*n)}</b>${existente && pv.numerar && pv.qtd>n ? ` · a numeração só comporta mais ${n}` : ''}<br>Dia que não existe no mês vira o último (31/01 mensal: 28/02, 31/03).`+
        (pv.aviso.on ? `<br>Aviso: ${nFut} de ${n} ${n===1?'cópia tem data futura e será avisada':'cópias têm data futura e serão avisadas'}${futura ? ', e este lançamento também' : ''}.` : '')+'</p>';
    }
    if(existente && c.iguais.size){
      const lista = [...c.iguais].slice(0,4).map(i=>pvData(c.docs[i].dataEvento)).join(', ');
      h += `<p class="tc-nota" style="color:var(--danger)"><b style="color:var(--danger)">${c.iguais.size}</b> já exist${c.iguais.size===1?'e':'em'}: ${lista}</p>`+
        `<div class="tc-card">${tcOpcao('radio','dup','Pular os que já existem',pv.dup==='pular','data-v="pular"')}${tcOpcao('radio','dup','Criar mesmo assim',pv.dup==='criar','data-v="criar"')}</div>`;
    }
  }else{
    h += `<p class="tc-nota">${existente ? 'Ao ativar, a próxima cópia nasce agora, em' : 'Ao salvar, a próxima cópia nasce em'} <b>${pvData(c.docs[0].dataEvento)}</b>${existente ? ',' : ''} e já aparece em Futuros. Depois, uma nova a cada vez que a última chega. Sem data final.<br>Cada cópia leva valor, meio de pagamento, tags e nota deste lançamento.`+
      (pv.aviso.on ? `<br>Aviso: a primeira cópia será avisada${futura ? ', e este lançamento também' : ''}.` : '')+'</p>';
  }
  const msg = pv.erro || c.erro;
  if(msg) h += `<div class="tc-erro" role="alert">${A.esc(msg)}</div>`;
  return h;
}
function pvTelaIntervalo(){
  const ehPre = Recorrencia.INTERVALOS.some(i=>i.meses === pv.meses);
  let linhas = Recorrencia.INTERVALOS.map(i=>tcOpcao('radio','int',i.rotulo,i.meses===pv.meses,`data-m="${i.meses}"`)).join('');
  if(!ehPre) linhas += tcOpcao('radio','int',A.esc(A.capitalizar(Recorrencia.rotuloIntervalo(pv.meses))),true,`data-m="${pv.meses}"`);
  return tcCabeca('Intervalo','voltar')+`<div class="tc-card">${linhas}</div>`+
    '<div class="tc-card"><button type="button" class="tc-li" data-a="janela" data-tipo="int"><span class="t">Outro intervalo</span><span class="go" aria-hidden="true">›</span></button></div>';
}
function pvConcluirLancar(){
  const c = pvCalcularLancar();
  if(c.erro){ pv.erro = c.erro; return pvRender(false); }
  pv.aoConcluir({modo:pv.modo, qtd:pv.qtd, meses:pv.meses, aviso:copia(pv.aviso)});
  fecharPrever();
}

// Cada modo da tela cheia diz que tela mostra (por pv.tela) e que rodape tem; o pvRender so pergunta. O modo vem do que o pv carrega.
//   repetir: Repetir e Avisar do Lancar, do Historico e de Futuros (inclui o Avisar solto)   lote: Tornar previstos
//   fatura: aviso da fatura e aviso padrao do cartao (so a tela Avisar)                       externo: tela de quem usa a casca (Paga a fatura)
function modoTc(){ return pv.externo ? 'externo' : pv.fatura ? 'fatura' : pv.lote ? 'lote' : 'repetir'; }
const MODOS_TC = {
  repetir:{tela:()=> pv.tela==='rep' ? pvTelaIntervalo() : pv.tela==='avi' ? pvTelaAvisar() : pvTelaRepetirUnica(), barra:()=> pv.tela==='main' ? pvBarra() : ''},
  lote:{tela:()=> pv.tela==='rep' ? pvTelaRepetirLote() : pv.tela==='avi' ? pvTelaAvisar() : pv.tela==='dest' ? pvTelaDestino() : pvTelaLote(), barra:()=> pv.tela==='main' ? pvBarra() : ''},
  fatura:{tela:()=> pvTelaAvisar(), barra:()=> pvBarraFatura()},
  externo:{tela:()=> pv.externo.tela(), barra:()=> ''}
};
function pvBarra(){
  if(pv.repetir && pv.origem === 'form') return `<div class="tc-barra tc-barra-dupla">${pv.repeticaoGuardada ? '<button type="button" class="tc-sec" data-a="naoRepetir">Não repetir</button>' : ''}<button type="button" class="tc-criar" data-a="concluir">Concluir</button></div>`;
  if(pv.repetir && pv.modo === 'rec') return `<div class="tc-barra"><button type="button" class="tc-criar" id="tcCriar" data-a="ativarRec" aria-busy="${pv.ocupado}">${pv.ocupado ? 'Ativando…' : 'Ativar recorrência'}</button></div>`;
  const c = pv.calc;
  const n = c ? c.docs.length - (pv.dup==='pular' ? c.iguais.size : 0) : 0;
  const palavra = pv.lote ? 'previsto' : 'evento';
  const rotulo = pv.ocupado ? pv.progresso : (n ? `Criar ${n} ${palavra}${n===1?'':'s'}` : 'Criar');
  return `<div class="tc-barra"><button type="button" class="tc-criar" id="tcCriar" data-a="criar" aria-busy="${pv.ocupado}">${rotulo}</button></div>`;
}
// A previa nao monta texto de aviso a partir do lancamento: o aviso diz so a contagem (spec telegram-vinculo, R20), entao a frase e fixa.
function pvBalao(){
  if(!pv.aviso.dias.length) return '';
  return `<div class="tc-card" style="margin-top:10px"><div class="tc-previa"><div class="l">Assim chega</div><div>A contagem, como “1 vence hoje”. O que é cada um você vê ao abrir o app.</div></div></div>`;
}
function pvTelaAvisar(){
  const av = pv.aviso, c = pvCalcular();
  const lista = Recorrencia.listaDePrazos(av.dias).map(d=>tcOpcao('checkbox','dia',Recorrencia.rotuloPrazo(d),av.dias.includes(d),`data-d="${d}"`)).join('');
  const n = av.dias.length, max = Recorrencia.MAX_PRAZOS;
  const outro = n >= max
    ? `<button type="button" class="tc-li cheio" data-a="cheio"><span class="t">Outro prazo<span class="s">Limite de ${max} prazos. Desmarque um para adicionar outro.</span></span></button>`
    : `<button type="button" class="tc-li" data-a="janela" data-tipo="prazo"><span class="t">Outro prazo<span class="s">${n} de ${max} prazos</span></span><span class="go" aria-hidden="true">›</span></button>`;
  const venc = new Date((c.docs[0] || pv.base).dataEvento);
  const datas = [...av.dias].sort((a,b)=>b-a).map(d=>{ const x = new Date(venc); x.setDate(x.getDate()-d); return `<b>${pvData(x)}</b>`; }).join(', ');
  const form = !!pv.repetir && pv.origem === 'form', dn = form && !pv.soAviso; // Repetir do Lancar: sempre com copias; o Avisar solto de Mais e de um lancamento so
  const recEx = !!pv.repetir && pv.origem === 'lancamento' && pv.modo === 'rec';
  return tcCabeca('Avisar','voltar')+
    (form ? `<p class="tc-ctx">${A.esc(pv.form.descricao)} · ${A.fmtMoeda(pv.form.valor)}</p>` : '')+
    (pv.fatura ? `<p class="tc-ctx">${pv.fatura.padrao ? 'Aviso padrão' : 'Fatura ' + A.esc(pv.fatura.rotulo)} · ${A.esc(pv.fatura.meio)}</p>` : '')+
    `<div class="tc-card">${tcInterruptor('sw','Avisar','',av.on)}</div>`+
    (av.on
      ? `<div id="avDica"></div><div class="tc-card">${lista}</div><div class="tc-card">${outro}</div>`+
        `<div class="tc-card">${tcInterruptor('ins','Insistir depois do vencimento','Avisa todo dia, até pagar',av.insistir)}</div>`+
        (dn ? `<p class="tc-nota">Vale para a primeira cópia${pv.form.dataFutura ? ', além deste lançamento' : ''}; as seguintes herdam o aviso, cada uma pelo seu vencimento.</p>${pvBalao(c)}`
          : recEx ? `<p class="tc-nota">Vale para a primeira cópia${pv.base.previsto ? ' e, se este lançamento ainda não venceu, para ele também (desligado, ficam sem aviso)' : ''}; as seguintes herdam o aviso, cada uma pelo seu vencimento.</p>${pvBalao(c)}` : pv.fatura && pv.fatura.padrao
          ? `<p class="tc-nota">Para cada fatura, avisa ${datas||'nenhum prazo'}${av.insistir?' e todo dia depois':''} do vencimento. Vale quando a fatura ganha o vencimento.</p>${pvBalao(c)}`
          : `<p class="tc-nota">Para um vencimento em ${pvData(venc)}, avisa em ${datas||'nenhum dia'}${av.insistir?' e todo dia depois':''}.</p>${pvBalao(c)}`)
      : `<p class="tc-nota">${pv.repetir && !pv.soAviso ? 'Sem aviso, as cópias só aparecem em Futuros.' : pv.fatura && pv.fatura.padrao ? 'Sem aviso padrão, as faturas novas ficam sem aviso até você ligar em Futuros.' : 'Sem aviso, o lançamento só aparece em Futuros.'}</p>`)+
    (pv.erro ? `<div class="tc-erro" role="alert">${A.esc(pv.erro)}</div>` : '');
}

// Janela de baixo com rodas (Outro prazo, Outro intervalo, Repetir quantas vezes).
const PV_JANELAS = {prazo:'Outro prazo', int:'Outro intervalo', qtd:'Repetir quantas vezes'};
function pvHtmlJanela(){
  const j = pv.sheet;
  if(!j) return '';
  return `<div class="tc-ov"><div class="tc-sheet" role="dialog" aria-modal="true" aria-label="${PV_JANELAS[j.tipo]}"><h3>${PV_JANELAS[j.tipo]}</h3>`+
    '<div class="tc-live" id="tcLive"></div><div class="tc-wheels" id="tcWheels"></div>'+
    '<div class="tc-btns"><button type="button" class="no" data-a="no">Cancelar</button><button type="button" class="ok" data-a="ok">OK</button></div></div></div>';
}
function pvValidarJanela(j){
  if(j.tipo === 'prazo') return Recorrencia.validarPrazoNovo(pv.aviso.dias, j.n, j.un===1);
  if(j.tipo === 'int') return Recorrencia.validarIntervaloNovo(j.n, j.un===1);
  return {valor:j.n, texto:`Repetir ${j.n} ${j.n===1?'vez':'vezes'}, além ${pv.lote ? 'do primeiro mês' : 'deste lançamento'}`};
}
function pvPintarJanela(){
  const r = pvValidarJanela(pv.sheet), el = document.getElementById('tcLive');
  if(!el) return;
  el.className = 'tc-live' + (r.erro ? ' err' : '');
  el.textContent = r.erro || r.texto;
}
function pvMontarRodas(){
  const j = pv && pv.sheet, alvo = document.getElementById('tcWheels');
  if(!j || !alvo) return;
  const nums = (a,b)=>Array.from({length:b-a+1}, (_,i)=>String(a+i));
  const maximo = j.tipo==='qtd' ? Recorrencia.MAX_OCORRENCIAS : (j.tipo==='prazo' ? Recorrencia.MAX_DIAS_AVISO : 60);
  alvo.appendChild(tcRoda(nums(1,maximo), j.n-1, i=>{ j.n = i+1; pvPintarJanela(); }));
  if(j.tipo==='prazo') alvo.appendChild(tcRoda(['dia','semana'], j.un, i=>{ j.un = i; pvPintarJanela(); }));
  if(j.tipo==='int') alvo.appendChild(tcRoda(['mês','ano'], j.un, i=>{ j.un = i; pvPintarJanela(); }));
  pvPintarJanela();
}

function pvRender(topo){
  const el = document.getElementById('tc');
  if(!el || !pv) return;
  const antes = el.querySelector('.tc-scr');
  const y = (!topo && antes) ? antes.scrollTop : 0;
  const modo = MODOS_TC[modoTc()], tela = modo.tela();
  el.innerHTML = `<div class="tc-scr"><div class="tc-col">${tela}</div></div>${modo.barra()}${pvHtmlJanela()}`;
  el.querySelector('.tc-scr').scrollTop = y;
  pvMontarRodas();
  pvPintarDica();
  Voltar.sync(); // as telas internas (Repetir, Avisar, Status) e a janela de rodas contam como camadas do botao voltar
}
// A dica de "sem canal ativo" da tela Avisar (Prever, Estender, Repetir, aviso da fatura e aviso padrao do cartao); "Continuar assim" vale ate marcar o aviso de novo.
function pvPintarDica(){
  if(typeof CanaisApp === 'undefined' || !CanaisApp || !pv) return;
  CanaisApp.dica(document.getElementById('avDica'), pv.tela==='avi' && pv.aviso.on && !pv.avDispensado, ()=>{ if(pv) pv.avDispensado = true; });
}
function pvVoltar(){
  if(!pv || pv.ocupado) return;
  if(pv.sheet){ pv.sheet = null; return pvRender(false); }
  if(pv.externo) return pv.externo.voltar(); // a tela externa decide o que guardar e fecha
  if(pv.soAviso){ const volta = pv.aoConcluir, aviso = copia(pv.aviso); fecharPrever(); return volta(aviso); } // o aviso vale ao voltar
  if(pv.tela !== 'main' && !pv.fatura){ pv.tela = 'main'; return pvRender(true); }
  fecharPrever();
}
function fecharPrever(){ TelaCheia.fechar(); pv = null; }
document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && pv) pvVoltar(); });

async function pvCriar(){
  if(!pv || pv.ocupado) return;
  const c = pvCalcular();
  if(c.erro){ pv.erro = c.erro; return pvRender(false); }
  const pular = c.iguais.size > 0 && pv.dup === 'pular';
  const aCriar = c.docs.filter((_,i)=>!(pular && c.iguais.has(i)));
  if(!aCriar.length){ pv.erro = 'Todos os eventos já existem: nada a criar.'; return pvRender(false); }
  pv.ocupado = true; pv.erro = ''; pv.progresso = `Criando 0/${aCriar.length}…`; pvRender(false);
  try{
    const n = await A.criarEventos(aCriar, (feitos,total)=>{
      if(!pv) return;
      pv.progresso = `Criando ${feitos}/${total}…`;
      const b = document.getElementById('tcCriar'); if(b) b.textContent = pv.progresso;
    });
    const emLote = !!pv.lote;
    fecharPrever();
    if(emLote){ A.sairDaSelecaoHist(); A.toast(`✓ ${n} previsto${n===1?'':'s'} criado${n===1?'':'s'}. Veja em Futuros.`); }
    else A.toast(`✓ ${n} evento${n===1?'':'s'} criado${n===1?'':'s'}`);
  }catch(err){
    console.error(err);
    await new Promise(r=>setTimeout(r, 400));   // o que ja foi criado entra no cache; a previa volta a apontar o "ja existe"
    if(!pv) return;
    pv.ocupado = false; pv.dup = 'pular';
    pv.erro = `Parou depois de ${err.criados||0} de ${aCriar.length}: ${A.msgErro(err,'erro ao salvar')} Os que foram criados aparecem como "já existem"; deixe "Pular os que já existem" e tente de novo.`;
    pvRender(false);
  }
}

function pvClique(e){
  const b = e.target.closest('[data-a]');
  if(!b || !pv) return;
  const a = b.dataset.a, av = pv.aviso;
  if(a==='fechar') return pvVoltar();
  if(pv.externo && pv.externo.clique(a, b)) return;
  if(a==='voltar' && (pv.fatura || pv.soAviso)) return pvVoltar();
  if(a==='salvarFatura') return pvSalvarFatura();
  if(a==='voltar'){ pv.tela = 'main'; pv.sheet = null; return pvRender(true); }
  if(a==='ir'){ pv.tela = b.dataset.to; pv.erro = ''; return pvRender(true); }
  if(a==='criar') return pvCriar();
  if(a==='ativarRec') return ativarRecorrencia();
  if(a==='concluir') return pvConcluirLancar();
  if(a==='naoRepetir'){ const volta = pv.aoNaoRepetir; fecharPrever(); return volta(); }
  if(a==='modo'){ pv.modo = b.dataset.m; pv.erro = ''; return pvRender(false); }
  if(a==='num'){ pv.numerar = !pv.numerar; return pvRender(false); }
  if(a==='swRep'){ pv.rep = !pv.rep; return pvRender(false); }
  if(a==='dest'){ pv.lote.dest = parseInt(b.dataset.v,10); pv.tela = 'main'; return pvRender(true); }
  if(a==='dup'){ pv.dup = b.dataset.v; return pvRender(false); }
  if(a==='int'){ pv.meses = parseInt(b.dataset.m,10); return pvRender(false); }
  if(a==='sw'){ av.on = !av.on; if(av.on) pv.avDispensado = false; return pvRender(false); }
  if(a==='ins'){ av.insistir = !av.insistir; return pvRender(false); }
  if(a==='dia'){
    const d = parseInt(b.dataset.d,10), i = av.dias.indexOf(d);
    if(i >= 0) av.dias.splice(i,1); else av.dias.push(d);
    return pvRender(false);
  }
  if(a==='cheio') return;
  if(a==='janela'){
    pv.sheet = {tipo:b.dataset.tipo, n:b.dataset.tipo==='qtd' ? pv.qtd : (b.dataset.tipo==='prazo' ? 5 : 4), un:0};
    return pvRender(false);
  }
  if(a==='no'){ pv.sheet = null; return pvRender(false); }
  if(a==='ok'){
    const j = pv.sheet, r = pvValidarJanela(j);
    if(r.erro) return;
    if(j.tipo==='prazo') av.dias.push(r.valor);
    if(j.tipo==='int') pv.meses = r.valor;
    if(j.tipo==='qtd') pv.qtd = r.valor;
    pv.sheet = null; return pvRender(false);
  }
}

// Abre o fluxo de lote com os lancamentos marcados no Historico (selecaoHist).
async function abrirLote(){
  if(!A.selecaoHist || !A.selecaoHist.size || !A.db) return;
  if(!A.listas.status.length){ A.avisar('Não há forma de pagamento disponível para prever.'); return; }
  await A.lerDadosParaDuplicados();
  const origens = A.lotePelaSelecao();
  if(!origens.length) return;
  fecharPrever();
  pv = {
    lote:{origens, destinos:pvDestinosLote(), dest:0, series:{}},
    base:origens[0], ctx:{}, dup:'pular', tela:'main', sheet:null, erro:'', ocupado:false, progresso:'',
    rep:false, qtd:2, meses:1, aviso:{on:true, dias:[1,0], insistir:true}
  };
  montarTc('Tornar previstos');
}

// Aviso da fatura do cartao (item 46): a MESMA tela "Avisar" do Prever, sem a tela principal por tras; o Salvar fica no rodape e a seta so desiste.
// Demo: .ai/demos/arquivo/demo-aviso-fatura.html. O servidor valida o aviso e exige o vencimento da fatura (que ja existe: so assim a fatura aparece em Futuros).
function pvBarraFatura(){
  return `<div class="tc-barra"><button type="button" class="tc-criar" id="tcCriar" data-a="salvarFatura" aria-busy="${pv.ocupado}">${pv.ocupado ? 'Salvando…' : 'Salvar'}</button></div>`;
}
function abrirAvisoFatura(f){
  if(!f) return;
  fecharPrever();
  const aviso = f.aviso && typeof f.aviso === 'object' ? f.aviso : null;
  pv = {
    fatura:{meio:f.meio, ym:f.ym, rotulo:f.rotulo},
    base:{dataEvento:f.vencimento + 'T12:00:00.000Z', descricao:'Fatura ' + f.rotulo + ' · ' + f.meio, valor:f.valor, tipo:'saida', banco:f.meio},
    ctx:{}, tela:'avi', sheet:null, erro:'', ocupado:false, progresso:'', qtd:1, meses:1,
    aviso:{on:!!aviso, dias:aviso && Array.isArray(aviso.dias) ? [...aviso.dias] : [1,0], insistir:aviso ? aviso.insistir === true : true}
  };
  montarTc('Avisar');
}
// O aviso padrao do cartao (item 48): a mesma tela, aberta pela linha "Aviso (padrao)" de Configurar cartao. E so o modelo que o servidor copia para a fatura
// quando ela ganha o primeiro vencimento; nao muda nenhuma fatura existente.
function abrirAvisoPadrao(meio){
  const cfg = ((A.cartoesResumo && A.cartoesResumo.cartoes) || []).find(c=>c.meio===meio) || {};
  const f = A.cartaoFatura;
  if(!f) return;
  fecharPrever();
  const aviso = cfg.aviso && typeof cfg.aviso === 'object' ? cfg.aviso : null;
  pv = {
    fatura:{meio, ym:null, rotulo:f.rotulo, padrao:true},
    base:{dataEvento:(f.vencimento || f.periodo.fim) + 'T12:00:00.000Z', descricao:'Fatura ' + f.rotulo + ' · ' + meio, valor:f.total, tipo:'saida', banco:meio},
    ctx:{}, tela:'avi', sheet:null, erro:'', ocupado:false, progresso:'', qtd:1, meses:1,
    aviso:{on:!!aviso, dias:aviso && Array.isArray(aviso.dias) ? [...aviso.dias] : [1,0], insistir:aviso ? aviso.insistir === true : true}
  };
  montarTc('Avisar');
}
async function pvSalvarFatura(){
  if(!pv || !pv.fatura || pv.ocupado) return;
  const aviso = Recorrencia.avisoDoEstado(pv.aviso);
  if(aviso === 'incompleto'){ pv.erro = 'Escolha pelo menos um prazo de aviso ou ligue "Insistir depois do vencimento".'; return pvRender(false); }
  const {meio, ym, padrao} = pv.fatura;
  pv.ocupado = true; pv.erro = ''; pvRender(false);
  try{
    if(padrao){
      await A.db.cartaoConfig(meio, {aviso: aviso || null});
      A.apagarMarcas();
      fecharPrever();
      A.toast(aviso ? '✓ Aviso padrão salvo. Vale para as próximas faturas que ganharem vencimento' : '✓ Aviso padrão desligado');
      A.msgCartao = 'Salvo ✓';
      await A.recarregarCartao();
      return;
    }
    await A.db.cartaoFechamento(meio, ym, {aviso: aviso || null});
    fecharPrever();
    A.toast(aviso ? '✓ Aviso da fatura salvo' : '✓ Aviso da fatura desligado');
    A.carregarFuturos();
  }catch(err){
    console.error(err);
    if(!pv) return;
    pv.ocupado = false; pv.erro = A.msgErro(err, 'Não foi possível salvar o aviso. Tente de novo.');
    pvRender(false);
  }
}

// Botao Repetir (ou Estender serie, quando o registro tem serie: parte da ultima ocorrencia carregada). Spec: .ai/specs/repetir-historico-futuros/.
async function abrirRepetirLancamento(id){
  const l = A.acharLancamento(id);
  if(!l || !A.db) return;
  if(!A.listas.status.length){ A.avisar('Não há forma de pagamento disponível para repetir.'); return; }
  await A.lerDadosParaDuplicados(); // a serie e os duplicados olham os lancamentos e os previstos: lidos so agora
  let base = l, ctx;
  if(l.serie){
    const ultima = Recorrencia.ultimaDaSerie(A.lancamentosCache.concat(A.futurosLista()), l.serie.id) || l;
    base = ultima;
    ctx = {estender:true, serieId:l.serie.id, indiceInicial:(ultima.serie ? ultima.serie.indice : l.serie.indice)+1, intervaloPadrao:(ultima.serie||l.serie).intervalo};
  } else {
    ctx = {estender:false, serieId:A.novoSerieId(), indiceInicial:1};
  }
  const temParcela = Recorrencia.lerParcela(base.descricao) !== null;
  fecharPrever();
  pv = {
    repetir:true, origem:'lancamento', base, ctx, temParcela, numerar:temParcela, dup:'pular', tela:'main', sheet:null, erro:'', ocupado:false, progresso:'', modo:'vezes',
    // Recorrente so para quem pode alterar o lancamento, que ainda nao e recorrente nem tem serie (o servidor recusa de qualquer jeito)
    posicoes: !l.serie && !l.recorrente && A.podeMexer(l) ? ['vezes','rec'] : ['vezes'],
    status: A.listas.status.includes(base.status) ? base.status : A.listas.status[0], // as copias saem com o status do original; a data futura e que as faz previstas
    qtd:3, meses:ctx.intervaloPadrao || 1, aviso:avisoInicial(base)
  };
  montarTc(ctx.estender ? 'Estender a série' : 'Repetir');
}

const Repetir = {
  configurar(deps){ A = deps; },
  abrirForm: abrirRepetirLancar,          // linha Repetir de Mais, no Lancar (guarda em formRep ao Concluir)
  abrirAviso: abrirAvisoForm,             // linha Avisar de Mais, no Lancar (lancamento sem repeticao e edicao)
  parar: pararRecorrencia,                // botao Parar recorrencia do Historico e de Futuros
  abrirLancamento: abrirRepetirLancamento,// botao Repetir / Estender serie do Historico e de Futuros
  abrirLote: abrirLote,                   // Tornar previstos (Historico, selecao em lote)
  abrirAvisoFatura: abrirAvisoFatura,     // aviso da fatura (Futuros)
  abrirAvisoPadrao: abrirAvisoPadrao,     // aviso padrao do cartao
  // Casca para telas de fora (Paga a fatura): `estado.externo` = {tela(), voltar(), clique(a, b), muda(e)}.
  abrir(rotulo, estado){ fecharPrever(); pv = Object.assign({tela:'main', sheet:null, erro:'', ocupado:false}, estado); montarTc(rotulo); },
  estado(){ return pv; },
  redesenhar(){ pvRender(false); },
  redesenharAviso(){ if(pv && pv.tela==='avi') pvRender(false); }, // os canais mudaram: a dica da tela Avisar le de novo
  fechar: fecharPrever,
  voltar: pvVoltar,
  camadas(){ return pv ? 1 + (pv.tela !== 'main' ? 1 : 0) + (pv.sheet ? 1 : 0) : 0; } // o botao voltar do celular conta uma entrada por camada
};
raiz.Repetir = Repetir;
if (typeof module !== 'undefined' && module.exports) module.exports = Repetir;
})(typeof window !== 'undefined' ? window : globalThis);
