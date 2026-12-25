// Icones das telas (topo do celular e menu) e a posicao variavel do topo. Demo: .ai/demos/demo-menu-v4-icones.html.
// So desenho e preferencia do aparelho: nada vai ao servidor. Icones de listas e de botoes nao passam por aqui.
const Icones = (function(){
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const DESENHO = {
    lancar: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    historico: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    futuros: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    cartao: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    saldos: '<path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
    tendencias: '<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
    listas: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1"/>',
    versoes: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5"/>',
    configuracoes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/><circle cx="12" cy="12" r="7"/>',
    sair: '<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M16 8l4 4-4 4M20 12H9"/>'
  };
  // no topo do celular estes nomes vao abreviados, para todos caberem em uma linha; o menu e as abas tem o nome inteiro
  const CURTOS = { cartao: 'C. Crédito', versoes: 'H. Versões', configuracoes: 'Config.' };
  const FIXOS = ['lancar', 'historico', 'saldos'];
  const PADRAO = 'futuros';
  const CHAVE = 'financas.atalho';
  let memoria = null; // sem localStorage, a escolha vale enquanto o app estiver aberto

  const temTela = t => t !== 'sair' && Object.prototype.hasOwnProperty.call(DESENHO, t);

  function guardado(){
    try{ return localStorage.getItem(CHAVE) || memoria; }catch(e){ return memoria; }
  }
  // Abrir uma tela que nao esta fixa no topo a poe na posicao variavel; abrir uma fixa nao mexe nela.
  function lembrar(tela){
    if(!temTela(tela) || FIXOS.includes(tela)) return;
    memoria = tela;
    try{ localStorage.setItem(CHAVE, tela); }catch(e){}
  }
  // As quatro telas do topo, na ordem. Membro nao ve Configuracoes.
  function atalhos(membro){
    let v = guardado();
    if(!temTela(v) || FIXOS.includes(v) || (membro && v === 'configuracoes')) v = PADRAO;
    return [v, ...FIXOS];
  }

  return {
    FIXOS, lembrar, atalhos,
    desenho: t => svg(DESENHO[t]),
    rotulo: (t, nome) => CURTOS[t] || nome
  };
})();
if(typeof module !== 'undefined') module.exports = Icones;
