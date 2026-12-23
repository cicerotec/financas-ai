// Teste do botao Atualizar de Cartao de credito e Saldos (web/index.html): so o icone, sem a palavra, com o nome em title e aria-label
// (decisao do dono, 2026-12-23: a palavra junto do icone quebrava a linha no celular). Rode com: node web/atualizar-icone.test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, 'css', 'app.css'), 'utf8');

for (const id of ['btnAtualizarCartao', 'btnRecalcularSaldos']) {
  const m = html.match(new RegExp('<button[^>]*id="' + id + '"[^>]*>([\\s\\S]*?)</button>'));
  assert.ok(m, id + ' existe');
  const tag = m[0].slice(0, m[0].indexOf('>') + 1);
  assert.ok(/class="[^"]*\bbtn-ic\b/.test(tag), id + ': classe btn-ic');
  assert.ok(/aria-label="Atualizar"/.test(tag) && /title="Atualizar"/.test(tag), id + ': nome em aria-label e title');
  assert.ok(/<svg/.test(m[1]), id + ': tem o icone');
  assert.strictEqual(m[1].replace(/<svg[\s\S]*?<\/svg>/g, '').trim(), '', id + ': nenhum texto visivel ao lado do icone');
}
assert.ok(/button\.ghost\.btn-ic\{[^}]*width:44px;[^}]*height:44px/.test(css), 'alvo de toque de 44 px');
console.log('atualizar-icone ok');
