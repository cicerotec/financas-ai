// Teste do Historico antes de os lancamentos chegarem (renderHistorico, web/js/app.js): a tela nao pode dizer "Nenhum lancamento
// encontrado" enquanto carrega nem quando a leitura falha. Nasceu de um redesenho no meio da leitura (as recorrencias chegam antes).
// Rode com: node web/historico-carregando.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const app = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8');
const inicio = app.indexOf('function renderHistorico(');
const fonte = app.slice(inicio, app.indexOf('\n}', inicio) + 2);

function desenhar({ carregado, falhou = false }) {
  const els = {};
  const el = (id) => els[id] || (els[id] = { innerHTML: '', textContent: '', value: '', checked: false, classList: { toggle() {} }, style: { setProperty() {} } });
  const nada = () => {};
  const ctx = {
    document: { getElementById: el, querySelectorAll: () => [], querySelector: () => null, documentElement: el('html') },
    MQ_TABELA: { matches: false }, DIAS_PERIODO: { '30d': 30 }, periodoHist: '30d', mesSel: '2026-12', tudoHist: false,
    modoBuscaTexto: false, modoMesEspecifico: false, lancamentosBusca: [], lancamentosMes: [], lancamentosCache: [],
    filStatusSelecionados: new Set(), filBancoSelecionados: new Set(), seletorHist: null, escopoBuscaTxt: '', listaHistAtual: [],
    lancsOuv: { carregado: () => carregado }, histFalhou: falhou,
    renderFuturos: nada, renderChipsHist: nada, renderFiltrosHistCampos: nada, renderBarraLote: nada,
    nFiltrosHist: () => 0, inicioPeriodoHist: () => new Date(), chaveDia: () => '', diaLocal: () => '', rotuloMes: () => '', mesAbrev: () => '', esc: String
  };
  vm.createContext(ctx);
  vm.runInContext(fonte + '\nrenderHistorico();', ctx);
  return { lista: el('listaLancamentos').innerHTML, contador: el('contadorHistorico').textContent };
}

let falhas = 0;
const teste = (nome, fn) => {
  try { fn(); console.log('ok   ' + nome); } catch (e) { falhas++; console.error('FALHOU: ' + nome + '\n  ' + e.message); }
};

teste('enquanto carrega mostra "Carregando...", sem dizer que nao ha lancamentos', () => {
  const t = desenhar({ carregado: false });
  assert.ok(t.lista.includes('Carregando...'), t.lista);
  assert.strictEqual(t.contador, '');
});
teste('leitura que falhou mostra o erro, e nao a lista vazia', () => {
  const t = desenhar({ carregado: false, falhou: true });
  assert.ok(t.lista.includes('Sem acesso ao histórico'), t.lista);
});
teste('depois de carregar, sem lancamentos, diz que nao encontrou', () => {
  const t = desenhar({ carregado: true });
  assert.ok(t.lista.includes('Nenhum lançamento encontrado.'), t.lista);
});

if (falhas) process.exit(1);
