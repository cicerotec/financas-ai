// Busca de lancamentos (web/busca.js): o componente que guarda o periodo, a busca por texto e os filtros. Rode com: node web/busca.test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const B = require('./busca.js');

// 1. o texto: sem acento, sem maiusculas, sem "#" no comeco; a busca olha descricao, nota e tags
assert.strictEqual(B.termoBusca('  #Farmácia   Central '), 'farmacia central');
assert.strictEqual(B.textoBuscavel({ descricao: 'Açaí', nota: 'Nota', tags: ['Lazer'] }), 'acai nota lazer');

// DOM de mentira: um no por seletor, que guarda ouvintes, classes e texto
function no() {
  const filhos = {}, ouvintes = {}, classes = new Set();
  return {
    innerHTML: '', textContent: '', value: '', checked: false, disabled: false, dataset: {}, filhos, classes,
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) },
    querySelector(s) { return filhos[s] || (filhos[s] = no()); },
    querySelectorAll: () => [],
    addEventListener(t, f) { (ouvintes[t] = ouvintes[t] || []).push(f); },
    disparar(t, e) { return Promise.all((ouvintes[t] || []).map((f) => f(e))); },
    setAttribute() {}, focus() {}
  };
}
global.document = { addEventListener() {} };

function montar(extra) {
  const chamadas = { redesenhos: 0, periodos: 0, buscas: [] };
  const cfg = Object.assign({
    nome: 'Histórico', unidade: 'lançamento(s)', unidadeSimples: 'lançamentos', topo: no(), fim: no(), janela: no(),
    esc: String, cortar: (t) => t, mesAtual: () => '2026-12', rotuloMes: (ym) => 'Mês ' + ym, mesAbrev: (ym) => ym,
    tabela: () => false, confirmar: async () => true, disponivel: () => true, status: () => ['PAGO'], meios: () => ['Carteira'], marcaMeio: () => '',
    tags: () => ({ n: () => 0, casa: () => true, descricao: () => '', limpar() {}, render() {} }),
    procurar: async (p) => { chamadas.buscas.push(p); return { encontrados: 1, varridos: 2 }; },
    aoMudar: () => { chamadas.redesenhos++; }, aoMudarPeriodo: async () => { chamadas.periodos++; }
  }, extra);
  const b = B.criar(cfg);
  const q = (k) => (cfg.topo.filhos['[data-bl="' + k + '"]'] ? cfg.topo : cfg.janela).querySelector('[data-bl="' + k + '"]');
  const tocar = (alvo, attr, dataset) => ({ target: { closest: (s) => (s === '[' + attr + ']' ? { dataset } : null) } });
  return { b, cfg, chamadas, q, tocar };
}

(async () => {
  // 2. abre em 30 dias, mais recentes primeiro, sem busca
  const t = montar();
  assert.strictEqual(t.b.periodo(), '30d');
  assert.strictEqual(t.b.asc(), false);
  assert.strictEqual(t.b.buscando(), false);
  assert.strictEqual(t.b.limites().fim, '');

  // 3. o periodo do topo e o "Ver 90d" do fim trocam o periodo e pedem a tela para carregar
  await t.cfg.topo.disparar('click', t.tocar('topo', 'data-bl-per', { blPer: '180d' }));
  assert.strictEqual(t.b.periodo(), '180d');
  await t.cfg.fim.disparar('click', t.tocar('fim', 'data-bl-per', { blPer: '90d' }));
  assert.strictEqual(t.b.periodo(), '90d');
  assert.strictEqual(t.chamadas.periodos, 2);

  // 4. as setas andam pelo mes, e um mes escolhido tem limite de cima
  await t.cfg.topo.disparar('click', t.tocar('topo', 'data-bl-mes', { blMes: '1' }));
  assert.strictEqual(t.b.periodo(), 'mes');
  assert.strictEqual(t.b.mes(), '2027-01');
  assert.strictEqual(t.b.limites().fim, new Date(2027, 1, 1).toISOString());

  // 5. a busca olha o que esta marcado; "Buscar em tudo" nao tem limite
  t.q('texto').value = ' #Mercado ';
  await t.q('buscar').disparar('click', {});
  assert.strictEqual(t.chamadas.buscas[0].termo, 'mercado');
  assert.strictEqual(t.chamadas.buscas[0].ini, new Date(2027, 0, 1).toISOString());
  assert.strictEqual(t.b.buscando(), true);
  await t.q('escopo').disparar('click', t.tocar('escopo', 'data-bl-tudo', {}));
  await new Promise((r) => setImmediate(r));
  assert.deepStrictEqual([t.chamadas.buscas[1].ini, t.chamadas.buscas[1].fim], ['', '']);

  // 6. filtros: forma de pagamento, meio e ocultos; "Limpar busca e filtros" volta tudo
  const l = { status: 'PAGO', banco: 'Carteira' };
  await t.q('jan').disparar('click', t.tocar('jan', 'data-bl-f', { blF: 'st', v: 'OUTRA' }));
  assert.strictEqual(t.b.casa(l), false);
  assert.strictEqual(t.b.nFiltros(), 1);
  assert.strictEqual(t.b.casa(Object.assign({}, l, { status: 'OUTRA', oculto: true })), false, 'oculto fica de fora');
  t.q('ocultos').checked = true;
  assert.strictEqual(t.b.casa(Object.assign({}, l, { status: 'OUTRA', oculto: true })), true);
  t.b.limparTudo();
  assert.strictEqual(t.b.nFiltros(), 0);
  assert.strictEqual(t.b.buscando(), false);
  assert.strictEqual(t.b.casa(l), true);

  // 7. duas telas na mesma pagina nao dividem escolhas
  const a = montar(), c = montar();
  await a.cfg.topo.disparar('click', a.tocar('topo', 'data-bl-per', { blPer: '180d' }));
  assert.strictEqual(c.b.periodo(), '30d');

  // 8. o componente nao usa id fixo, e o app o carrega antes do app.js
  const fonte = fs.readFileSync(path.join(__dirname, 'busca.js'), 'utf8');
  assert.ok(!/ id="|getElementById/.test(fonte), 'sem id fixo');
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert.ok(html.indexOf('src="busca.js"') > 0 && html.indexOf('src="busca.js"') < html.indexOf('src="js/app.js"'), 'busca.js carrega antes do app.js');
  for (const id of ['histBusca', 'histFim', 'histFilOv']) assert.ok(html.includes('id="' + id + '"'), 'a tela tem o lugar ' + id);

  console.log('busca.test.js ok');
})().catch((e) => { console.error(e); process.exit(1); });
