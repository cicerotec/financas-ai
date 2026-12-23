// Teste da tela "Tornar recorrente" (web/js/app.js): ela abre com o aviso que o lancamento ja tem e diz, na nota, que o
// aviso vale tambem para o proprio lancamento quando ele ainda e previsto (o servidor manda previsto: true).
// Spec: .ai/specs/recorrencia/spec.md, R17 e R19. Rode com: node web/recorrencia-aviso.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const Recorrencia = require('./recorrencia.js');

const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8');
const funcao = (nome) => {
  const i = app.indexOf('function ' + nome + '(');
  assert.ok(i >= 0, nome + ' nao existe');
  return app.slice(i, app.indexOf('\n}', i) + 2);
};
const ctx = {
  Recorrencia, pv: null,
  valorAssinado: () => -10, fmtMoeda: (v) => 'R$ ' + v, dataBR: () => '10/01/2027', esc: (t) => String(t), capitalizar: (t) => t,
  tcCabeca: () => '', tcLinha: (k, t, v) => t + ': ' + v, pvPreviaRec: () => '10/02/2027'
};
vm.createContext(ctx);
vm.runInContext(funcao('novoPvRec') + '\n' + funcao('pvTelaRecorrente'), ctx);
const abrir = (base, rec) => ctx.novoPvRec(base, rec || { id: 'l1' }, 1);
const tela = (base) => { ctx.pv = abrir(base); return ctx.pvTelaRecorrente(); };

let falhas = 0;
const teste = (nome, fn) => {
  try { fn(); console.log('ok   ' + nome); } catch (e) { falhas++; console.error('FALHOU: ' + nome + '\n  ' + e.message); }
};
const igual = (a, b) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b));

teste('abre com o aviso que o lancamento ja tem', () => {
  const aviso = { dias: [14, 5], insistir: false };
  const pv = abrir({ aviso });
  igual(pv.aviso, { on: true, dias: [14, 5], insistir: false });
  pv.aviso.dias.push(0);
  igual(aviso.dias, [14, 5]); // mexer na tela nao mexe no lancamento
});
teste('lancamento sem aviso: o padrao de sempre (ligado, 1 dia e no dia, insiste)', () => {
  igual(abrir({}).aviso, { on: true, dias: [1, 0], insistir: true });
});
teste('o Lancar (formulario) segue desligado', () => {
  igual(abrir({}, { form: true }).aviso, { on: false, dias: [], insistir: false });
});
teste('previsto: a nota diz que o aviso vale tambem para este lancamento', () => {
  const t = tela({ descricao: 'Luz', previsto: true });
  assert.ok(t.includes('se este lançamento ainda não venceu, para ele também'), t);
});
teste('o que ja aconteceu: a nota diz que o aviso vai so nas copias', () => {
  const t = tela({ descricao: 'Luz' });
  assert.ok(t.includes('vai na primeira cópia'), t);
  assert.ok(!t.includes('para ele também'), t);
});
process.exit(falhas ? 1 : 0);
