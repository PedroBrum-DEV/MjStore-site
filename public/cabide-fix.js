/*
 * MjStore — cabide por trás da camisa (v3)
 * Na janela ampliada (ao clicar na camisa) o cabide é escondido.
 * Coloca a foto da camisa por cima do desenho do cabide, para que só o gancho
 * apareça saindo pela gola, como se a camisa estivesse pendurada.
 */
(function () {
  function filhoDe(ancestral, el) {
    while (el && el.parentElement !== ancestral) el = el.parentElement;
    return el;
  }
  function elevar(el, z) {
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.zIndex = String(z);
  }
  function janelas() {
    var res = [];
    var bts = document.querySelectorAll('button, a, [role="button"]');
    for (var k = 0; k < bts.length; k++) {
      if (!/^\s*Fechar/.test(bts[k].textContent || '')) continue;
      var el = bts[k];
      while (el && el !== document.body) {
        if (getComputedStyle(el).position === 'fixed') { res.push(el); break; }
        el = el.parentElement;
      }
    }
    return res;
  }
  function ajustar() {
    var abertas = janelas();
    var fotos = document.querySelectorAll('img[alt^="Camisa "]');
    for (var i = 0; i < fotos.length; i++) {
      var img = fotos[i];
      if (!img.complete || !img.naturalWidth) continue;
      var r = img.getBoundingClientRect();
      if (r.width < 40) continue;
      var naJanela = abertas.some(function (o) { return o.contains(img); });
      var anc = img.parentElement, nivel = 0;
      while (anc && nivel < 4) {
        var svgs = anc.querySelectorAll('svg');
        for (var j = 0; j < svgs.length; j++) {
          var s = svgs[j];
          if (s.dataset.mjCabide) continue;
          if (s.closest('button[aria-label], a[aria-label]') && !s.closest('button[aria-label^="Ver camisa"]')) continue;
          var sr = s.getBoundingClientRect();
          if (sr.width < r.width * 0.2 || sr.width > r.width * 1.3) continue;      // tamanho de cabide
          if (sr.top > r.top + r.height * 0.25) continue;                          // fica no alto da foto
          if (sr.right < r.left || sr.left > r.right) continue;                    // sobre a foto
          if (naJanela) { s.style.display = 'none'; s.dataset.mjCabide = 'oculto'; continue; }
          var a = filhoDe(anc, img), b = filhoDe(anc, s);
          if (!a || !b || a === b) {
            // mesmo ramo: sobe a própria imagem acima do svg
            elevar(img, 3); elevar(s, 1);
          } else {
            elevar(a, 3); elevar(b, 1);
          }
          s.dataset.mjCabide = '1';
        }
        anc = anc.parentElement; nivel++;
      }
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
    new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'class'] });
    document.addEventListener('load', agendar, true);
    window.addEventListener('resize', agendar);
    setInterval(ajustar, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
