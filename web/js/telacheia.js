// Componente da tela cheia (#tc) dos fluxos Repetir, Avisar, Tornar previstos, aviso da fatura e Paga a fatura (padrao 12 de .ai/padrao-de-telas.md).
// So desenha e monta: quem decide o que cada tela mostra e o que cada botao faz e o app (web/js/app.js, estado `pv`).
// Os blocos sao os mesmos em todas as telas: cabecalho com seta, linha que abre outra tela, interruptor, opcao de escolha e roda de numeros.
// Teste: web/telacheia.test.js
(function (raiz) {
  'use strict';
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const ck = (on) => `<span class="tc-ck${on ? ' on' : ''}" aria-hidden="true">${on ? '✓' : ''}</span>`;
  const cabeca = (titulo, acao) => `<div class="tc-hd"><button type="button" data-a="${acao}" aria-label="Voltar">←</button><h2>${esc(titulo)}</h2></div>`;
  const linha = (para, titulo, valor) =>
    `<button type="button" class="tc-li" data-a="ir" data-to="${para}"><span class="t"><b>${titulo}</b><span class="s">${valor}</span></span><span class="go" aria-hidden="true">›</span></button>`;
  const interruptor = (a, titulo, sub, ligado) =>
    `<div class="tc-li"><span class="t"><b>${titulo}</b>${sub ? `<span class="s">${sub}</span>` : ''}</span><button type="button" class="tc-sw" role="switch" aria-checked="${ligado}" data-a="${a}" aria-label="${esc(titulo)}"><i></i></button></div>`;
  const opcao = (papel, a, rotulo, marcado, dado) =>
    `<button type="button" class="tc-li" role="${papel}" aria-checked="${marcado}" data-a="${a}" ${dado}><span class="t">${rotulo}</span>${ck(marcado)}</button>`;

  // Roda de numeros (ou de unidades) da janela de baixo: rola e chama aoMudar(indice) quando para.
  function roda(itens, sel, aoMudar) {
    const caixa = document.createElement('div');
    caixa.className = 'tc-wh';
    caixa.innerHTML = '<div class="bar"></div><div class="sc"></div>';
    const sc = caixa.querySelector('.sc');
    itens.forEach((t, i) => {
      const d = document.createElement('div');
      d.className = 'it' + (i === sel ? ' on' : ''); d.textContent = t;
      d.onclick = () => sc.scrollTo({ top: i * 44, behavior: 'smooth' });
      sc.appendChild(d);
    });
    let espera;
    sc.addEventListener('scroll', () => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        const i = Math.max(0, Math.min(itens.length - 1, Math.round(sc.scrollTop / 44)));
        sc.querySelectorAll('.it').forEach((e, k) => e.classList.toggle('on', k === i));
        aoMudar(i);
      }, 90);
    });
    setTimeout(() => { sc.scrollTop = sel * 44; }, 0);
    return caixa;
  }

  // Abre a tela cheia por cima do app. `ouvintes`: { clique, muda?, desenhar(topo) }. O foco vai para a seta de voltar.
  function abrir(rotulo, ouvintes) {
    const el = document.createElement('div');
    el.className = 'tc'; el.id = 'tc';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', rotulo);
    el.addEventListener('click', ouvintes.clique);
    if (ouvintes.muda) el.addEventListener('change', ouvintes.muda);
    document.body.appendChild(el);
    document.documentElement.style.overflow = 'hidden';
    ouvintes.desenhar(true);
    const voltar = el.querySelector('.tc-hd button');
    if (voltar) voltar.focus();
    return el;
  }
  function fechar() {
    const el = document.getElementById('tc');
    if (el) el.remove();
    document.documentElement.style.overflow = '';
  }

  const TelaCheia = { ck, cabeca, linha, interruptor, opcao, roda, abrir, fechar };
  raiz.TelaCheia = TelaCheia;
  if (typeof module !== 'undefined' && module.exports) module.exports = TelaCheia;
})(typeof window !== 'undefined' ? window : globalThis);
