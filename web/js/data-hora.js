// Campo de data e hora escrito pelo app: dd/mm/aaaa hh:mm em qualquer navegador (demo .ai/demos/demo-lancar-v14-data.html).
// O <input type="datetime-local"> nativo continua sendo a fonte do valor (AAAA-MM-DDTHH:MM) e abre o seletor; o formato
// que ele DESENHA segue o idioma do navegador, por isso fica invisivel e um campo de texto mostra a data.
// Enquanto o texto digitado nao e uma data, o valor do nativo fica VAZIO: nunca se grava a data anterior no lugar.
(function(raiz){
  const p2 = n => String(n).padStart(2,'0');
  const formatar = v => v ? v.slice(8,10)+'/'+v.slice(5,7)+'/'+v.slice(0,4)+' '+v.slice(11,16) : '';
  function mascarar(s){
    const d = String(s).replace(/\D/g,'').slice(0,12);
    let r = d.slice(0,2);
    if(d.length>2) r += '/'+d.slice(2,4);
    if(d.length>4) r += '/'+d.slice(4,8);
    if(d.length>8) r += ' '+d.slice(8,10);
    if(d.length>10) r += ':'+d.slice(10);
    return r;
  }
  // texto completo -> valor do datetime-local; incompleto ou data que nao existe -> ''
  function ler(s){
    const m = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d)$/.exec(String(s).trim());
    if(!m) return '';
    const d = +m[1], mes = +m[2], a = +m[3], h = +m[4], min = +m[5];
    const dt = new Date(a, mes-1, d);
    if(a<1900 || dt.getMonth() !== mes-1 || dt.getDate() !== d || h>23 || min>59) return '';
    return m[3]+'-'+p2(mes)+'-'+p2(d)+'T'+p2(h)+':'+p2(min);
  }

  const ICONE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  const ERRO = 'Data inválida. Use dd/mm/aaaa hh:mm.';

  function ligar(nat){
    if(nat.dataHora) return;
    const doc = nat.ownerDocument;
    const caixa = doc.createElement('span'), txt = doc.createElement('input'), ic = doc.createElement('span'), erro = doc.createElement('p');
    const linha = nat.closest('label.lh');
    caixa.className = linha ? 'dt-campo' : 'dt-campo solto';
    txt.type = 'text'; txt.className = 'dt-txt'; txt.id = nat.id+'_t'; txt.inputMode = 'numeric'; txt.autocomplete = 'off';
    txt.placeholder = 'dd/mm/aaaa hh:mm';
    txt.setAttribute('aria-label', 'Data e hora (dia, mês, ano)');
    ic.className = 'dt-cal'; ic.setAttribute('aria-hidden','true'); ic.innerHTML = ICONE;
    erro.className = 'dt-erro'; erro.setAttribute('role','alert');
    nat.parentNode.insertBefore(caixa, nat);
    nat.classList.add('dt-nat'); nat.setAttribute('aria-label','Abrir o calendário');
    caixa.appendChild(txt); caixa.appendChild(nat); caixa.appendChild(ic);
    const depoisDe = linha || caixa;
    if(linha) linha.htmlFor = txt.id;
    depoisDe.parentNode.insertBefore(erro, depoisDe.nextSibling);

    // toque: o nativo cobre o campo e abre o seletor do aparelho; nao se digita
    const toque = raiz.matchMedia ? raiz.matchMedia('(pointer:coarse)') : null;
    const acertarToque = ()=>{ txt.readOnly = !!(toque && toque.matches); txt.tabIndex = txt.readOnly ? -1 : 0; };
    acertarToque();
    if(toque && toque.addEventListener) toque.addEventListener('change', acertarToque);

    const proto = raiz.HTMLInputElement.prototype;
    const valor = Object.getOwnPropertyDescriptor(proto,'value'), desativado = Object.getOwnPropertyDescriptor(proto,'disabled');
    let invalida = false, digitando = false;
    const mostrar = ()=>{ if(digitando) return; invalida = false; erro.textContent = ''; txt.value = formatar(valor.get.call(nat)); };
    // o app escreve em .value e .disabled do campo nativo: o texto acompanha
    Object.defineProperty(nat,'value',{ configurable:true, get(){ return valor.get.call(nat); }, set(v){ valor.set.call(nat,v); mostrar(); } });
    Object.defineProperty(nat,'disabled',{ configurable:true, get(){ return desativado.get.call(nat); }, set(v){ desativado.set.call(nat,v); txt.disabled = !!v; } });
    txt.disabled = nat.disabled;
    nat.addEventListener('input', mostrar);
    nat.addEventListener('change', mostrar);

    const avisar = tipo => nat.dispatchEvent(new raiz.Event(tipo));
    txt.addEventListener('input', ()=>{
      if(txt.selectionStart === txt.value.length) txt.value = mascarar(txt.value);
      const digitado = txt.value, v = ler(digitado);
      valor.set.call(nat, v);
      invalida = !v && digitado.trim() !== '';
      if(v) erro.textContent = '';
      digitando = true; // os ouvintes do app rodam agora: o texto em digitacao (e o cursor) nao sao reescritos
      try{ avisar('input'); if(v) avisar('change'); } finally { digitando = false; }
    });
    txt.addEventListener('blur', ()=>{ if(invalida) erro.textContent = ERRO; });
    nat.dataHora = { invalida: ()=>invalida };
    mostrar();
  }

  const api = { ligar, formatar, mascarar, ler, ERRO, invalida: nat => !!(nat.dataHora && nat.dataHora.invalida()) };
  if(typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.DataHora = api;
})(typeof window !== 'undefined' ? window : globalThis);
