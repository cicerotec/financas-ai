// A busca na aba Futuros (web/js/app.js com web/busca.js): o que entra na lista e quando o total dos Atrasados aparece.
// Demo: .ai/demos/demo-futuros-v6-busca.html. Rode com: node web/futuros-busca.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const B = require('./busca.js');

const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8').replace(/\r\n/g, '\n');
const funcao = (nome) => {
  const i = app.indexOf('function ' + nome + '(');
  assert.ok(i >= 0, 'app.js tem a funcao ' + nome);
  const fimDaLinha = app.indexOf('\n', i);
  return app.slice(i, app.slice(i, fimDaLinha).trimEnd().endsWith('}') ? fimDaLinha : app.indexOf('\n}', i) + 2);
};
const fonte = ['futurosVisivel', 'futurosSemContas', 'futurosGrupos', 'totalAtrasados'].map(funcao).join('\n');

function no() {
  const filhos = {}, ouvintes = {};
  return {
    innerHTML: '', textContent: '', value: '', checked: false, dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    querySelector(s) { return filhos[s] || (filhos[s] = no()); },
    querySelectorAll: () => [],
    addEventListener(t, f) { (ouvintes[t] = ouvintes[t] || []).push(f); },
    disparar(t, e) { return Promise.all((ouvintes[t] || []).map((f) => f(e))); },
    setAttribute() {}, focus() {}
  };
}
global.document = { addEventListener() {} };

const emDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(12, 0, 0, 0); return d; };
const chave = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ev = (id, dias, mais) => Object.assign({ id, descricao: id, banco: 'Carteira', status: 'PAGO', dataEvento: emDias(dias).toISOString() }, mais);

function montar() {
  const cfg = {
    nome: 'Futuros', unidade: 'evento(s)', unidadeSimples: 'eventos', futuro: true, asc: true, topo: no(), fim: no(), janela: no(),
    esc: String, cortar: (t) => t, mesAtual: () => chave(new Date()).slice(0, 7), rotuloMes: (ym) => ym, mesAbrev: (ym) => ym,
    tabela: () => false, confirmar: async () => true, disponivel: () => true, status: () => ['PAGO'], meios: () => ['Carteira', 'Nubank'], marcaMeio: () => '',
    tags: () => ({ n: () => 0, casa: () => true, descricao: () => '', limpar() {}, render() {} }),
    procurar: async () => null, aoMudar() {}, aoMudarPeriodo() {}
  };
  const busca = B.criar(cfg);
  const dados = {
    resumo: { atrasados: { n: 2, valor: 650 } },
    atrasados: [{ ano: '2026', n: 2, valor: 650, meses: [{ mes: '2026-01', n: 2, itens: [ev('Escola atrasada', -12), ev('Luz', -5)] }] }],
    meses: [
      { mes: 'perto', itens: [{ tipo: 'fatura', id: 'f1', rotulo: 'dez', meio: 'Nubank', pagador: 'Carteira', vencimento: chave(emDias(4)) }, ev('Aluguel', 5), ev('Escondido', 6, { oculto: true })] },
      { mes: 'longe', itens: [ev('Escola longe', 60, { banco: 'Nubank' })] }
    ]
  };
  const ctx = {
    buscaFut: busca, futurosDados: dados, futurosAnosExtra: [], futurosAnoTotal: '', exclusaoPendente: new Set(), BuscaLancamentos: B,
    diaLocal: (l) => chave(new Date(l.dataEvento)), rotuloMes: (m) => m, fmtMoeda: (v) => 'R$ ' + v, esc: String
  };
  vm.createContext(ctx);
  vm.runInContext(fonte, ctx);
  const nomes = () => Array.from(vm.runInContext('futurosGrupos()', ctx)).flatMap((g) => g.atrasado
    ? Array.from(g.anos).flatMap((a) => Array.from(a.meses).flatMap((m) => Array.from(m.itens))) : Array.from(g.itens)).map((i) => i.descricao || i.id);
  const total = () => vm.runInContext('totalAtrasados()', ctx).replace(/<[^>]*>/g, '');
  const tocar = (attr, dataset) => ({ target: { closest: (s) => (s === '[' + attr + ']' ? { dataset } : null) } });
  const periodo = (p) => cfg.topo.disparar('click', tocar('data-bl-per', { blPer: p }));
  const buscar = async (termo) => { cfg.topo.querySelector('[data-bl="texto"]').value = termo; await cfg.topo.querySelector('[data-bl="buscar"]').disparar('click', {}); };
  // no DOM de mentira todo seletor existe no topo, que o componente consulta primeiro
  const marcar = (f, v) => cfg.topo.querySelector('[data-bl="jan"]').disparar('click', tocar('data-bl-f', { blF: f, v }));
  return { busca, ctx, cfg, nomes, total, periodo, buscar, marcar };
}

