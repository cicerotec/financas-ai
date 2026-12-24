// Linha "Paga a fatura" no Lancar (web/js/app.js), igual a Repetir e Avisar: linha com o valor que abre uma tela.
// Demo: .ai/demos/demo-lancar-v12-paga-fatura.html. Rode com: node web/paga-fatura-linha.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const funcao = (nome) => { const i = app.indexOf('function ' + nome + '('); assert.ok(i >= 0, nome + ' nao existe'); return app.slice(i, app.indexOf('\n}', i) + 2); };
let falhas = 0;
const teste = (nome, fn) => { try { fn(); console.log('ok   ' + nome); } catch (e) { falhas++; console.error('FALHOU: ' + nome + '\n  ' + e.message); } };

const els = { fPagaCartao: { value: '' }, fPagaMes: { value: '' }, fPagaValor: { textContent: '' } };
const ctx = { pv: null, Repetir: { estado: () => ctx.pv }, esc: (t) => String(t), tcCabeca: (t) => '[' + t + ']', tcOpcao: (p, a, r, m) => `(${r}${m ? '*' : ''})`, document: { getElementById: (i) => els[i] } };
vm.createContext(ctx);
vm.runInContext(['fraseFatura', 'atualizarLinhaFatura', 'pvTelaPaga', 'pvGuardarPaga'].map(funcao).join('\n'), ctx);

teste('o HTML tem a linha e os campos escondidos; o select e o mes antigos nao aparecem mais', () => {
  assert.ok(html.includes('id="fPagaAbrir"') && html.includes('id="fPagaValor"'));
  assert.ok(/id="fPagaCartao" class="hidden"/.test(html) && /id="fPagaMes" class="hidden"/.test(html));
  assert.ok(!html.includes('<label for="fPagaCartao">'));
});
teste('a frase da linha: Nenhuma, so o cartao, cartao e mes por extenso', () => {
  assert.strictEqual(ctx.fraseFatura(), 'Nenhuma');
  els.fPagaCartao.value = 'Nubank';
  assert.strictEqual(ctx.fraseFatura(), 'Nubank');
  els.fPagaMes.value = '2027-01';
  assert.strictEqual(ctx.fraseFatura(), 'Nubank · janeiro de 2027');
});
teste('a tela pede o mes so depois de escolher um cartao e avisa enquanto falta', () => {
  ctx.pv = { paga: true, meio: '', ym: '', cartoes: ['Nubank'] };
  let t = ctx.pvTelaPaga();
  assert.ok(t.includes('(Nenhuma*)') && !t.includes('fatMes'), t);
  ctx.pv = { paga: true, meio: 'Nubank', ym: '', cartoes: ['Nubank'] };
  t = ctx.pvTelaPaga();
  assert.ok(t.includes('fatMes') && t.includes('Escolha o mês da fatura'), t);
});
teste('ao voltar, a escolha vai para os campos e a linha; sem cartao o mes e limpo', () => {
  ctx.pv = { paga: true, meio: 'Nubank', ym: '2027-02' }; ctx.pvGuardarPaga();
  assert.strictEqual(els.fPagaValor.textContent, 'Nubank · fevereiro de 2027');
  ctx.pv = { paga: true, meio: '', ym: '2027-02' }; ctx.pvGuardarPaga();
  assert.strictEqual(els.fPagaMes.value, ''); assert.strictEqual(els.fPagaValor.textContent, 'Nenhuma');
});
teste('o voltar guarda a escolha e a tela nao tem rodape de criar', () => {
  const rep = fs.readFileSync(path.join(__dirname, 'js', 'repetir.js'), 'utf8');
  assert.ok(app.includes('voltar:()=>{ pvGuardarPaga(); Repetir.fechar(); }'), 'a escolha vale ao voltar');
  assert.ok(rep.includes('if(pv.externo) return pv.externo.voltar();') && /externo:\{tela:\(\)=> pv\.externo\.tela\(\), barra:\(\)=> ''\}/.test(rep), 'a casca nao tem rodape para a tela externa');
  assert.ok(app.includes("else if(!pv.ym) pv.ym = document.getElementById('fData').value.slice(0,7)"), 'o mes vem preenchido ao escolher o cartao');
});
process.exit(falhas ? 1 : 0);
