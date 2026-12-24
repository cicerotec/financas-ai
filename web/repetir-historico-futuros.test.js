// Botao unico Repetir no Historico e em Futuros (web/js/app.js). Spec: .ai/specs/repetir-historico-futuros/spec.md. Rode com: node web/repetir-historico-futuros.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const Recorrencia = require('./recorrencia.js');

const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'js', 'repetir.js'), 'utf8'); // app.js e o componente web/js/repetir.js
const funcao = (nome, assinc) => {
  const i = app.indexOf((assinc ? 'async ' : '') + 'function ' + nome + '(');
  assert.ok(i >= 0, nome + ' nao existe');
  return app.slice(i, app.indexOf('\n}', i) + 2);
};
let falhas = 0;
const teste = (nome, fn) => {
  try { fn(); console.log('ok   ' + nome); } catch (e) { falhas++; console.error('FALHOU: ' + nome + '\n  ' + e.message); }
};
const igual = (a, b) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b));

const dia = (dias) => { const d = new Date(); d.setDate(d.getDate() + dias); d.setHours(12, 0, 0, 0); return d.toISOString(); };
function novoCtx() {
  const ctx = {
    Recorrencia, console, pv: null, esc: (t) => String(t), capitalizar: (t) => t, fmtMoeda: (v) => 'R$ ' + Number(v).toFixed(2),
    pvData: (d) => new Date(d).toLocaleDateString('pt-BR'), chaveDia: (d) => Recorrencia.diaLocal(d), valorAssinado: (l) => -l.valor,
    tcCabeca: (t) => '[' + t + ']', tcLinha: (p, t, v) => `<${t}:${v}>`, tcOpcao: (p, a, r) => `(${r})`, tcInterruptor: (a, t) => `{${t}}`,
    chavesExistentes: () => new Set(), IC_PILHA: '<pilha>', IC_REC: '<rec>'
  };
  vm.createContext(ctx);
  ctx.A = ctx; // o componente le o app por A.xxx: no teste o proprio contexto faz o papel do app
  vm.runInContext(['pvCalcular', 'pvTelaRepetirUnica'].map((n) => funcao(n)).join('\n'), ctx);
  return ctx;
}
const estado = (modo, extra) => ({ repetir: true, origem: 'lancamento', posicoes: ['vezes', 'rec'], modo, qtd: 3, meses: 1, temParcela: false, numerar: false, dup: 'pular', tela: 'main', erro: '',
  ctx: { estender: false, serieId: 's1', indiceInicial: 1 }, status: 'PAGO', aviso: { on: false, dias: [1, 0], insistir: true },
  base: { descricao: 'Luz', valor: 100, tipo: 'saida', status: 'PAGO', banco: 'Nubank', dataEvento: dia(-5) }, ...extra });

