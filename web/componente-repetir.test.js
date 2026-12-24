// O componente Repetir (web/js/repetir.js): uma tela so para todo lugar que a abre. Rode com: node web/componente-repetir.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const Recorrencia = require('./recorrencia.js');
const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8');
const rep = fs.readFileSync(path.join(__dirname, 'js', 'repetir.js'), 'utf8');
const casca = fs.readFileSync(path.join(__dirname, 'js', 'telacheia.js'), 'utf8');
let falhas = 0;
const fila = [];
const teste = (nome, fn) => fila.push(async () => { try { await fn(); console.log('ok   ' + nome); } catch (e) { falhas++; console.error('FALHOU: ' + nome + '\n  ' + e.message); } });

teste('o app nao tem tela, estado, calculo nem gravacao de repeticao: so chama Repetir.*', () => {
  for (const n of ['pvRender', 'pvClique', 'pvVoltar', 'pvCalcular', 'pvCalcularLancar', 'pvCalcularLote', 'pvTelaRepetirUnica', 'pvTelaIntervalo', 'pvTelaAvisar', 'pvTelaLote', 'pvCriar', 'pvConcluirLancar',
    'pvSalvarFatura', 'ativarRecorrencia', 'abrirRepetirLancar', 'abrirRepetirLancamento', 'abrirAvisoForm', 'abrirAvisoFatura', 'abrirAvisoPadrao', 'abrirLote', 'montarTc', 'fecharPrever', 'avisoInicial', 'pararRecorrencia'])
    assert.ok(!new RegExp('function ' + n + '\\(').test(app), n + ' deveria morar so em repetir.js');
  assert.ok(!/^let pv\b/m.test(app) && !/\bpv = \{/.test(app), 'o app nao guarda o estado pv');
  for (const c of ['Repetir.abrirForm(', 'Repetir.abrirAviso(', 'Repetir.abrirLancamento(id)', 'Repetir.parar(id)', 'Repetir.abrirLote()', 'Repetir.abrirAvisoFatura(', 'Repetir.abrirAvisoPadrao('])
    assert.ok(app.includes(c), 'falta a chamada ' + c);
});
teste('o componente nao conhece o formulario do Lancar: recebe uma foto e devolve o resultado por callback', () => {
  assert.ok(!/document\.getElementById\('f[A-Z]/.test(rep), 'repetir.js nao le campo do formulario');
  assert.ok(!/A\.(formRep|formAviso|atualizarAviso|atualizarLinhaRep|resetarFormRep|dataFuturaForm|lerValorForm)/.test(rep), 'nem o estado dele');
  for (const n of ['formRep', 'formAviso', 'atualizarLinhaRep', 'resetarFormRep', 'dataFuturaForm', 'lerValorForm'])
    assert.ok(!new RegExp('\\n    (get )?' + n + '\\b').test(app.slice(app.indexOf('Repetir.configurar({'), app.indexOf('\n});', app.indexOf('Repetir.configurar({')))), n + ' nao deveria estar no configurar');
});
teste('todo ponto de entrada abre a mesma tela por montarTc e MODOS_TC', () => {
  for (const n of ['abrirRepetirLancar', 'abrirRepetirLancamento', 'abrirAvisoForm', 'abrirLote', 'abrirAvisoFatura', 'abrirAvisoPadrao']) {
    const i = rep.search(new RegExp('function ' + n + '\\(')); const corpo = rep.slice(i, rep.indexOf('\n}', i));
    assert.ok(corpo.includes('montarTc('), n + ' deveria abrir por montarTc');
  }
  assert.ok(rep.includes("repetir:{tela:()=> pv.tela==='rep' ? pvTelaIntervalo() : pv.tela==='avi' ? pvTelaAvisar() : pvTelaRepetirUnica()"));
});
teste('tudo o que o componente le do app (A.xxx) esta em Repetir.configurar', () => {
  const usados = new Set([...rep.matchAll(/\bA\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
  const bloco = app.slice(app.indexOf('Repetir.configurar({'), app.indexOf('\n});', app.indexOf('Repetir.configurar({')));
  const dados = new Set([...bloco.matchAll(/(?:get\s+)?([A-Za-z_$][\w$]*)\s*(?:\(\)\s*\{|,|\n)/g)].map((m) => m[1]));
  const falta = [...usados].filter((u) => !new RegExp('(^|[\\s,])(get\\s+)?' + u + '(\\(\\)|\\s*,|\\s*$)', 'm').test(bloco));
  assert.deepStrictEqual(falta, [], 'faltam no configurar: ' + falta.join(', '));
  assert.ok(usados.size > 20);
});
teste('o Lancar e o Historico/Futuros desenham a mesma tela Repetir (N vezes e Recorrente) com Avisar', async () => {
  const doc = { _tc: null, createElement: () => ({ id: '', attrs: {}, setAttribute() {}, addEventListener() {}, classList: { add() {} }, set innerHTML(v) { this.html = v; }, get innerHTML() { return this.html; }, querySelector: () => ({ scrollTop: 0, focus() {} }), remove() {} }),
    body: { appendChild(e) { doc._tc = e; } }, getElementById: (i) => (i === 'tc' ? doc._tc : { value: i === 'fDesc' ? 'Luz' : i === 'fData' ? '2027-01-10T12:00' : i === 'fStatus' ? 'PAGO' : '' }), documentElement: { style: {} }, addEventListener() {} };
  const lanc = { id: 'l1', descricao: 'Luz', valor: 100, tipo: 'saida', status: 'PAGO', banco: 'Nubank', dataEvento: new Date().toISOString() };
  const A = { acharLancamento: () => lanc, db: {}, listas: { status: ['PAGO'] }, podeMexer: () => true, lerDadosParaDuplicados: async () => {}, lancamentosCache: [], futurosLista: () => [],
    esc: (t) => String(t), fmtMoeda: (v) => 'R$ ' + v, valorAssinado: (l) => -l.valor, lerValorForm: () => 100, dataFuturaForm: () => false, formRep: { modo: 'uma', qtd: 3, meses: 1, aviso: { on: false, dias: [1, 0], insistir: true } },
    formAviso: { on: false, dias: [1, 0], insistir: true }, capitalizar: (t) => t, chavesExistentes: () => new Set(), novoSerieId: () => 's1', avisar() {}, msgErro: String, toast() {}, rotuloMes: String };
  const ctx = { document: doc, Recorrencia, console, Voltar: { sync() {} }, CanaisApp: null, setTimeout, clearTimeout, module: undefined };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(casca, ctx); // a casca tambem le o `document` do contexto
  vm.runInContext(rep, ctx);
  const R = ctx.Repetir; R.configurar(A);
  const tela = () => doc._tc.html;
  const foto = { descricao: 'Luz', valor: 100, forma: 'PAGO', data: '2027-01-10T12:00:00.000Z', dataFutura: true };
  R.abrirForm({ repeticao: { modo: 'uma', qtd: 3, meses: 1, aviso: { on: false, dias: [1, 0], insistir: true } }, lancamento: foto, aoConcluir() {}, aoNaoRepetir() {} }); const form = tela(); R.fechar();
  await R.abrirLancamento('l1');
  {
    const lanc1 = tela();
    assert.ok(form.includes('data-m="vezes"') && form.includes('data-m="rec"') && lanc1.includes('data-m="vezes"') && lanc1.includes('data-m="rec"'), 'as duas abrem N vezes e Recorrente');
    for (const t of [form, lanc1]) assert.ok(t.includes('Avisar') && t.includes('Repetir quantas vezes'), t);
    assert.ok(R.camadas() === 1);
    R.fechar(); assert.ok(R.estado() === null && R.camadas() === 0);
    R.abrirAviso({ aviso: { on: false, dias: [1, 0], insistir: true }, lancamento: foto, aoConcluir() {} }); assert.ok(tela().includes('Avisar') && R.camadas() === 2); R.fechar();
  }
});
teste('Parar recorrencia: so na ponta, pergunta antes, grava e relê; recusar nao faz nada', async () => {
  const chamadas = [];
  const ctx = { document: { addEventListener() {} }, Recorrencia, console, setTimeout, clearTimeout, module: undefined };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(casca, ctx); vm.runInContext(rep, ctx);
  const l = { id: 'l1', descricao: 'Luz' }, regra = { id: 'r1', intervalo: 1, ultimoId: 'l1' };
  const montar = (confirma, ponta, falha) => ({ acharLancamento: () => l, recorrenciaDe: () => (ponta ? regra : null), confirmarModal: async (m) => { chamadas.push('pergunta:' + m.slice(0, 20)); return confirma; },
    db: { pararRecorrencia: async (id) => { chamadas.push('parar:' + id); if (falha) throw new Error('x'); } }, toast: (t, erro) => chamadas.push('toast:' + (erro ? 'erro' : 'ok')), carregarRecorrencias: () => chamadas.push('relê'), msgErro: String });
  const rodar = async (...a) => { chamadas.length = 0; ctx.Repetir.configurar(montar(...a)); await ctx.Repetir.parar('l1'); return chamadas.join(','); };
  assert.strictEqual(await rodar(true, true), 'pergunta:Parar a recorrência ,parar:r1,toast:ok,relê');
  assert.strictEqual(await rodar(false, true), 'pergunta:Parar a recorrência ');
  assert.strictEqual(await rodar(true, false), '', 'fora da ponta nem pergunta');
  assert.strictEqual(await rodar(true, true, true), 'pergunta:Parar a recorrência ,parar:r1,toast:erro');
});
(async () => { for (const f of fila) await f(); process.exit(falhas ? 1 : 0); })();
