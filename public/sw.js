/* MjStore: cópia local do site no aparelho do cliente.
 * - Páginas: busca na rede primeiro; sem internet, abre a última versão salva.
 * - Arquivos do site (/assets): ficam guardados (cada versão tem nome próprio).
 * - Fotos (camisas, fotos, escudos, arte, banners): abrem na hora do cache e são atualizadas por trás.
 * Nunca guarda dados da API, da conta, do pedido ou do pagamento. */
const VERSAO = "mj-v1";
const FOTOS = "mj-fotos-v1";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(["/"]).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO && k !== FOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
const ehFoto = (p) => /^\/(camisas|fotos|escudos|arte)\//.test(p) || /^\/banner-[\w-]+\.webp$/.test(p);
async function limitar(nome, max) { const c = await caches.open(nome); const ks = await c.keys(); for (let i = 0; i < ks.length - max; i++) await c.delete(ks[i]); }
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;           // API, Supabase e pagamento: sempre direto na rede
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then((c) => c.put("/", cp)); } return res; })
      .catch(() => caches.match("/").then((x) => x || Response.error())));
    return;
  }
  if (u.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(r).then((x) => x || fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then((c) => c.put(r, cp)); } return res; })));
    return;
  }
  if (ehFoto(u.pathname)) {
    e.respondWith(caches.open(FOTOS).then((c) => c.match(r).then((x) => {
      const rede = fetch(r).then((res) => { if (res.ok) { c.put(r, res.clone()); limitar(FOTOS, 600); } return res; }).catch(() => x);
      return x || rede;
    })));
  }
});