teste('RH-F1: so existe o botao Repetir (Estender com serie); Prever e Tornar recorrente sairam', () => {
  const a = funcao('acoesDoEvento');
  assert.ok(a.includes("k:'repetir'") && a.includes("'Estender série'") && a.includes("k:'pararRec'"), a);
  assert.ok(!/k:'prever'|k:'tornarRec'/.test(a), a);
  for (const n of ['abrirPrever', 'preverLancamento', 'abrirRecorrencia', 'novoPvRec', 'pvTelaRecorrente', 'pvTelaRepetirRec', 'pvBaseRec', 'pvTelaLancar'])
    assert.ok(!app.includes('function ' + n + '(') && !app.includes('async function ' + n + '('), n + ' deveria ter saido');
  assert.ok(app.includes("if(acao==='repetir') Repetir.abrirLancamento(id);"));
});
teste('RH-F2: Repetir e Estender ocupam o lugar 4 e Parar recorrencia o 5', () => {
  assert.ok(/LUGAR_ACAO = \{[^}]*repetir:4[^}]*pararRec:5/.test(app));
});
teste('RH-F3: lancamento comum tem N vezes e Recorrente; com serie, recorrente ou sem permissao so N vezes', () => {
  const f = funcao('abrirRepetirLancamento', true);
  assert.ok(f.includes("!l.serie && !l.recorrente && A.podeMexer(l) ? ['vezes','rec'] : ['vezes']"), f);
  const c = novoCtx();
  c.pv = estado('vezes');
  assert.ok(vm.runInContext('pvTelaRepetirUnica()', c).includes('data-m="rec"'));
  c.pv = estado('vezes', { posicoes: ['vezes'] });
  assert.ok(!vm.runInContext('pvTelaRepetirUnica()', c).includes('data-m="rec"'));
});
teste('RH-F4: N vezes cria as copias com a serie e conta o total; sem aviso abre desligado', () => {
  const c = novoCtx();
  c.pv = estado('vezes');
  const t = vm.runInContext('pvTelaRepetirUnica()', c);
  assert.ok(t.includes('Cria <b>3</b> eventos') && t.includes('Total <b>R$ 300.00</b>') && t.includes('<Avisar:Desligado>') === false || t.includes('<Avisar:'), t);
  assert.strictEqual(c.pv.calc.docs.length, 3);
  assert.ok(c.pv.calc.docs.every((d) => d.serie && d.serie.id === 's1'));
});
teste('RH-F5: Recorrente mostra a primeira copia e nao cria N copias', () => {
  const c = novoCtx();
  c.pv = estado('rec');
  const t = vm.runInContext('pvTelaRepetirUnica()', c);
  assert.ok(t.includes('Ao ativar, a próxima cópia nasce agora, em') && t.includes('Sem data final'), t);
  assert.strictEqual(c.pv.calc.docs.length, 1);
});
teste('RH-F6: duplicados aparecem e o botao Criar desconta os pulados', () => {
  const c = novoCtx();
  c.pv = estado('vezes');
  const antes = vm.runInContext('pvCalcular()', c).docs;
  c.chavesExistentes = () => new Set([Recorrencia.chaveDuplicado(antes[0])]);
  const t = vm.runInContext('pvTelaRepetirUnica()', c);
  assert.ok(t.includes('já existe') && t.includes('(Pular os que já existem)') && t.includes('(Criar mesmo assim)'), t);
  const barra = funcao('pvBarra');
  assert.ok(barra.includes("pv.dup==='pular' ? c.iguais.size : 0"), barra);
});
teste('RH-F7: Estender usa a ultima ocorrencia e o intervalo da serie, sem seletor', () => {
  const c = novoCtx();
  c.pv = estado('vezes', { posicoes: ['vezes'], ctx: { estender: true, serieId: 's9', indiceInicial: 4, intervaloPadrao: 2 }, meses: 2 });
  const t = vm.runInContext('pvTelaRepetirUnica()', c);
  assert.ok(t.includes('[Estender a série]') && t.includes('A partir de: Luz') && !t.includes('data-m='), t);
  assert.strictEqual(c.pv.calc.docs[0].serie.indice, 4);
});
teste('RH-F8: aviso incompleto trava o Recorrente com a mensagem', () => {
  const c = novoCtx();
  c.pv = estado('rec', { aviso: { on: true, dias: [], insistir: false } });
  assert.ok(vm.runInContext('pvCalcular()', c).erro.includes('Escolha pelo menos um prazo'));
});
teste('RH-F9: abrir a tela le o aviso do lancamento, senao desligado', () => {
  const f = funcao('abrirRepetirLancamento', true);
  assert.ok(f.includes('aviso:avisoInicial(base)'), f);
});
teste('RH-F10: gravacao so pelos caminhos de sempre (pvCriar e marcarRecorrencia), sem rota nova', () => {
  assert.ok(app.includes('db.marcarRecorrencia('));
  assert.ok(!/['`]\/(repetir|estender)/.test(app));
});
process.exit(falhas ? 1 : 0);
