// Repetir unificado no Lancar (web/js/app.js). Spec: .ai/specs/repetir-lancar/spec.md (T1 a T16). Rode com: node web/repetir-lancar.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const Recorrencia = require('./recorrencia.js');

const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'js', 'repetir.js'), 'utf8'); // app.js e o componente web/js/repetir.js
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const funcao = (nome, assinc) => {
  const ini = (assinc ? 'async ' : '') + 'function ' + nome + '(';
  const i = app.indexOf(ini);
  assert.ok(i >= 0, nome + ' nao existe');
  return app.slice(i, app.indexOf('\n}', i) + 2);
};
const constante = (nome) => {
  const i = app.indexOf('const ' + nome + ' =');
  assert.ok(i >= 0, nome + ' nao existe');
  return app.slice(i, app.indexOf('\n', i) + 1);
};

let falhas = 0;
const teste = async (nome, fn) => {
  try { await fn(); console.log('ok   ' + nome); } catch (e) { falhas++; console.error('FALHOU: ' + nome + '\n  ' + e.message); }
};
const igual = (a, b) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b));

const pad = (n) => String(n).padStart(2, '0');
// valor de um datetime-local (hora local), a `dias` de hoje
const dataForm = (dias) => { const d = new Date(); d.setDate(d.getDate() + dias); d.setHours(12, 0, 0, 0); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T12:00`; };

function novoCtx(campos) {
  const els = {};
  const el = (id) => (els[id] = els[id] || { value: campos[id] === undefined ? '' : campos[id], checked: false, textContent: '', classList: { toggle() {}, add() {}, remove() {}, contains: () => false } });
  const ctx = {
    Recorrencia, console, pv: null, editandoId: null, esc: (t) => String(t), capitalizar: (t) => t.charAt(0).toUpperCase() + t.slice(1),
    fmtMoeda: (v) => 'R$ ' + Number(v).toFixed(2), pvData: (d) => new Date(d).toLocaleDateString('pt-BR'),
    chaveDia: (d) => Recorrencia.diaLocal(d), lerValorForm: () => 50,
    tcCabeca: (t) => '[' + t + ']', tcLinha: (para, t, v) => `<${t}:${v}>`, tcOpcao: (p, a, r) => `(${r})`, tcInterruptor: () => '', pvBalao: () => '',
    document: { getElementById: el, documentElement: { style: {} } },
    fecharPrever: () => { ctx.pv = null; }, pvRender: () => {}, atualizarLinhaRep: () => { ctx.linhaAtualizada = true; },
    IC_PILHA: '<pilha>', IC_REC: '<rec>', SVG_REP: () => '', toast: () => {}
  };
  vm.createContext(ctx);
  ctx.A = ctx; // o componente le o app por A.xxx: no teste o proprio contexto faz o papel do app
  ctx.els = els; ctx.el = el;
  return ctx;
}
const carregar = (ctx, ...nomes) => vm.runInContext(nomes.map((n) => funcao(n)).join('\n') + '\n' + constante('novoFormRep'), ctx);
// a foto do lancamento que o app entrega ao componente (fotoDoLancamentoForm): a data vem de `dias` a partir de hoje
const formDe = (dias) => ({ descricao: 'Fone', valor: 50, forma: 'PAGO', data: new Date(dataForm(dias)).toISOString(), dataFutura: dias > 0 });
const estado = (modo, extra) => ({ repetir: true, origem: 'form', posicoes: ['vezes', 'rec'], base: {}, ctx: {}, tela: 'main', sheet: null, erro: '', modo, qtd: 3, meses: 1, aviso: { on: false, dias: [1, 0], insistir: true }, form: formDe(3), ...extra });

(async () => {
  // RL-F1: a tela so tem N vezes e Recorrente; a linha Avisar vale em qualquer data
  await teste('a tela Repetir tem N vezes e Recorrente, sem Só este; Avisar ativa em qualquer data (T7)', () => {
    for (const dias of [3, 0, -1]) {
      const c = novoCtx({ fData: dataForm(dias), fDesc: 'Fone', fStatus: 'PAGO' });
      carregar(c, 'dataFuturaForm', 'pvCalcular', 'pvCalcularLancar', 'pvTelaRepetirUnica', 'formDataLancar');
      c.pv = estado('vezes', { form: formDe(dias) });
      const t = vm.runInContext('pvTelaRepetirUnica()', c);
      assert.ok(t.includes('<Avisar:Desligado>') && !t.includes('tc-li desl'), 'dias=' + dias + ' ' + t);
      assert.ok(!t.includes('Só este') && t.includes('data-m="vezes"') && t.includes('data-m="rec"'), t);
    }
  });

  // RL-F2: N vezes e Recorrente: Avisar ativa em qualquer data; a nota diz quantas copias serao avisadas (T11)
  await teste('N vezes e Recorrente de hoje: Avisar ativa e a nota conta as copias avisadas (T11)', () => {
    const c = novoCtx({ fData: dataForm(0), fDesc: 'Fone', fStatus: 'PAGO' });
    carregar(c, 'dataFuturaForm', 'pvCalcular', 'pvCalcularLancar', 'pvTelaRepetirUnica', 'formDataLancar');
    c.pv = estado('vezes', { form: formDe(0), aviso: { on: true, dias: [1, 0], insistir: true } });
    let t = vm.runInContext('pvTelaRepetirUnica()', c);
    assert.ok(t.includes('<Avisar:') && !t.includes('tc-li desl'), t);
    assert.ok(t.includes('Aviso: 3 de 3 cópias têm data futura e serão avisadas') && !t.includes('este lançamento também'), t);
    assert.ok(t.includes('Total <b>R$ 150.00</b>'), 'o total e o valor vezes N (T6): ' + t);
    c.pv = estado('rec', { form: formDe(0), aviso: { on: true, dias: [1, 0], insistir: true } });
    t = vm.runInContext('pvTelaRepetirUnica()', c);
    assert.ok(t.includes('<Avisar:') && t.includes('a primeira cópia será avisada') && t.includes('Sem data final'), t);
  });

  // RL-F3: resumo da linha (T2)
  await teste('resumo da linha Repetir nos tres modos, com e sem aviso (T2)', () => {
    const c = novoCtx({});
    carregar(c, 'resumoRep');
    c.capitalizar = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const r = (f) => { c.formRep = f; return vm.runInContext('resumoRep()', c); };
    const av = (on) => ({ on, dias: [1, 0], insistir: true });
    assert.strictEqual(r({ modo: 'uma', qtd: 3, meses: 1, aviso: av(true) }), 'Não');
    assert.strictEqual(r({ modo: 'vezes', qtd: 3, meses: 1, aviso: av(false) }), '3× mensal');
    assert.strictEqual(r({ modo: 'vezes', qtd: 3, meses: 1, aviso: av(true) }), '3× mensal · 🔔');
    assert.strictEqual(r({ modo: 'rec', qtd: 3, meses: 1, aviso: av(false) }), '🔁 Mensal, sem fim');
    assert.strictEqual(r({ modo: 'rec', qtd: 3, meses: 3, aviso: av(true) }), '🔁 Trimestral, sem fim · 🔔');
  });

  // RL-F4: Concluir guarda, a seta descarta, Limpar volta ao padrao (T9)
  await teste('Concluir guarda em formRep; a seta descarta; o padrao abre com o aviso desligado (T3, T9)', () => {
    const c = novoCtx({ fData: dataForm(3), fDesc: 'Fone', fStatus: 'PAGO' });
    carregar(c, 'copia', 'pvCalcularLancar', 'pvConcluirLancar', 'pvVoltar');
    igual(vm.runInContext('novoFormRep()', c), { modo: 'uma', qtd: 3, meses: 1, aviso: { on: false, dias: [1, 0], insistir: true } });
    vm.runInContext('formRep = novoFormRep()', c);
    const guarda = (r) => { vm.runInContext('formRep = ' + JSON.stringify(r), c); c.linhaAtualizada = true; };
    const abrir = (extra) => { c.pv = estado('vezes', { aoConcluir: guarda, aoNaoRepetir: () => {}, ...extra }); };
    abrir({ qtd: 5, meses: 3, aviso: { on: true, dias: [30, 1], insistir: false } });
    vm.runInContext('pvVoltar()', c); // seta: descarta
    assert.strictEqual(c.pv, null);
    igual(vm.runInContext('formRep', c), { modo: 'uma', qtd: 3, meses: 1, aviso: { on: false, dias: [1, 0], insistir: true } });
    abrir({ qtd: 5, meses: 3, aviso: { on: true, dias: [30, 1], insistir: false } });
    vm.runInContext('pvConcluirLancar()', c);
    assert.strictEqual(c.pv, null);
    assert.ok(c.linhaAtualizada);
    igual(vm.runInContext('formRep', c), { modo: 'vezes', qtd: 5, meses: 3, aviso: { on: true, dias: [30, 1], insistir: false } });
    abrir({ qtd: 0, meses: 1 }); // quantidade invalida: nao guarda e mostra o erro na propria tela
    vm.runInContext('pvConcluirLancar()', c);
    assert.ok(c.pv && c.pv.erro, 'deveria mostrar o erro');
    assert.strictEqual(vm.runInContext('formRep.qtd', c), 5);
  });

  // RL-F5 e RL-F6: o corpo e as rotas do salvar nos tres modos
  const salvar = async (modo, dias, extra, avisoCaixa) => {
    const adds = [];
    const c = novoCtx({ fData: dataForm(dias), fDesc: 'Fone', fStatus: 'PAGO', fTipo: 'saida', fNota: '', fBanco: 'ITAU' });
    Object.assign(c, {
      db: { collection: () => ({ add: async (d) => { adds.push(d); } }) }, tagsSelecionadas: new Set(), garantirTags: async () => {},
      ehMeioCartao: () => false, marcaDoFormulario: () => null, avisar: async (t) => { adds.avisos = (adds.avisos || []).concat(t); },
      confirmarModal: async () => true, jaExisteIgual: async () => false, lerDadosParaDuplicados: async () => {}, chavesExistentes: () => new Set(),
      limparFormulario: () => {}, lerAvisoDoFormulario: () => avisoCaixa || null, msgErro: (e) => String(e), formRep: null
    });
    carregar(c, 'dataFuturaForm', 'novoSerieId', 'formDataLancar');
    vm.runInContext(funcao('criarEventos', true).replace(/^function/, 'async function') + '\n' + funcao('salvarLancamentoInterno', true).replace(/^function/, 'async function'), c);
    c.formRep = { modo, qtd: 3, meses: 1, aviso: { on: true, dias: [30, 1], insistir: true }, ...extra };
    await vm.runInContext('salvarLancamentoInterno()', c);
    return adds;
  };
  await teste('salvar sem Repetir: o aviso e o da caixa Avisar; nenhum campo derivado (T13)', async () => {
    let a = await salvar('uma', 5, {}, { dias: [7], insistir: false });
    assert.strictEqual(a.length, 1); igual(a[0].aviso, { dias: [7], insistir: false });
    a = await salvar('uma', 5, {}, null);
    assert.strictEqual(a.length, 1); assert.strictEqual(a[0].aviso, undefined);
    for (const d of a) { assert.strictEqual(d.previsto, undefined); assert.strictEqual(d.excluirDoTotal, undefined); assert.strictEqual(d.recorrente, undefined); assert.strictEqual(d.serie, undefined); }
  });
  await teste('salvar N vezes de hoje: o lancamento mais 3 copias, todos com o mesmo aviso e a serie (T13, T6)', async () => {
    const a = await salvar('vezes', 0);
    assert.strictEqual(a.length, 4);
    const ids = new Set(a.map((d) => d.serie.id)); assert.strictEqual(ids.size, 1);
    igual(a.map((d) => d.serie.indice), [1, 2, 3, 4]);
    for (const d of a) { igual(d.aviso, { dias: [30, 1], insistir: true }); assert.strictEqual(d.previsto, undefined); assert.strictEqual(d.recorrente, undefined); }
  });
  await teste('salvar Recorrente de hoje: um POST com recorrente e o aviso no corpo (T13, S2)', async () => {
    const a = await salvar('rec', 0, { meses: 3 });
    assert.strictEqual(a.length, 1);
    igual(a[0].recorrente, { intervalo: 3 }); igual(a[0].aviso, { dias: [30, 1], insistir: true }); assert.strictEqual(a[0].serie, undefined);
  });
  await teste('salvar com aviso ligado e sem prazo nenhum: avisa e nao grava', async () => {
    const a = await salvar('vezes', 3, { aviso: { on: true, dias: [], insistir: false } });
    assert.strictEqual(a.length, 0); assert.ok(a.avisos);
  });

  // RL-F7: a tela Avisar do Repetir
  await teste('tela Avisar: notas de N vezes e Recorrente (T7)', () => {
    const c = novoCtx({ fData: dataForm(5), fDesc: 'Fone', fStatus: 'PAGO' });
    carregar(c, 'dataFuturaForm', 'pvCalcular', 'pvCalcularLancar', 'pvTelaAvisar', 'formDataLancar');
    c.pvData = (d) => String(d).slice(0, 10);
    let t;
    c.pv = estado('rec', { tela: 'avi', aviso: { on: true, dias: [30, 1], insistir: false } });
    t = vm.runInContext('pvTelaAvisar()', c);
    assert.ok(t.includes('Vale para a primeira cópia, além deste lançamento; as seguintes herdam'), t);
    c.pv = estado('vezes', { tela: 'avi', aviso: { on: false, dias: [1, 0], insistir: true } });
    t = vm.runInContext('pvTelaAvisar()', c);
    assert.ok(t.includes('Sem aviso, as cópias só aparecem em Futuros.'), t);
  });

  // RL-F8: a tela, a subtela e as rodas contam como camadas do botao voltar
  await teste('camadas do botao voltar: o pv conta tela, subtela e rodas (T12)', () => {
    assert.ok(app.includes("return pv ? 1 + (pv.tela !== 'main' ? 1 : 0) + (pv.sheet ? 1 : 0) : 0;") && app.includes('n += Repetir.camadas();'));
    assert.ok(app.includes('if(Repetir.estado()){ Repetir.voltar(); return; }'));
  });

  // RL-F9: o codigo antigo do lancamento novo saiu; a edicao ainda tem a caixa Avisar
  await teste('sem os blocos antigos de Repetir e Recorrente; a caixa Avisar antiga virou a linha que abre a tela Avisar (T1, T15)', () => {
    for (const nome of ['htmlRepeticao', 'ligarRepeticao', 'lerRepeticao', 'abrirRecorrenciaForm', 'atualizarCampoRepetir', 'atualizarDicaRepeticao', 'formRec', 'fRecAbrir', 'fRepetirWrap', 'fRepetirMount'])
      assert.ok(!app.includes(nome) && !html.includes(nome), nome + ' deveria ter saido');
    assert.ok(html.includes('id="fRepAbrir"') && html.includes('id="fRepValor"'));
    assert.ok(!app.includes('htmlAviso') && html.includes('id="fAvisarAbrir"') && app.includes("return dataFuturaForm() && formRep.modo === 'uma'"));
    assert.ok(!app.includes('Total de ocorrências (com este)'));
  });

  await teste('Não repetir volta ao padrao e a tela nao oferece Só este (T3, T9)', () => {
    assert.ok(!funcao('pvTelaRepetirUnica').includes('Só este'));
    assert.ok(app.includes('data-a="naoRepetir"') && app.includes("if(a==='naoRepetir'){ const volta = pv.aoNaoRepetir; fecharPrever(); return volta(); }"));
  });

  // lancamento sem repeticao: a linha Avisar de Mais abre a mesma tela Avisar (prazo de 30 dias) e o que se escolhe vale ao voltar
  await teste('Avisar de Mais (sem repeticao): tela Avisar com vencimento proprio e o aviso vale ao voltar', () => {
    const c = novoCtx({ fData: dataForm(5), fDesc: 'Fone', fStatus: 'PAGO' });
    carregar(c, 'copia', 'dataFuturaForm', 'pvCalcular', 'pvCalcularLancar', 'pvTelaAvisar', 'formDataLancar', 'pvVoltar', 'preencherAvisoNoFormulario', 'lerAvisoDoFormulario', 'avisoFormVisivel');
    c.atualizarAviso = () => {}; c.formRep = { modo: 'uma' };
    vm.runInContext(constante('novoAvisoForm') + 'let formAviso = novoAvisoForm();', c);
    // o componente devolve o aviso por aoConcluir; o app (aqui, o teste) o guarda em formAviso
    c.pv = estado('uma', { form: formDe(5), soAviso: true, tela: 'avi', aviso: { on: true, dias: [30, 1], insistir: false }, aoConcluir: (a) => vm.runInContext('formAviso = ' + JSON.stringify(a), c) });
    const t = vm.runInContext('pvTelaAvisar()', c);
    assert.ok(t.includes('Para um vencimento em') && !t.includes('Vale para a primeira cópia'), t);
    vm.runInContext('pvVoltar()', c);
    assert.strictEqual(c.pv, null);
    igual(vm.runInContext('lerAvisoDoFormulario()', c), { dias: [30, 1], insistir: false });
    vm.runInContext('formRep = { modo: "vezes" }', c); // com Repetir a linha some e o aviso do formulario nao vale
    assert.strictEqual(vm.runInContext('lerAvisoDoFormulario()', c), null);
  });

  // T14: abrir a tela nao le nada do servidor
  await teste('abrir a tela Repetir nao le nada do servidor (T14)', () => {
    const corpo = funcao('abrirRepetirLancar') + funcao('pvTelaRepetirUnica') + funcao('pvTelaIntervalo');
    assert.ok(!/\bdb\.|garantir|carregar|fetch\(/.test(corpo), corpo);
  });

  if (falhas) { console.error('\n' + falhas + ' falha(s)'); process.exit(1); }
  console.log('\ntudo certo');
})();
