// Roda depois do "expo export": ajusta os cabeçalhos de segurança, gera robots.txt e sitemap.xml.
// Variáveis: EXPO_PUBLIC_API_URL (obrigatória em produção) e SITE_URL (ex.: https://www.suaLoja.com.br, para o sitemap).
const fs = require("fs"), path = require("path");
const dist = path.join(__dirname, "..", "dist");
const api = (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/+$/, ""), site = (process.env.SITE_URL || "").replace(/\/+$/, "");
let origem = ""; try { origem = new URL(api).origin; } catch (e) {}
if (api && !api.startsWith("https://") && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(api)) { console.error("ERRO: EXPO_PUBLIC_API_URL precisa começar com https:// (recebido: " + api + "). O site publicado só fala com a API por conexão segura."); process.exit(1); }
if (!origem) console.warn("AVISO: EXPO_PUBLIC_API_URL não definida. O site vai tentar chamar a API no mesmo endereço.");

// Confere que o site embutiu mesmo a URL da API pedida (o cache do Metro já deixou sobrar uma URL antiga de teste).
const jsDir = path.join(dist, "_expo", "static", "js", "web");
if (api && fs.existsSync(jsDir)) {
  const js = fs.readdirSync(jsDir).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(path.join(jsDir, f), "utf8")).join("\n");
  if (!js.includes(JSON.stringify(api))) { console.error("ERRO: o site gerado NÃO contém a URL da API pedida (" + api + "). Apague as pastas .expo e node_modules/.cache e gere de novo."); process.exit(1); }
  if (api.startsWith("https://") && /http:\/\/(127\.0\.0\.1|localhost)(:\d+)?"/.test(js.replace(/\^http:[^"]*/g, ""))) { console.error("ERRO: o site de produção ainda cita um endereço local."); process.exit(1); }
  console.log("URL da API embutida no site confere:", api);
}

// Vercel: os cabeçalhos de segurança vêm do vercel.json (arquivo fixo). Confere que ele libera a API certa; na Vercel, a falha derruba o build.
const vj = path.join(__dirname, "..", "vercel.json");
if (fs.existsSync(vj) && origem && !fs.readFileSync(vj, "utf8").includes(origem)) {
  const msg = "o vercel.json não libera a API " + origem + " na política de conteúdo. Abra o vercel.json e troque https://api.SEUDOMINIO.com.br por " + origem + " (2 lugares: img-src e connect-src).";
  if (process.env.VERCEL) { console.error("ERRO: " + msg); process.exit(1); }
  console.warn("AVISO: " + msg + " (só importa se for publicar na Vercel).");
}

const hp = path.join(dist, "_headers");
if (fs.existsSync(hp)) { fs.writeFileSync(hp, fs.readFileSync(hp, "utf8").replace(/__API__/g, origem || "'self'")); console.log("cabeçalhos de segurança: API liberada na CSP =", origem || "(mesmo endereço)"); }

const robots = ["User-agent: *", "Disallow: /admin", "Disallow: /pedido", "Disallow: /pedidos", "Disallow: /conta", "Disallow: /sacola", "Disallow: /redefinir-senha", site ? `Sitemap: ${site}/sitemap.xml` : ""].filter(Boolean).join("\n") + "\n";
fs.writeFileSync(path.join(dist, "robots.txt"), robots);

(async () => {
  if (!site || !api) { console.warn("AVISO: sem SITE_URL e EXPO_PUBLIC_API_URL, o sitemap.xml não foi gerado."); return; }
  try {
    const r = await fetch(api + "/api/produtos"); if (!r.ok) throw new Error("HTTP " + r.status);
    const prods = await r.json();
    const urls = ["/", "/camisas", "/legal/trocas", "/legal/privacidade", "/legal/termos", ...prods.map((p) => `/produto/${p.id}`)];
    fs.writeFileSync(path.join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${site}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
    console.log(`sitemap.xml com ${urls.length} endereços`);
  } catch (e) { console.warn("AVISO: não foi possível gerar o sitemap.xml (" + e.message + "). Gere de novo quando a API estiver no ar."); }
})();