(async () => {
  // 1. abre em 30 dias, do mais proximo para o mais longe, com os atrasados em cima e sem os ocultos
  const t = montar();
  assert.deepStrictEqual(t.nomes(), ['Escola atrasada', 'Luz', 'f1', 'Aluguel']);
  assert.strictEqual(t.total(), ' · 2 · R$ 650');

  // 2. o periodo alarga a janela para a frente
  await t.periodo('90d');
  assert.deepStrictEqual(t.nomes(), ['Escola atrasada', 'Luz', 'f1', 'Aluguel', 'Escola longe']);

  // 3. "Data" invertida vira os meses e os itens; Atrasados continua em cima
  t.cfg.topo.querySelector('[data-bl="ordem"]').disparar('click', {});
  assert.deepStrictEqual(t.nomes(), ['Escola atrasada', 'Luz', 'Escola longe', 'Aluguel', 'f1']);

  // 4. a busca fica no periodo marcado, e com busca o total do servidor nao aparece
  await t.periodo('30d');
  await t.buscar('escola');
  assert.deepStrictEqual(t.nomes(), ['Escola atrasada']);
  assert.strictEqual(t.total(), '');

  // 5. a fatura se acha pelo nome e pelo meio, e sai quando se filtra a forma de pagamento (ela nao tem)
  const f = montar();
  await f.buscar('fatura');
  assert.deepStrictEqual(f.nomes(), ['f1']);
  f.busca.limparTudo();
  await f.marcar('bk', 'Nubank');
  assert.deepStrictEqual(f.nomes(), ['f1']);
  await f.marcar('st', 'PAGO');
  assert.deepStrictEqual(f.nomes(), []);

  // 6. depois do "Ver", o total e o do ano escolhido, como o servidor somou; o ano que tambem tem atrasado recente avisa
  const a = montar();
  a.ctx.futurosAnosExtra = [{ ano: '2025', n: 1, valor: 88, meses: [] }];
  a.ctx.futurosAnoTotal = '2025';
  assert.strictEqual(a.total(), ' em 2025 · 1 · R$ 88');
  a.ctx.futurosAnoTotal = '2024';
  assert.strictEqual(a.total(), ' em 2024 · 0 · R$ 0');
  a.ctx.futurosAnoTotal = '2026';
  assert.strictEqual(a.total(), ' em 2026 (antes dos recentes) · 0 · R$ 0');

  // 7. a tela tem os lugares do componente e nao tem mais os cartoes nem a chave de ocultos fora dos Filtros
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  for (const id of ['futBusca', 'futFim', 'futFilOv']) assert.ok(html.includes('id="' + id + '"'), 'a tela tem o lugar ' + id);
  assert.ok(!/futMostrarOcultos|fut-metrica/.test(html), 'sem cartoes A pagar/A receber nem chave solta de ocultos');

  console.log('futuros-busca.test.js ok');
})().catch((e) => { console.error(e); process.exit(1); });
