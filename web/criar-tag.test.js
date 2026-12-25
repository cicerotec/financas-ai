// Criar tag no Lançar (demo-lancar-v13-criar-tag): o botão mora no campo de busca, fora dos resultados, e pergunta
// antes de criar uma tag parecida. Rode com: node web/criar-tag.test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
function funcao(nome){
  const ini = app.indexOf('function ' + nome + '(');
  assert.ok(ini >= 0, nome + ' existe');
  return app.slice(ini, app.indexOf('\n}', ini) + 2);
}

// o "Criar" não entra mais na fila de resultados
assert.ok(!funcao('renderTagPicker').includes('tg-criar'), 'resultados sem botão Criar');
// e fica dentro do campo de busca
const busca = html.slice(html.indexOf('class="tg-busca"'));
assert.ok(busca.slice(0, busca.indexOf('</div>')).includes('id="tgNovo"'), 'Criar dentro do campo');

const base = `function normTxt(s){ return String(s||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase(); }
  function limpaTagBusca(s){ return String(s||'').trim().replace(/^#/,''); }
  let tagBusca = digitado, tagAviso = '', tagPergunta = null;
  const tagsUniverso = ()=>todas, renderTagPicker = ()=>{}, criarTagLancar = v=>criadas.push(v);`;
function tocar(digitado, todas = ['Variavel', 'Mercado', 'mercado-mensal']){
  const criadas = [];
  const r = new Function('digitado', 'todas', 'criadas',
    base + funcao('tagParecida') + funcao('tocarCriarTag') + 'tocarCriarTag(); return {aviso:tagAviso, pergunta:tagPergunta};')(digitado, todas, criadas);
  return {...r, criadas};
}

// texto incompleto ou com uma letra errada: pergunta, não cria
for(const t of ['Variave', 'variav', 'Varivel', 'Variavell']){
  const r = tocar(t);
  assert.deepStrictEqual(r.criadas, [], t);
  assert.strictEqual(r.pergunta.parecida, 'Variavel', t);
}
assert.strictEqual(tocar('merc').pergunta.parecida, 'Mercado'); // a mais curta
// tag nova de verdade: cria direto
assert.deepStrictEqual(tocar('#viagem').criadas, ['viagem']);
// já existe (sem acento nem maiúscula) ou campo vazio: só explica
for(const t of ['variável', '', '  ']){
  const r = tocar(t);
  assert.deepStrictEqual(r.criadas, []);
  assert.strictEqual(r.pergunta, null);
  assert.ok(r.aviso, 'tem frase');
}
// o Enter passa pelo mesmo caminho do botão: não cria direto
const enter = app.slice(app.indexOf("campoBusca.addEventListener('keydown'"));
const corpoEnter = enter.slice(0, enter.indexOf('\n  });'));
assert.ok(corpoEnter.includes('tocarCriarTag()') && !corpoEnter.includes('criarTagLancar('), 'o Enter pergunta antes de criar');
console.log('criar-tag.test.js ok');
