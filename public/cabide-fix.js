/*
 * MjStore — cabide por trás da camisa
 * O site desenha o cabide (SVG) por cima da foto. Este script coloca o cabide
 * atrás da foto, então só o gancho aparece saindo pela gola, como se a camisa
 * estivesse pendurada nele. Não mexe nas fotos sem cabide (página do produto).
 */
(function () {
  function ajustar() {
    var fotos = document.querySelectorAll('img[alt^="Camisa "]');
    for (var i = 0; i < fotos.length; i++) {
      var img = fotos[i];
      if (img.dataset.mjCabide) continue;
      var wrap = img.parentElement;
      if (!wrap || !wrap.parentElement) continue;
      var box = wrap.parentElement;
      var cabides = [];
      for (var j = 0; j < box.children.length; j++) {
        var el = box.children[j];
        if (el !== wrap && el.tagName && el.tagName.toLowerCase() === 'svg') cabides.push(el);
      }
      if (!cabides.length) continue;
      img.dataset.mjCabide = '1';
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
      wrap.style.zIndex = '2';
      cabides.forEach(function (c) {
        if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
        c.style.zIndex = '1';
      });
    }
  }
  var agendado = false;
  function agendar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(function () { agendado = false; ajustar(); });
  }
  function iniciar() {
    ajustar();
    new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
