// Data e hora sempre em dd/mm/aaaa, qualquer que seja o idioma do navegador (web/js/data-hora.js). Rode com: node web/data-hora.test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const DH = require('./js/data-hora.js');
const ler = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const app = ler('js/app.js'), html = ler('index.html');

assert.strictEqual(DH.formatar('2026-12-26T17:25'), '26/12/2026 17:25');
assert.strictEqual(DH.formatar(''), '');
assert.strictEqual(DH.mascarar('261220261725'), '26/12/2026 17:25');
assert.strictEqual(DH.mascarar('2612'), '26/12');
assert.strictEqual(DH.ler('05/03/2027 09:07'), '2027-03-05T09:07');
assert.strictEqual(DH.ler('29/02/2028 00:00'), '2028-02-29T00:00');
for (const ruim of ['', '26/12/2026', '31/02/2027 10:00', '12/26/2026 10:00', '01/01/2027 24:00', '01/01/2027 10:60', '01/01/0027 10:00', '1/2/2027 10:00'])
  assert.strictEqual(DH.ler(ruim), '', 'deveria recusar: ' + ruim);

// todo datetime-local da tela e das janelas passa pelo componente
const ids = [...(html + app).matchAll(/<input[^>]*type="datetime-local"[^>]*>/g)].map((m) => /id="(\w+)"/.exec(m[0])[1]);
assert.deepStrictEqual(ids.sort(), ['cpData', 'fData', 'pfData', 'tData']);
for (const id of ids) assert.ok(app.includes(`DataHora.ligar(document.getElementById('${id}'))`), id + ' sem DataHora.ligar');
assert.ok(html.indexOf('src="js/data-hora.js"') >= 0 && html.indexOf('src="js/data-hora.js"') < html.indexOf('src="js/app.js"'), 'data-hora.js carregado antes do app.js');
// data invalida nao vira "agora" na transferencia nem grava o lancamento
assert.ok(app.includes("DataHora.invalida(document.getElementById('tData'))"), 'transferencia recusa data invalida');
assert.ok(app.includes("if(!document.getElementById('fData').value){"), 'lancamento sem data nao e enviado');
console.log('ok   data e hora em dd/mm/aaaa');
