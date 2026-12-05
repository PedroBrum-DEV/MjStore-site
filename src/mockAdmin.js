// PAINEL SIMULADO: só existe na PRÉVIA (não vai para o site de produção). Imita as rotas /api/admin/* da API real.
const resp = (status, obj) => ({ status, ok: status < 400, text: async () => JSON.stringify(obj) });
const erro = (status, mensagem, codigo = "invalido") => resp(status, { erro: { codigo, mensagem }, id: "PREVIA" });
const ago = (d, h = 0) => new Date(Date.now() - d * 864e5 - h * 36e5).toISOString();
const TRANS = { aguardando: ["pago", "cancelado"], pago: ["separado", "cancelado"], separado: ["enviado", "cancelado"], enviado: ["entregue"], entregue: [], cancelado: [] };
const COD = "123456";

export function criarAdmin(PROD) {
  let temAuth = false, logado = false, sessaoAdm = false; try { if (sessionStorage.getItem("mj:ta")) logado = sessaoAdm = true; } catch (e) {}   // o F5 do painel mantém a sessão da prévia
  const end = (rua, bairro, cidade, uf) => ({ cep: "01310-100", rua, numero: "100", comp: "", bairro, cidade, uf });
  const ped = (id, nome, email, st, d, itens, frete, extra = {}) => {
    const sub = itens.reduce((a, i) => a + i.qtd * i.preco_unit, 0), dp = Math.round(sub * 10) / 100;
    return { id, criado: ago(d), status: st, pagamento: "pix", email, cliente: nome, rastreio: "", pix_informado: false, estoque_conflito: false,
      total: Math.round((sub - dp + frete) * 100) / 100, itens, cupom: "", frete: { nome: "PAC", prazo: "5 a 9 dias úteis" }, calculo: { subtotal: sub, desconto_pix: dp, desconto_cupom: 0, frete, total: Math.round((sub - dp + frete) * 100) / 100 },
      cliente_obj: { nome, email, tel: "(11) 99999-8888" }, endereco: end("Av. Paulista", "Bela Vista", "São Paulo", "SP"), pago_em: st === "aguardando" ? null : ago(d),
      historico: [{ status: "aguardando", quando: ago(d), por: null, nota: null }], ...extra };
  };
  const I = (id, tam, q = 1) => { const p = PROD.find((x) => x.id === id); return { produto: id, nome: "Camisa " + p.nome, tamanho: tam, qtd: q, preco_unit: p.preco }; };
  const PED = [
    ped("MJ8K2LQ1", "Maria da Silva", "maria@exemplo.com", "aguardando", 0, [I(1, "M")], 19.9, { pix_informado: true }),
    ped("MJ7H3PA9", "João Pereira", "joao@exemplo.com", "aguardando", 1, [I(7, "G")], 19.9),
    ped("MJ6D9TR4", "Ana Costa", "ana@exemplo.com", "pago", 2, [I(2, "P", 2)], 0),
    ped("MJ5C1XZ7", "Carlos Lima", "carlos@exemplo.com", "separado", 3, [I(3, "GG")], 19.9),
    ped("MJ4B8NM2", "Paula Souza", "paula@exemplo.com", "enviado", 5, [I(6, "M")], 19.9, { rastreio: "AB123456789BR" }),
    ped("MJ3A5QW6", "Rafael Dias", "rafael@exemplo.com", "entregue", 9, [I(9, "G")], 19.9, { rastreio: "CD987654321BR" }),
  ];
  const CUP = [{ code: "BEMVINDO5", nome: "Boas-vindas", tipo: "pct", valor: 5, minimo: 0, ate: "2027-12-31", ativo: true, usos: 12, limite_usos: null },
    { code: "FRETE10", nome: "Frete com desconto", tipo: "fix", valor: 10, minimo: 150, ate: "2027-06-30", ativo: true, usos: 3, limite_usos: 100 }];
  let proxId = Math.max(...PROD.map((p) => p.id)) + 1;
  const hist = (p, st, nota) => p.historico.push({ status: st, quando: new Date().toISOString(), por: "admin@mjstore.test", nota: nota || null });
  const vis = (p) => ({ ...p, cliente: p.cliente_obj, estoque_baixado: p.status !== "aguardando" && p.status !== "cancelado" });
  const lin = (p) => ({ id: p.id, criado: p.criado, status: p.status, pagamento: p.pagamento, total: p.total, email: p.email, cliente: p.cliente, rastreio: p.rastreio, pix_informado: p.pix_informado, estoque_conflito: p.estoque_conflito });

  return async function (m, u, c, b, h) {
    if (!u.startsWith("/api/admin/") && !u.startsWith("/api/auth/")) return null;
    if (u.startsWith("/api/auth/renovar")) return /tipo=admin/.test(c) && sessaoAdm ? resp(200, { acesso: "adm-tok" }) : erro(401, "Sessão expirada.", "nao_autorizado");
    if (u.startsWith("/api/auth/sair")) { if (/tipo=admin/.test(c)) sessaoAdm = false; return resp(200, { ok: true }); }
    if (u === "/api/admin/entrar") {
      if ((b.email || "").trim().toLowerCase() === "admin2fa@mjstore.test" && b.senha === "Admin@teste2026") return resp(200, { etapa: "codigo", token_mfa: "mfa-tok" });
      if ((b.email || "").trim().toLowerCase() === "admin@mjstore.test" && b.senha === "Admin@teste2026") { logado = sessaoAdm = true; return resp(200, { acesso: "adm-tok", expira_em_s: 900 }); }   // sem 2FA (ADMIN_2FA=false)
      return erro(401, "E-mail ou senha incorretos.", "nao_autorizado");
    }
    if (u === "/api/admin/totp/iniciar") return h.Authorization === "Bearer mfa-tok" ? resp(200, { segredo: "JBSWY3DPEHPK3PXP", uri: "otpauth://totp/MjStore:admin@mjstore.test?secret=JBSWY3DPEHPK3PXP&issuer=MjStore" }) : erro(401, "Sessão expirada.", "nao_autorizado");
    if (u === "/api/admin/totp/confirmar" || u === "/api/admin/totp/verificar") {
      if (h.Authorization !== "Bearer mfa-tok") return erro(401, "Sessão expirada. Entre de novo.", "nao_autorizado");
      if (String(b.codigo).replace(/\s/g, "") !== COD) return erro(401, "Código incorreto. Confira o app autenticador.", "nao_autorizado");
      logado = sessaoAdm = true;
      if (u.endsWith("confirmar")) { temAuth = true; return resp(200, { acesso: "adm-tok", codigos_recuperacao: ["a1b2-c3d4", "e5f6-g7h8", "i9j0-k1l2", "m3n4-o5p6", "q7r8-s9t0", "u1v2-w3x4", "y5z6-a7b8", "c9d0-e1f2"] }); }
      return resp(200, { acesso: "adm-tok" });
    }
    if (h.Authorization !== "Bearer adm-tok" || !logado) return erro(401, "Sessão expirada. Entre de novo.", "nao_autorizado");

    if (u === "/api/admin/eu") return resp(200, { id: "1", email: "admin@mjstore.test" });
    if (u === "/api/admin/resumo") {
      const pagos = PED.filter((p) => ["pago", "separado", "enviado", "entregue"].includes(p.status)), pst = {};
      PED.forEach((p) => { pst[p.status] = (pst[p.status] || 0) + 1; });
      const rec = pagos.reduce((a, p) => a + p.total, 0), mv = {};
      pagos.forEach((p) => p.itens.forEach((i) => { mv[i.produto] = mv[i.produto] || { produto: i.produto, nome: i.nome, qtd: 0, receita: 0 }; mv[i.produto].qtd += i.qtd; mv[i.produto].receita += i.qtd * i.preco_unit; }));
      return resp(200, { periodo_dias: 30, pedidos_por_status: Object.entries(pst).map(([status, qtd]) => ({ status, qtd })),
        vendas: { pedidos: pagos.length, receita: Math.round(rec * 100) / 100, ticket_medio: pagos.length ? Math.round(rec / pagos.length * 100) / 100 : 0 },
        receita_por_dia: [], mais_vendidos: Object.values(mv).sort((a, z) => z.qtd - a.qtd).slice(0, 5),
        estoque_baixo: PROD.filter((p) => p.qtd <= 5 && p.qtd !== undefined).map((p) => ({ id: p.id, nome: p.nome, qtd: p.qtd })),
        atencao: { pix_para_conferir: PED.filter((p) => p.status === "aguardando" && p.pix_informado).length, conflitos_de_estoque: 0, emails_com_falha: 0, solicitacoes_privacidade_abertas: 0 }, funil: [] });
    }
    if (m === "GET" && u === "/api/admin/pedidos") {
      const q = new URLSearchParams(c.split("?")[1] || ""), st = q.get("status") || "", bu = (q.get("q") || "").toLowerCase();
      const l = PED.filter((p) => (!st || p.status === st) && (!bu || (p.id + p.email + p.cliente).toLowerCase().includes(bu)));
      return resp(200, { total: l.length, pedidos: l.map(lin) });
    }
    let x = /^\/api\/admin\/pedidos\/([^/]+)$/.exec(u);
    if (m === "GET" && x) { const p = PED.find((z) => z.id === x[1]); return p ? resp(200, vis(p)) : erro(404, "Pedido não encontrado.", "nao_encontrado"); }
    x = /^\/api\/admin\/pedidos\/([^/]+)\/status$/.exec(u);
    if (m === "POST" && x) {
      const p = PED.find((z) => z.id === x[1]); if (!p) return erro(404, "Pedido não encontrado.", "nao_encontrado");
      if (!(TRANS[p.status] || []).includes(b.status)) return erro(409, `Não é possível mudar de "${p.status}" para "${b.status}".`, "conflito");
      if (b.rastreio && !/^[A-Za-z0-9]{8,30}$/.test(b.rastreio.replace(/\s/g, ""))) return erro(400, "Código de rastreio inválido (8 a 30 letras e números).");
      p.status = b.status; if (b.rastreio) p.rastreio = b.rastreio.replace(/\s/g, "").toUpperCase(); if (b.status === "pago") p.pago_em = new Date().toISOString();
      hist(p, b.status, b.nota); return resp(200, vis(p));
    }
    x = /^\/api\/admin\/pedidos\/([^/]+)\/rastreio$/.exec(u);
    if (m === "PUT" && x) { const p = PED.find((z) => z.id === x[1]); if (!p) return erro(404, "Pedido não encontrado.", "nao_encontrado"); if (!/^[A-Za-z0-9]{8,30}$/.test((b.rastreio || "").replace(/\s/g, ""))) return erro(400, "Código de rastreio inválido (8 a 30 letras e números)."); p.rastreio = b.rastreio.replace(/\s/g, "").toUpperCase(); return resp(200, vis(p)); }

    if (m === "GET" && u === "/api/admin/produtos") return resp(200, PROD.map((p) => ({ ...p, ativo: p.ativo !== false, por_tam: p.estoque_tam || {} })));
    if (m === "POST" && u === "/api/admin/produtos") {
      if (!b.nome || !(Number(b.preco) > 0)) return erro(400, "Informe o nome e o preço.");
      const id = proxId++, at = b.atributos || {};
      PROD.push({ id, nome: b.nome, subtitulo: b.subtitulo || "", preco: Number(b.preco), preco_antigo: b.preco_antigo || null, selo: b.selo || "", tamanhos: b.tamanhos, imagens: b.imagens || [], estoque_tam: Object.fromEntries(b.tamanhos.map((t) => [t, Number((b.estoque_tam || {})[t]) || 0])),
        atributos: { t: "plain", c: ["#dddddd", "#111111", "#111111"], k: "", ...at }, ativo: b.ativo !== false, qtd: Object.values(b.estoque_tam || {}).reduce((a, v) => a + Number(v), 0), disponivel: Object.values(b.estoque_tam || {}).some((v) => Number(v) > 0) });
      return resp(201, { id });
    }
    x = /^\/api\/admin\/produtos\/(\d+)$/.exec(u);
    if (m === "PUT" && x) { const p = PROD.find((z) => z.id === +x[1]); if (!p) return erro(404, "Produto não encontrado.", "nao_encontrado"); for (const k of ["nome", "subtitulo", "preco", "preco_antigo", "selo", "ativo"]) if (k in b) p[k] = b[k]; return resp(200, { id: p.id }); }
    x = /^\/api\/admin\/estoque\/(\d+)$/.exec(u);
    if (m === "PUT" && x) { const p = PROD.find((z) => z.id === +x[1]); if (!p) return erro(404, "Produto não encontrado.", "nao_encontrado"); if (b.tamanhos) { for (const [t, v] of Object.entries(b.tamanhos)) { if (!(p.tamanhos || []).includes(t)) return erro(400, `O tamanho ${t} não é vendido nesta camisa.`); p.estoque_tam[t] = Number(v); } p.qtd = Object.values(p.estoque_tam).reduce((a, v) => a + v, 0); p.disponivel = p.qtd > 0; } if ("oculto" in b) p.oculto = !!b.oculto; return resp(200, { produto: p.id, qtd: p.qtd, oculto: !!p.oculto, tamanhos: p.estoque_tam }); }
    if (m === "POST" && u === "/api/admin/midias") return resp(201, { id: "m" + Date.now().toString(36).padStart(10, "x"), url: "/midias/previa" + Date.now(), tipo: "image/jpeg", bytes: b.bytes || 0 });

    if (m === "GET" && u === "/api/admin/cupons") return resp(200, CUP);
    if (m === "POST" && u === "/api/admin/cupons") {
      const code = String(b.code || "").toUpperCase(); if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return erro(400, "Código do cupom: 3 a 20 letras, números, - ou _.");
      if (CUP.some((z) => z.code === code)) return erro(409, "Já existe um cupom com esse código.", "conflito");
      CUP.unshift({ usos: 0, minimo: 0, limite_usos: null, ativo: true, ...b, code }); return resp(201, { code });
    }
    x = /^\/api\/admin\/cupons\/([^/]+)$/.exec(u);
    if (x) { const i = CUP.findIndex((z) => z.code === x[1]); if (i < 0) return erro(404, "Cupom não encontrado.", "nao_encontrado");
      if (m === "DELETE") { CUP.splice(i, 1); return resp(204, null); } if (m === "PUT") { CUP[i] = { ...CUP[i], ...b, code: CUP[i].code }; return resp(200, { code: CUP[i].code }); } }
    return erro(404, "Não encontrado.", "nao_encontrado");
  };
}
