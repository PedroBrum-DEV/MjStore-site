// Recorte automático da foto da camisa para a arara: tira o fundo, apara as sobras e
// deixa a peça em PNG/WebP transparente, do mesmo jeito das camisas que já estão no site.
// Roda só no navegador do painel (canvas), sem biblioteca e sem mandar a foto para fora.
// Funciona melhor com a camisa fotografada sobre um fundo liso (branco, cinza, cor única).

const LADO_MAX = 1600;     // a foto é reduzida para isto antes de recortar (rápido e sem perder nitidez no site)
const ALTURA_FINAL = 900;  // altura máxima da imagem final (igual às camisas do site)

const carregar = (file) => new Promise((ok, falha) => {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => ok({ img, url });
  img.onerror = () => { URL.revokeObjectURL(url); falha(new Error("Não foi possível abrir a imagem.")); };
  img.src = url;
});

const tela = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

const paraBlob = (c) => new Promise((ok) => {
  // WebP com transparência quando o navegador sabe gerar; no Safari antigo sai PNG.
  c.toBlob((b) => (b && b.type === "image/webp" ? ok(b) : c.toBlob((p) => ok(p), "image/png")), "image/webp", 0.92);
});

const dist = (d, i, r, g, b) => { const dr = d[i] - r, dg = d[i + 1] - g, db = d[i + 2] - b; return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db) / 3; };

function corDoFundo(d, w, h) {
  const rs = [], gs = [], bs = [], add = (x, y) => { const i = (y * w + x) * 4; rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]); };
  for (let x = 0; x < w; x += 2) { add(x, 0); add(x, 1); add(x, h - 1); add(x, h - 2); }
  for (let y = 0; y < h; y += 2) { add(0, y); add(1, y); add(w - 1, y); add(w - 2, y); }
  const med = (a) => { a.sort((p, q) => p - q); return a[a.length >> 1]; };
  const cor = [med(rs), med(gs), med(bs)];
  let perto = 0; for (let k = 0; k < rs.length; k++) { const dr = rs[k] - cor[0], dg = gs[k] - cor[1], db = bs[k] - cor[2]; if (Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db) / 3 < 40) perto++; }
  return { cor, liso: perto / rs.length };
}

/** Máscara do fundo: inunda a partir das bordas tudo o que é parecido com a cor do fundo ou muda devagar (sombras suaves). */
function mascaraFundo(d, w, h, cor) {
  const n = w * h, fundo = new Uint8Array(n), fila = new Int32Array(n);
  const [r, g, b] = cor, T1 = 34, T2 = 7, T3 = 75;
  let ini = 0, fim = 0;
  const tenta = (j, de) => {
    if (fundo[j]) return;
    const i = j * 4, db = dist(d, i, r, g, b);
    if (db < T1 || (de >= 0 && db < T3 && dist(d, i, d[de * 4], d[de * 4 + 1], d[de * 4 + 2]) < T2)) { fundo[j] = 1; fila[fim++] = j; }
  };
  for (let x = 0; x < w; x++) { tenta(x, -1); tenta((h - 1) * w + x, -1); }
  for (let y = 0; y < h; y++) { tenta(y * w, -1); tenta(y * w + w - 1, -1); }
  while (ini < fim) {
    const j = fila[ini++], x = j % w, y = (j / w) | 0;
    if (x > 0) tenta(j - 1, j); if (x < w - 1) tenta(j + 1, j);
    if (y > 0) tenta(j - w, j); if (y < h - 1) tenta(j + w, j);
  }
  return fundo;
}

/** Fica só com a peça: descarta manchas soltas (sujeira, etiqueta do fundo) menores que 12% da maior. */
function limparIlhas(peca, w, h) {
  const n = w * h, rot = new Int32Array(n), fila = new Int32Array(n), tam = [0];
  let id = 0;
  for (let s = 0; s < n; s++) {
    if (!peca[s] || rot[s]) continue;
    id++; let ini = 0, fim = 0, c = 0; rot[s] = id; fila[fim++] = s;
    while (ini < fim) {
      const j = fila[ini++], x = j % w; c++;
      const viz = [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w];
      for (const v of viz) if (v >= 0 && v < n && peca[v] && !rot[v]) { rot[v] = id; fila[fim++] = v; }
    }
    tam.push(c);
  }
  const maior = Math.max(0, ...tam.slice(1));
  for (let j = 0; j < n; j++) if (peca[j] && tam[rot[j]] < maior * 0.12) peca[j] = 0;
  return peca;
}

/**
 * Recorta a foto. Devolve { file, url, recortada, aviso }.
 * Se não der para separar a camisa do fundo com segurança, devolve a foto original apenas reduzida, com um aviso.
 */
