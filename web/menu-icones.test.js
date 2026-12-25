// Topo do celular (demo-menu-v4-icones): sem o nome da tela, quatro icones de traco (o primeiro e variavel), olho e ⋮.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ler = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

const guarda = {};
global.localStorage = { getItem: k => guarda[k] || null, setItem: (k, v) => { guarda[k] = v; } };
const Icones = require('./js/icones.js');

// 1. posicao variavel: comeca em Futuros, recebe a tela nao fixa e nao muda quando se abre uma fixa
assert.deepStrictEqual(Icones.atalhos(false), ['futuros', 'lancar', 'historico', 'saldos']);
Icones.lembrar('cartao');
assert.strictEqual(Icones.atalhos(false)[0], 'cartao');
for (const t of ['lancar', 'historico', 'saldos', 'sair', 'nada']) Icones.lembrar(t);
assert.strictEqual(Icones.atalhos(false)[0], 'cartao', 'tela fixa ou id desconhecido nao troca a posicao variavel');
assert.strictEqual(guarda['financas.atalho'], 'cartao', 'a escolha fica no aparelho');

// 2. membro nao ve Configuracoes, mesmo que o aparelho a tenha lembrado do dono
Icones.lembrar('configuracoes');
assert.strictEqual(Icones.atalhos(false)[0], 'configuracoes');
assert.strictEqual(Icones.atalhos(true)[0], 'futuros');

// 3. toda tela das abas tem desenho; no topo, so tres nomes vao abreviados
const html = ler('index.html');
const app = ler('js/app.js');
const abas = [...html.matchAll(/<button data-tab="([a-z]+)"[^>]*>([^<]+)<\/button>/g)];
assert.strictEqual(abas.length, 9);
const curtos = { cartao: 'C. Crédito', versoes: 'H. Versões', configuracoes: 'Config.' };
for (const [, id, nome] of abas) {
  assert.ok(!/undefined/.test(Icones.desenho(id)), 'sem desenho: ' + id);
  assert.strictEqual(Icones.rotulo(id, nome), curtos[id] || nome, 'rotulo do topo: ' + id);
}
assert.ok(/setAttribute\('aria-label', nome\)/.test(app), 'o leitor de tela continua com o nome inteiro');

// 4. o topo nao tem mais o titulo nem emoji; o menu e o Sair usam os mesmos desenhos
assert.ok(!/mnTela|mn-tela/.test(html + app), 'o nome da tela saiu do topo');
assert.ok(/<div class="mn-ats" id="mnAts"><\/div>/.test(html), 'os atalhos sao desenhados pelo app');
assert.ok(html.indexOf('<script src="js/icones.js">') > 0 && html.indexOf('<script src="js/icones.js">') < html.indexOf('<script src="js/app.js">'), 'icones.js carregado antes do app.js');
assert.ok(/Icones\.desenho\(t\)/.test(app), 'o menu usa os desenhos');
assert.ok(/Icones\.desenho\('sair'\)/.test(ler('js/usuario.js')), 'o Sair usa o desenho');
const menu = app.slice(app.indexOf('const MENU_APP'), app.indexOf('function fecharMenuApp'));
assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(menu), 'sem emoji no menu');

console.log('menu-icones: ok');
