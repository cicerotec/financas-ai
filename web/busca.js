// Busca de lancamentos (demo .ai/demos/arquivo/demo-historico-periodo.html): o periodo (30d, 90d, 180d ou um mes), a ordem, a busca por
// texto, a janela de Filtros, as fichas, a faixa do resultado e o fim da lista. E um componente: recebe onde desenhar e o que a tela sabe
// fazer, guarda as proprias escolhas e nao usa id fixo, para servir a mais de uma tela na mesma pagina. Ele nao le o banco, nao soma e
// nao desenha a lista: quem busca e quem lista e a tela. Usam: Historico (periodo para tras) e Futuros (periodo para a frente). A normalizacao do texto e pura e testada em busca.test.js.
(function (raiz) {
  const DIAS = { '30d': 30, '90d': 90, '180d': 180 };

  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  // Texto da busca: sem acento, sem maiusculas, sem "#" no comeco (quem digita #mercado procura a tag) e sem espacos sobrando.
  function termoBusca(s) { return norm(s).replace(/^[#\s]+/, '').replace(/\s+/g, ' ').trim(); }
  // Onde a busca olha: descricao, nota e tags, tambem sem acento. O dado guardado nao muda.
  function textoBuscavel(l) { return norm((l.descricao || '') + ' ' + (l.nota || '') + ' ' + (Array.isArray(l.tags) ? l.tags.join(' ') : '')); }

  const CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  const LUPA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';

  const HTML_TOPO =
    '<div class="hist-tools">' +
      '<div class="hper" data-bl="per">' +
        '<div class="perbar">' +
          '<div class="seg2" role="group" aria-label="Período">' +
            '<button type="button" data-bl-per="30d">30d</button><button type="button" data-bl-per="90d">90d</button><button type="button" data-bl-per="180d">180d</button>' +
            '<label class="cal" data-bl="cal" title="Escolher um mês">' + CAL + '<span data-bl="calRotulo"></span><input type="month" data-bl="calMes" aria-label="Escolher um mês" data-bl-pick></label>' +
          '</div>' +
          '<button type="button" class="hm-ord" data-bl="ordem" title="Mais recentes primeiro. Toque para inverter." aria-label="Ordem: mais recentes primeiro. Toque para inverter.">Data ↓</button>' +
        '</div>' +
        '<div class="mesrow hidden" data-bl="navMes">' +
          '<button type="button" class="hm-b" data-bl-mes="-1" aria-label="Mês anterior" title="Mês anterior">‹</button>' +
          '<label class="hm-m"><span data-bl="mesRotulo"></span><input type="month" data-bl="mes" aria-label="Mês exibido" data-bl-pick></label>' +
          '<button type="button" class="hm-b" data-bl-mes="1" aria-label="Próximo mês" title="Próximo mês">›</button>' +
        '</div>' +
      '</div>' +
      '<div class="hm-busca">' +
        '<div class="hm-campo">' +
          '<input type="search" data-bl="texto" enterkeyhint="search" placeholder="Buscar neste período" aria-label="Buscar por descrição, nota ou tag no período marcado">' +
          '<button type="button" data-bl="buscar" aria-label="Buscar">' + LUPA + '</button>' +
        '</div>' +
        '<button type="button" class="hm-fil" data-bl="filtros" aria-haspopup="dialog">Filtros</button>' +
      '</div>' +
    '</div>' +
    '<div class="hist-chips" data-bl="chips"></div>' +
    '<div data-bl="escopo"></div>' +
    '<p class="muted" data-bl="status" style="margin:0 4px 6px;"></p>';

  const htmlJanela = (nome, textoOcultos) =>
    '<div class="hist-jan" role="dialog" aria-modal="true" aria-label="Filtros do ' + nome + '" data-bl="jan">' +
      '<h3>Filtros</h3>' +
      '<p class="mm">Dentro de Forma de pagamento e Meio de pagamento vale qualquer uma das escolhidas. Nas tags você escolhe entre todas ou qualquer uma.</p>' +
      '<div class="hf-sec">Forma de pagamento</div><div class="tags" data-bl="st"></div>' +
      '<div class="hf-sec">Meio de pagamento</div><div class="tags" data-bl="bk"></div>' +
      '<div class="hf-sec">Tags</div><div class="bl-tags" data-bl="tags"></div>' +
      '<label class="fut-sw"><input type="checkbox" data-bl="ocultos"><span>Mostrar ocultos<small class="muted"> (' + textoOcultos + ')</small></span></label>' +
      '<label class="fut-sw hidden"><input type="checkbox" data-bl="futuros"><span>Incluir eventos futuros<small class="muted"> (só na busca por texto)</small></span></label>' +
      '<div class="hf-rod"><button type="button" class="hf-limpar" data-bl="limpar">Limpar</button><button type="button" class="hf-ok" data-bl="ok">Pronto</button></div>' +
    '</div>';

  // cfg: { futuro: o periodo olha para a frente; asc: abre do mais antigo; textoOcultos; textoTudo: 'todo o histórico';
  //   avisoTudo: pergunta antes de "Buscar em tudo" (sem ele, busca direto); nome: 'Histórico'; unidade: 'lançamento(s)'; unidadeSimples: 'lançamentos'; topo, fim, janela: elementos da tela;
  //   tags(el, aoMudar): o seletor de tags ({n, casa, descricao, limpar, render}); status(): lista; meios(): lista; marcaMeio(meio): html;
  //   rotuloMes(ym), mesAbrev(ym), mesAtual(), esc, cortar; tabela(): janela larga; confirmar(msg, rotulo): Promise<bool>;
  //   disponivel(): ha banco; procurar({termo, ini, fim, progresso}): Promise<{encontrados, varridos}> (a tela guarda o que achou);
  //   aoMudar(): redesenhar; aoMudarPeriodo(): carregar o periodo novo }
  function criar(cfg) {
    const esc = cfg.esc;
    const S = { periodo: '30d', mes: cfg.mesAtual(), asc: !!cfg.asc, buscando: false, termo: '', tudo: false, escopo: '', st: new Set(), bk: new Set(), tags: null };

    cfg.topo.innerHTML = HTML_TOPO;
    cfg.janela.innerHTML = htmlJanela(cfg.nome, cfg.textoOcultos || 'entram na lista e no total');
    const q = (k) => (cfg.topo.querySelector('[data-bl="' + k + '"]') || cfg.janela.querySelector('[data-bl="' + k + '"]'));

    const inicioPeriodo = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - DIAS[S.periodo]); return d; };
    // Limites (ISO) do que a tela mostra agora; fim vazio = sem limite superior.
    function limites() {
      if (S.periodo === 'mes') {
        const [a, m] = S.mes.split('-').map(Number);
        return { ini: new Date(a, m - 1, 1).toISOString(), fim: new Date(a, m, 1).toISOString() };
      }
      return { ini: inicioPeriodo().toISOString(), fim: '' };
    }
    const passados = () => (cfg.futuro ? 'dos próximos ' : 'dos últimos ') + DIAS[S.periodo] + ' dias';
    // Periodo para a frente (Futuros): o dia (AAAA-MM-DD) cabe no que esta marcado? O que a tela diz estar atrasado aparece em qualquer
    // janela de dias; num mes escolhido, so o daquele mes. "Buscar em tudo" ignora o periodo.
    function noPeriodo(dia, atrasado) {
      if (S.buscando && S.tudo) return true;
      if (S.periodo === 'mes') return dia.slice(0, 7) === S.mes;
      if (atrasado) return true;
      const d = new Date(); d.setDate(d.getDate() + DIAS[S.periodo]);
      return dia <= d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function nFiltros() { return S.st.size + S.bk.size + (S.tags ? S.tags.n() : 0) + (q('ocultos').checked ? 1 : 0); }
    // Forma de pagamento, meio, tags e ocultos. O periodo e a busca quem aplica e a tela, com os limites() e o que procurar() achou.
    function casa(l) {
      return (q('ocultos').checked || !l.oculto) && (!S.st.size || S.st.has(l.status)) && (!S.bk.size || (l.meios || [l.banco]).some((m) => S.bk.has(m))) && (!S.tags || S.tags.casa(l));
    }

    function limparFiltros() {
      S.st = new Set(); S.bk = new Set();
      if (S.tags) S.tags.limpar();
      q('ocultos').checked = false;
      q('futuros').checked = false;
    }
    function limparBusca() {
      S.buscando = false;
      S.tudo = false;
      q('texto').value = '';
      q('status').textContent = '';
      cfg.aoMudar();
    }
    function limparTudo() {
      limparFiltros();
      if (S.buscando) { limparBusca(); return; }
      cfg.aoMudar();
    }

    // Busca por texto no que esta marcado (periodo ou mes) ou, pedindo "Buscar em tudo", em tudo.
    async function buscar(tudo, termoFixo) {
      const entrada = (termoFixo !== undefined ? termoFixo : q('texto').value).trim();
      const termo = termoBusca(entrada);
      const status = q('status');
      if (!termo) { status.textContent = 'Digite algo pra buscar.'; return; }
      if (!cfg.disponivel()) { status.textContent = 'Banco de dados indisponível nesta visualização.'; return; }
      q('buscar').disabled = true;
      const lim = tudo ? { ini: '', fim: '' } : limites();
      try {
        const r = await cfg.procurar({
          termo, ini: lim.ini, fim: lim.fim,
          progresso: (varridos, achados) => { status.textContent = `Varrendo... ${varridos} ${cfg.unidade} verificados, ${achados} encontrado(s) até agora.`; }
        });
        S.buscando = true;
        S.tudo = !!tudo;
        S.escopo = tudo ? 'de ' + cfg.textoTudo : (S.periodo === 'mes' ? 'de ' + cfg.rotuloMes(S.mes).toLowerCase() : passados());
        S.termo = entrada;
        cfg.aoMudar();
        // sem varredura (a tela ja tinha tudo na memoria) nao ha o que contar
        status.textContent = r ? `Busca concluída: ${r.encontrados} resultado(s) em ${r.varridos} ${cfg.unidade} verificados.` : '';
      } catch (e) {
        status.textContent = 'Erro na busca: ' + e.message;
      }
      q('buscar').disabled = false;
    }

    // Trocar o periodo ou o mes recarrega a lista e, havendo busca, refaz a busca no novo escopo (o que esta marcado e o que se busca).
    async function mudouPeriodo() {
      await cfg.aoMudarPeriodo();
      if (S.buscando) buscar(false, S.termo);
    }
    function irParaMes(ym) {
      if (!/^\d{4}-\d{2}$/.test(ym)) return;
      S.mes = ym; S.periodo = 'mes'; S.tudo = false;
      return mudouPeriodo();
    }
    function irParaPeriodo(p) {
      if (!DIAS[p]) return;
      S.periodo = p; S.tudo = false;
      return mudouPeriodo();
    }
    function deslocarMes(delta) {
      const [a, m] = S.mes.split('-').map(Number);
      const d = new Date(a, m - 1 + delta, 1);
      irParaMes(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
    }
    function pintarOrdem() {
      const b = q('ordem');
      b.textContent = S.asc ? 'Data ↑' : 'Data ↓';
      const t = S.asc ? 'Mais antigos primeiro' : 'Mais recentes primeiro';
      b.title = t + '. Toque para inverter.';
      b.setAttribute('aria-label', 'Ordem: ' + t.toLowerCase() + '. Toque para inverter.');
    }
    function inverterOrdem() {
      S.asc = !S.asc;
      pintarOrdem();
      cfg.aoMudar();
    }

    function desenharChips() {
      const chip = (k, v, t) => `<button type="button" class="hist-chip" data-bl-x="${k}" data-v="${esc(v || '')}" aria-label="Tirar: ${esc(t)}">${esc(t)}<i aria-hidden="true">×</i></button>`;
      const h = [];
      if (S.buscando) h.push(chip('q', '', 'Busca: ' + cfg.cortar(S.termo, 30)));
      S.st.forEach((s) => h.push(chip('st', s, s)));
      S.bk.forEach((b) => h.push(chip('bk', b, b)));
      if (S.tags && S.tags.n()) h.push(chip('tg', '', 'Tags: ' + S.tags.descricao()));
      if (q('ocultos').checked) h.push(chip('oc', '', 'Com ocultos'));
      if (S.buscando && q('futuros').checked) h.push(chip('fu', '', 'Com futuros'));
      q('chips').innerHTML = h.join('');
    }
    // presentes: status que aparecem no que a tela carregou; os antigos fora da lista continuam escolhiveis
    function desenharOpcoes(presentes) {
      const b = (k, v, on) => `<button type="button" class="tag ${on ? 'on' : ''}" aria-pressed="${on}" data-bl-f="${k}" data-v="${esc(v)}">${esc(v)}</button>`;
      const status = cfg.status();
      const opcoes = [...status, ...[...presentes].filter((x) => !status.includes(x)).sort()];
      q('st').innerHTML = opcoes.map((x) => b('st', x, S.st.has(x))).join('');
      q('bk').innerHTML = cfg.meios().map((x) => b('bk', x, S.bk.has(x)).replace(`>${esc(x)}</button>`, `>${esc(x)}${cfg.marcaMeio(x)}</button>`)).join(''); // o meio desativado continua escolhivel, com a marca (item 58)
    }
    // o periodo marcado, o mes e o texto do campo
    function desenharPeriodo() {
      q('mes').value = S.mes;
      q('mesRotulo').textContent = cfg.rotuloMes(S.mes);
      q('calMes').value = S.mes;
      const tudoAgora = S.buscando && S.tudo;
      cfg.topo.querySelectorAll('[data-bl-per]').forEach((b) => { const on = !tudoAgora && S.periodo === b.dataset.blPer; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      const emMes = !tudoAgora && S.periodo === 'mes';
      q('cal').classList.toggle('on', emMes);
      q('calRotulo').textContent = emMes ? cfg.mesAbrev(S.mes) : '';
      q('navMes').classList.toggle('hidden', !emMes);
      // No celular o campo é estreito: o período já aparece no grupo de cima e na faixa do resultado.
      q('texto').placeholder = cfg.tabela()
        ? `Buscar neste ${S.periodo === 'mes' ? 'mês' : 'período'} (descrição, nota ou tag)` : 'Descrição, nota ou tag';
    }
    // contador de Filtros, botao "Ver N", fichas, faixa do resultado, opcoes da janela e o botao de ordem
    function desenharResumo(n, presentes) {
      const nf = nFiltros();
      const bf = q('filtros');
      bf.innerHTML = 'Filtros' + (nf ? `<span class="n">${nf}</span>` : '');
      bf.classList.toggle('on', nf > 0);
      q('ok').textContent = `Ver ${n} ${cfg.unidade}`;
      desenharChips();
      q('escopo').innerHTML = !S.buscando ? '' : (S.tudo
        ? `<div class="escopo"><span class="t">Resultado de <b>${esc(cfg.textoTudo)}</b></span><button type="button" data-bl-voltar>Voltar a ${S.periodo === 'mes' ? esc(cfg.mesAbrev(S.mes)) : S.periodo}</button></div>`
        : `<div class="escopo"><span class="t">Resultado <b>${esc(S.escopo)}</b></span><button type="button" data-bl-tudo>Buscar em tudo</button></div>`);
      desenharOpcoes(presentes);
      q('ordem').textContent = S.asc ? 'Data ↑' : 'Data ↓';
    }
    function desenharFim() {
      if (S.buscando) { cfg.fim.innerHTML = '<button type="button" class="hm-topo" data-bl-topo>↑ Topo</button>'; return; }
      const prox = S.periodo === '30d' ? '90d' : S.periodo === '90d' ? '180d' : '';
      cfg.fim.innerHTML = (S.periodo === 'mes'
        ? `<div class="hm-fimbar"><button type="button" class="hm-b" data-bl-mes="-1" aria-label="Mês anterior">‹</button><label class="hm-m"><span>${esc(cfg.rotuloMes(S.mes))}</span><input type="month" value="${esc(S.mes)}" aria-label="Mês exibido" data-bl-mes-fim></label><button type="button" class="hm-b" data-bl-mes="1" aria-label="Próximo mês">›</button></div>`
        : (prox ? `<button type="button" class="hm-amp" data-bl-per="${prox}">Ver ${prox}</button>` : ''))
        + '<button type="button" class="hm-topo" data-bl-topo>↑ Topo</button>';
    }

    // antes de os lancamentos chegarem: a janela nao promete uma quantidade e nao ha fim de lista
    function carregando() { q('ok').textContent = 'Ver ' + cfg.unidadeSimples; cfg.fim.innerHTML = ''; }

    const abrir = () => { cfg.janela.classList.remove('hidden'); q('ok').focus(); };
    const fechar = () => { cfg.janela.classList.add('hidden'); };
    const abrirSeletor = (el) => { try { el.showPicker(); } catch (_) {} };

    function clique(e) {
      const t = e.target;
      let el;
      if ((el = t.closest('[data-bl-per]'))) { irParaPeriodo(el.dataset.blPer); return; }
      if ((el = t.closest('[data-bl-mes]'))) { deslocarMes(+el.dataset.blMes); return; }
      if ((el = t.closest('[data-bl-mes-fim]'))) { abrirSeletor(el); return; }
      if ((el = t.closest('[data-bl-pick]'))) { abrirSeletor(el); return; } // abre o seletor de mes mesmo quando o campo esta escondido sob o botao
      if (t.closest('[data-bl-topo]')) window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const mudouMes = (e) => { if (e.target.matches('[data-bl-pick],[data-bl-mes-fim]') && e.target.value) irParaMes(e.target.value); };
    cfg.topo.addEventListener('click', clique);
    cfg.topo.addEventListener('change', mudouMes);
    cfg.fim.addEventListener('click', clique);
    cfg.fim.addEventListener('change', mudouMes);
    q('ordem').addEventListener('click', inverterOrdem);
    q('buscar').addEventListener('click', () => buscar(false));
    q('texto').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); buscar(false); } });
    q('escopo').addEventListener('click', async (e) => {
      if (e.target.closest('[data-bl-tudo]')) {
        const ok = !cfg.avisoTudo || await cfg.confirmar(cfg.avisoTudo, 'Buscar em tudo');
        if (ok) buscar(true, S.termo);
        return;
      }
      if (e.target.closest('[data-bl-voltar]')) buscar(false, S.termo);
    });
    q('chips').addEventListener('click', (e) => {
      const c = e.target.closest('[data-bl-x]');
      if (!c) return;
      const k = c.dataset.blX;
      if (k === 'q') { limparBusca(); return; }
      if (k === 'st') S.st.delete(c.dataset.v);
      if (k === 'bk') S.bk.delete(c.dataset.v);
      if (k === 'tg' && S.tags) S.tags.limpar();
      if (k === 'oc') q('ocultos').checked = false;
      if (k === 'fu') q('futuros').checked = false;
      cfg.aoMudar();
    });
    q('filtros').addEventListener('click', abrir);
    q('ok').addEventListener('click', fechar);
    q('limpar').addEventListener('click', () => { limparFiltros(); cfg.aoMudar(); });
    cfg.janela.addEventListener('click', (e) => { if (e.target === cfg.janela) fechar(); });
    q('jan').addEventListener('click', (e) => {
      const f = e.target.closest('[data-bl-f]');
      if (!f) return;
      const set = f.dataset.blF === 'st' ? S.st : S.bk;
      set.has(f.dataset.v) ? set.delete(f.dataset.v) : set.add(f.dataset.v);
      cfg.aoMudar();
    });
    q('ocultos').addEventListener('change', () => cfg.aoMudar());
    q('futuros').addEventListener('change', () => cfg.aoMudar());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });

    pintarOrdem();

    return {
      noPeriodo,
      // o que se procura agora, ja normalizado (vazio sem busca)
      termo: () => (S.buscando ? termoBusca(S.termo) : ''),
      // ha busca, forma de pagamento, meio ou tag marcados (mostrar ocultos nao conta: nao muda as somas do servidor)
      filtrando: () => S.buscando || S.st.size > 0 || S.bk.size > 0 || !!(S.tags && S.tags.n()),
      periodo: () => S.periodo,
      mes: () => S.mes,
      asc: () => S.asc,
      buscando: () => S.buscando,
      dias: () => DIAS[S.periodo],
      inicioPeriodo,
      limites,
      nFiltros,
      casa,
      desenharPeriodo,
      desenharResumo,
      desenharFim,
      carregando,
      desenharOpcoes,
      inverterOrdem,
      limparTudo,
      abrir,
      fechar,
      // o meio que saiu da lista deixa de estar marcado
      tirarMeiosFora() { S.bk = new Set([...S.bk].filter((b) => cfg.meios().includes(b))); },
      // uma tag mudou: redesenha o seletor, se ja existe
      atualizarTags() { if (S.tags) S.tags.render(); },
      // as tags chegaram ou mudaram: cria o seletor na primeira vez
      desenharTags() {
        if (!S.tags) S.tags = cfg.tags(q('tags'), () => cfg.aoMudar());
        else S.tags.render();
      }
    };
  }

  const api = { criar, termoBusca, textoBuscavel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.BuscaLancamentos = api;
})(typeof window !== 'undefined' ? window : this);