export async function recortarCamisa(file, { nome = "camisa" } = {}) {
  const { img, url: tmp } = await carregar(file);
  try {
    const k = Math.min(1, LADO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const c = tela(w, h), cx = c.getContext("2d", { willReadFrequently: true });
    cx.drawImage(img, 0, 0, w, h);
    const dados = cx.getImageData(0, 0, w, h), d = dados.data, n = w * h;

    // 1) Já veio sem fundo (PNG/WebP transparente)? Só apara.
    let transp = 0, borda = 0;
    for (let x = 0; x < w; x++) { borda += 2; if (d[x * 4 + 3] < 20) transp++; if (d[((h - 1) * w + x) * 4 + 3] < 20) transp++; }
    let alfa = new Uint8ClampedArray(n), aviso = "";
    if (transp / borda > 0.5) {
      for (let j = 0; j < n; j++) alfa[j] = d[j * 4 + 3];
    } else {
      // 2) Separa a camisa do fundo.
      const { cor, liso } = corDoFundo(d, w, h);
      const fundo = mascaraFundo(d, w, h, cor);
      const peca = new Uint8Array(n); let qtd = 0;
      for (let j = 0; j < n; j++) if (!fundo[j]) { peca[j] = 1; qtd++; }
      limparIlhas(peca, w, h);
      qtd = 0; for (let j = 0; j < n; j++) qtd += peca[j];
      const frac = qtd / n;
      if (liso < 0.55 || frac > 0.96) {
        return { ...(await reduzir(img, w, h, nome)), recortada: false, aviso: "O fundo da foto não é liso o bastante para recortar sozinho. A foto vai como está; para o recorte automático, fotografe a camisa sobre um fundo liso (parede ou lençol de uma cor só)." };
      }
      if (frac < 0.06) {
        return { ...(await reduzir(img, w, h, nome)), recortada: false, aviso: "A camisa tem quase a mesma cor do fundo, então não deu para separar. A foto vai como está; fotografe sobre um fundo de cor diferente da camisa (camisa clara em fundo escuro e vice-versa)." };
      }
      // 3) Borda suave: encolhe 1 px (tira o halo do fundo) e esfuma 1 px.
      const er = new Uint8Array(n);
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const j = y * w + x; er[j] = peca[j] && peca[j - 1] && peca[j + 1] && peca[j - w] && peca[j + w] ? 1 : 0; }
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const j = y * w + x;
        let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += er[j + dy * w + dx];
        alfa[j] = !peca[j] ? 0 : er[j] ? (s === 9 ? 255 : 215) : Math.min(200, 60 + s * 20);
      }
      if (liso < 0.8) aviso = "Recorte feito, mas o fundo tinha variações: confira a prévia antes de salvar.";
    }
    for (let j = 0; j < n; j++) d[j * 4 + 3] = alfa[j];

    // 4) Apara as sobras em volta da peça.
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alfa[y * w + x] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { ...(await reduzir(img, w, h, nome)), recortada: false, aviso: "Não encontramos a camisa na foto. A foto vai como está." };
    const P = 2; x0 = Math.max(0, x0 - P); y0 = Math.max(0, y0 - P); x1 = Math.min(w - 1, x1 + P); y1 = Math.min(h - 1, y1 + P);
    cx.putImageData(dados, 0, 0);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, e = Math.min(1, ALTURA_FINAL / ch);
    const out = tela(Math.round(cw * e), Math.round(ch * e)), ox = out.getContext("2d");
    ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = "high";
    ox.drawImage(c, x0, y0, cw, ch, 0, 0, out.width, out.height);
    const blob = await paraBlob(out);
    const arq = new File([blob], `${nome}.${blob.type === "image/webp" ? "webp" : "png"}`, { type: blob.type });
    return { file: arq, url: URL.createObjectURL(arq), recortada: true, aviso };
  } finally { URL.revokeObjectURL(tmp); }
}

/** Sem recorte: só reduz (para caber no limite de 3 MB e carregar rápido no site). */
async function reduzir(img, w, h, nome) {
  const e = Math.min(1, 1400 / Math.max(w, h)), c = tela(Math.round(w * e), Math.round(h * e));
  const cx = c.getContext("2d"); cx.imageSmoothingQuality = "high"; cx.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((ok) => c.toBlob((b) => (b && b.type === "image/webp" ? ok(b) : c.toBlob(ok, "image/jpeg", 0.9)), "image/webp", 0.9));
  const arq = new File([blob], `${nome}.${blob.type === "image/webp" ? "webp" : "jpg"}`, { type: blob.type });
  return { file: arq, url: URL.createObjectURL(arq) };
}

/** Versão sem recorte da mesma foto (botão "Usar foto original"). */
export async function semRecorte(file, { nome = "camisa" } = {}) {
  const { img, url } = await carregar(file);
  try { return { ...(await reduzir(img, img.naturalWidth, img.naturalHeight, nome)), recortada: false, aviso: "" }; } finally { URL.revokeObjectURL(url); }
}
