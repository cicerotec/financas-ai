// Componente da tela cheia (web/js/telacheia.js) e o despacho por modo no app (web/js/app.js). Rode com: node web/telacheia.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const T = require('./js/telacheia.js');
const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'js', 'repetir.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
let falhas = 0;
const teste = (nome, fn) => { try { fn(); console.log('ok   ' + nome); } catch (e) { falhas++; console.error('FALHOU: ' + nome + '\n  ' + e.message); } };

teste('os blocos escapam o texto e carregam a acao', () => {
  assert.ok(T.cabeca('A <b>', 'fechar').includes('A &lt;b&gt;') && T.cabeca('x', 'voltar').includes('data-a="voltar"'));
  assert.ok(T.linha('avi', 'Avisar', 'Desligado').includes('data-a="ir" data-to="avi"'));
  assert.ok(T.interruptor('sw', 'Avisar', '', true).includes('aria-checked="true"') && T.interruptor('sw', 'Avisar', 'sub', false).includes('<span class="s">sub</span>'));
  const o = T.opcao('radio', 'dup', 'Pular', true, 'data-v="pular"');
  assert.ok(o.includes('role="radio"') && o.includes('data-v="pular"') && o.includes('tc-ck on'));
  assert.ok(T.ck(false).includes('tc-ck"') && !T.ck(false).includes('✓'));
});
teste('abrir monta o dialogo, liga os ouvintes e fechar o remove', () => {
  const chamadas = [], els = {};
  const mk = () => { const e = { children: [], attrs: {}, listeners: {}, classList: { add() {} }, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { this.listeners[t] = f; }, querySelector: () => null, remove() { delete els.tc; } }; return e; };
  const doc = { createElement: mk, body: { appendChild: (e) => { els.tc = e; } }, getElementById: (i) => els[i] || null, documentElement: { style: {} } };
  const ctx = { document: doc, window: undefined };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'js', 'telacheia.js'), 'utf8'), ctx);
  const clique = () => {}, muda = () => {};
  ctx.TelaCheia.abrir('Repetir', { clique, muda, desenhar: (topo) => chamadas.push(topo) });
  assert.strictEqual(els.tc.id, 'tc'); assert.strictEqual(els.tc.attrs['aria-label'], 'Repetir'); assert.strictEqual(els.tc.attrs['aria-modal'], 'true');
  assert.strictEqual(els.tc.listeners.click, clique); assert.strictEqual(els.tc.listeners.change, muda);
  assert.deepStrictEqual(chamadas, [true]); assert.strictEqual(doc.documentElement.style.overflow, 'hidden');
  ctx.TelaCheia.fechar();
  assert.ok(!els.tc && doc.documentElement.style.overflow === '');
});
teste('o app carrega o componente antes de si e abre todas as telas por montarTc', () => {
  assert.ok(html.indexOf('<script src="js/telacheia.js">') > 0 && html.indexOf('<script src="js/telacheia.js">') < html.indexOf('<script src="js/app.js">'));
  assert.ok(!/createElement\('div'\);\s*el\.className = 'tc'/.test(app), 'nenhuma tela monta o #tc por conta propria');
  for (const n of ['abrirLote', 'abrirAvisoFatura', 'abrirAvisoPadrao']) {
    const i = app.indexOf('function ' + n + '('); const corpo = app.slice(i, app.indexOf('\n}', i));
    assert.ok(corpo.includes('montarTc('), n + ' deveria usar montarTc');
  }
  for (const n of ['tcCk', 'tcCabeca', 'tcLinha', 'tcInterruptor', 'tcOpcao', 'tcRoda'])
    assert.ok(!app.includes('function ' + n + '('), n + ' mora em telacheia.js');
});
teste('cada modo tem tela e rodape; o pvRender so despacha', () => {
  for (const m of ['repetir', 'lote', 'fatura', 'externo']) assert.ok(new RegExp('\\n  ' + m + ':\\{tela:').test(app), m);
  assert.ok(app.includes('fatura:{tela:()=> pvTelaAvisar(), barra:()=> pvBarraFatura()}'), 'a fatura leva o rodape Salvar');
  assert.ok(app.includes('const modo = MODOS_TC[modoTc()], tela = modo.tela();'));
  assert.ok(!/pvTelaPrincipal|pvTelaRepetir\(/.test(app));
});
process.exit(falhas ? 1 : 0);
