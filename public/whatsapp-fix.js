/*
 * Correção do botão flutuante do WhatsApp — MjStore
 *
 * Como usar (projeto Vite/React):
 *   1. Salve este arquivo em  public/whatsapp-fix.js
 *   2. No index.html, antes de </body>, adicione:
 *        <script src="/whatsapp-fix.js" defer></script>
 *   3. Faça o deploy de novo no Vercel.
 *
 * O que ele faz:
 *   - troca o ícone pelo logo oficial do WhatsApp (SVG), centralizado e no tamanho certo;
 *   - fixa o botão no canto inferior direito, acima de tudo, com sombra;
 *   - sobe o botão quando o aviso de cookies está aberto, para não ficar por cima dele;
 *   - deixa espaço no fim da página para o botão não cobrir o rodapé;
 *   - se o React recriar o botão, aplica a correção de novo automaticamente.
 */
(function () {
  var NUMERO = "5511925805496";
  var MENSAGEM = "Olá! Vim pelo site da MjStore.";
  var SELETOR = 'a[href*="wa.me"][aria-label*="WhatsApp" i], a.mj-whatsapp';

  var LOGO =
    '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
    '<path fill="currentColor" d="M16.04 3C8.86 3 3.03 8.82 3.03 15.99c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.75a13 13 0 0 0 6.36 1.62h.01c7.17 0 13-5.82 13-12.99A12.9 12.9 0 0 0 16.04 3Zm0 23.68h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.24-3.96 1.04 1.06-3.86-.26-.4a10.75 10.75 0 0 1-1.65-5.73c0-5.96 4.85-10.8 10.82-10.8a10.8 10.8 0 0 1 10.8 10.81c0 5.96-4.85 10.8-10.8 10.8Zm5.93-8.09c-.33-.16-1.93-.95-2.23-1.06-.3-.11-.52-.16-.73.17-.22.32-.84 1.05-1.03 1.27-.19.21-.38.24-.7.08-.33-.16-1.38-.51-2.62-1.62a9.84 9.84 0 0 1-1.82-2.26c-.19-.32-.02-.5.14-.66.15-.15.33-.38.49-.57.16-.19.21-.32.32-.54.11-.21.06-.4-.03-.57-.08-.16-.73-1.76-1-2.41-.26-.63-.53-.55-.73-.56h-.62c-.22 0-.57.08-.87.4-.3.33-1.14 1.12-1.14 2.72s1.17 3.15 1.33 3.37c.16.21 2.3 3.5 5.56 4.91.78.34 1.39.54 1.86.69.78.25 1.49.21 2.05.13.63-.09 1.93-.79 2.2-1.55.27-.76.27-1.42.19-1.55-.08-.14-.3-.22-.62-.38Z"/>' +
    "</svg>";

  var CSS =
    ".mj-whatsapp{position:fixed!important;right:24px!important;bottom:24px!important;" +
    "left:auto!important;top:auto!important;width:56px!important;height:56px!important;" +
    "padding:0!important;margin:0!important;border-radius:50%!important;" +
    "display:flex!important;align-items:center!important;justify-content:center!important;" +
    "background:#25D366!important;color:#fff!important;border:0!important;" +
    "box-shadow:0 6px 20px rgba(0,0,0,.22)!important;z-index:9999!important;" +
    "line-height:0!important;text-decoration:none!important;" +
    "transition:transform .2s ease,bottom .25s ease,box-shadow .2s ease!important}" +
    ".mj-whatsapp:hover{transform:scale(1.07);box-shadow:0 8px 26px rgba(0,0,0,.28)!important}" +
    ".mj-whatsapp:focus-visible{outline:3px solid #111;outline-offset:3px}" +
    ".mj-whatsapp svg{width:30px!important;height:30px!important;display:block!important;" +
    "flex:none!important;margin:0!important;transform:none!important}" +
    ".mj-whatsapp>*:not(svg.mj-wa-logo){display:none!important}" +
    "body{padding-bottom:88px}" +
    "@media (max-width:640px){.mj-whatsapp{right:16px!important;bottom:16px!important;" +
    "width:52px!important;height:52px!important}.mj-whatsapp svg{width:28px!important;height:28px!important}}";

  function injetarCSS() {
    if (document.getElementById("mj-whatsapp-fix")) return;
    var style = document.createElement("style");
    style.id = "mj-whatsapp-fix";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function criarBotao() {
    var a = document.createElement("a");
    a.href = "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(MENSAGEM);
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", "Falar no WhatsApp");
    document.body.appendChild(a);
    return a;
  }

  function corrigir() {
    // no painel da loja (/admin) não existe botão do WhatsApp
    if (location.pathname.indexOf("/admin") === 0) {
      Array.prototype.forEach.call(document.querySelectorAll(".mj-whatsapp"), function (b) { b.remove(); });
      return;
    }
    var botoes = Array.prototype.slice.call(document.querySelectorAll(SELETOR)).filter(function (el) {
      // ignora o link de texto do rodapé; só mexe no botão flutuante
      var pos = getComputedStyle(el).position;
      return el.classList.contains("mj-whatsapp") || pos === "fixed" || pos === "sticky";
    });
    var botao = botoes[0] || (document.querySelector(".mj-whatsapp") ? null : criarBotao());
    if (!botao) return;

    botao.classList.add("mj-whatsapp");
    if (!botao.querySelector("svg.mj-wa-logo")) {
      botao.innerHTML = LOGO;
      botao.firstChild.classList.add("mj-wa-logo");
    }
    if (!botao.target) {
      botao.target = "_blank";
      botao.rel = "noopener noreferrer";
    }
    // remove duplicados, se houver
    botoes.slice(1).forEach(function (b) { b.remove(); });

    // sobe o botão quando o aviso de cookies estiver aberto
    var aviso = document.querySelector('[role="dialog"][aria-label="Privacidade"], dialog[open]');
    var extra = 0;
    if (aviso && aviso.offsetParent !== null) {
      var r = aviso.getBoundingClientRect();
      if (r.right > window.innerWidth - 100) extra = window.innerHeight - r.top + 12;
    }
    var base = window.innerWidth <= 640 ? 16 : 24;
    botao.style.setProperty("bottom", Math.max(base, extra) + "px", "important");
  }

  var agendado = false;
  function agendar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(function () { agendado = false; corrigir(); });
  }

  function iniciar() {
    injetarCSS();
    corrigir();
    new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", agendar);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
