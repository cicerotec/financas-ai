// Teste do aviso na tela Repetir de um lancamento que ja existe (web/js/app.js): ela abre com o aviso que o lancamento ja tem
// (sem aviso, desligado) e a tela Avisar do modo Recorrente diz que o aviso vale tambem para o proprio lancamento quando ele
// ainda e previsto. Spec: .ai/specs/recorrencia/spec.md (R17, R19) e .ai/specs/repetir-historico-futuros/spec.md.
// Rode com: node web/recorrencia-aviso.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'js', 'repetir.js'), 'utf8'); // app.js e o componente web/js/repetir.js
const funcao = (nome) => {
  const i = app.indexOf('function ' + nome + '(');
  assert.ok(i >= 0, nome + ' nao existe');
  return app.slice(i, app.indexOf('\n}', i) + 2);
};
const ctx = {};
vm.createContext(ctx);
vm.runInContext(funcao('avisoInicial'), ctx);

let falhas = 0;
const teste = (nome, fn) => {
  try { fn(); console.log('ok   ' + nome); } catch (e) { falhas++; console.error('FALHOU: ' + nome + '\n  ' + e.message); }
};
const igual = (a, b) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
const inicial = (base) => JSON.parse(JSON.stringify(vm.runInContext('avisoInicial', ctx)(base)));

teste('abre com o aviso que o lancamento ja tem, sem compartilhar a lista', () => {
  const aviso = { dias: [14, 5], insistir: false };
  const a = vm.runInContext('avisoInicial', ctx)({ aviso });
  igual(a, { on: true, dias: [14, 5], insistir: false });
  a.dias.push(0);
  igual(aviso.dias, [14, 5]); // mexer na tela nao mexe no lancamento
});
teste('lancamento sem aviso: abre desligado (ao ligar, 1 dia antes, no dia e insiste)', () => {
  igual(inicial({}), { on: false, dias: [1, 0], insistir: true });
});
teste('a tela Avisar do Recorrente de um lancamento existente diz a quem o aviso vale', () => {
  const t = funcao('pvTelaAvisar');
  assert.ok(t.includes('Vale para a primeira cópia') && t.includes('se este lançamento ainda não venceu, para ele também'));
  assert.ok(t.includes("pv.origem === 'lancamento' && pv.modo === 'rec'"));
});
process.exit(falhas ? 1 : 0);
