import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import qrcode from "qrcode-generator";
import { CampoSenha } from "../components/Olho.jsx";
import { apiAdm, setAcessoAdm, renovarAdm, temAcessoAdm } from "../api.js";
import { PREVIA } from "../config.js";
import { brl, dataHora } from "../ui.js";

// PAINEL DA LOJA. Fala com as rotas /api/admin/* da API. O token fica só na memória; o de renovação é cookie HttpOnly.
const ST = [["aguardando", "Aguardando Pix"], ["pago", "Pago"], ["separado", "Separado"], ["enviado", "Enviado"], ["entregue", "Entregue"], ["cancelado", "Cancelado"]];
const stTxt = (s) => (ST.find((x) => x[0] === s) || [])[1] || s;
const msgErro = (e) => (e && e.message) || "Não foi possível concluir. Tente de novo.";
const qrSvg = (txt) => { try { const q = qrcode(0, "M"); q.addData(txt); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { return ""; } };
const slug = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/* ───────── entrada: senha → código do autenticador ───────── */
function Login({ entrou }) {
  const [f, setF] = useState({ email: "", senha: "", codigo: "" }), [er, setEr] = useState(""), [etapa, setEtapa] = useState("senha"), [mfa, setMfa] = useState(null), [seg, setSeg] = useState(null), [rec, setRec] = useState(null), [ocupado, setOcupado] = useState(false);
  const s = (k) => (ev) => setF({ ...f, [k]: ev.target.value });
  const tk = { token: mfa };
  const enviar = async (ev) => {
    ev.preventDefault(); if (ocupado) return; setEr(""); setOcupado(true);
    try {
      if (etapa === "senha") {
        const r = await apiAdm.post("/api/admin/entrar", { email: f.email.trim(), senha: f.senha }, { auth: false });
        if (r.acesso) { setAcessoAdm(r.acesso); entrou(); return; }   // 2FA desligado no servidor (ADMIN_2FA=false)
        setMfa(r.token_mfa);
        if (r.etapa === "cadastrar_autenticador") { setSeg(await apiAdm.post("/api/admin/totp/iniciar", null, { token: r.token_mfa })); setEtapa("cadastrar"); } else setEtapa("codigo");
      } else if (etapa === "cadastrar") {
        const r = await apiAdm.post("/api/admin/totp/confirmar", { codigo: f.codigo.replace(/\s/g, "") }, tk);
        setAcessoAdm(r.acesso);
        if (r.codigos_recuperacao && r.codigos_recuperacao.length) { setRec(r.codigos_recuperacao); setEtapa("recuperacao"); } else entrou();
      } else if (etapa === "recuperacao") entrou();
      else { const r = await apiAdm.post("/api/admin/totp/verificar", { codigo: f.codigo.trim() }, tk); setAcessoAdm(r.acesso); entrou(); }
    } catch (e) { setEr(msgErro(e)); if (e.status === 401 && etapa !== "senha") { /* token do 2º passo vale 5 min */ } }
    setOcupado(false);
  };
  const rotulo = { senha: "Continuar", cadastrar: "Ativar e entrar", codigo: "Entrar no painel", recuperacao: "Já guardei, entrar no painel" }[etapa];
  return (
    <div className="wrap page narrow">
      <div className="page__h"><h1>Painel da loja</h1><p>Acesso restrito à equipe.</p></div>
      <form onSubmit={enviar} className="adm__login" noValidate>
        {etapa === "senha" && <>
          <label className="field"><span>E-mail</span><input value={f.email} onChange={s("email")} autoComplete="username" inputMode="email" spellCheck={false} /></label>
          <CampoSenha rotulo="Senha" v={f.senha} set={(x) => setF({ ...f, senha: x })} autoComplete="current-password" />
        </>}
        {etapa === "cadastrar" && seg && <>
          <p style={{ margin: 0 }}><b>Primeiro acesso:</b> ative a verificação em duas etapas. No app autenticador (Google Authenticator, Microsoft Authenticator, Authy), escaneie o QR Code.</p>
          <div style={{ width: 188, padding: 10, background: "#fff", border: "1px solid var(--line)" }} dangerouslySetInnerHTML={{ __html: qrSvg(seg.uri) }} />
          <p style={{ margin: 0, fontSize: 13, color: "var(--ink3)" }}>Sem câmera? Digite esta chave no app: <b style={{ userSelect: "all", wordBreak: "break-all" }}>{seg.segredo}</b></p>
          <label className="field"><span>Código de 6 dígitos que o app mostra</span><input value={f.codigo} onChange={s("codigo")} inputMode="numeric" maxLength={7} autoComplete="one-time-code" autoFocus /></label>
        </>}
        {etapa === "codigo" && <label className="field"><span>Código de 6 dígitos do app autenticador</span><input value={f.codigo} onChange={s("codigo")} inputMode="numeric" maxLength={9} autoComplete="one-time-code" autoFocus /><small style={{ color: "var(--ink3)" }}>Sem o celular? Use um código de recuperação (abcd-1234).</small></label>}
        {etapa === "recuperacao" && rec && <>
          <p style={{ margin: 0 }}><b>Guarde estes códigos de recuperação.</b> Cada um vale uma vez e só aparece agora. Use se perder o celular.</p>
          <div className="adm__dica" style={{ margin: 0, columns: 2, fontFamily: "monospace", userSelect: "all" }}>{rec.map((c) => <div key={c}>{c}</div>)}</div>
        </>}
        {er && <div className="msg msg--err" role="alert">{er}</div>}
        <button className="btn btn--block" disabled={ocupado}>{ocupado ? "Aguarde…" : rotulo}</button>
        {etapa !== "senha" && etapa !== "recuperacao" && <button type="button" className="link" onClick={() => { setEtapa("senha"); setEr(""); setF({ ...f, codigo: "" }); }}>Voltar</button>}
      </form>
      {PREVIA && <div className="adm__dica"><b>Acesso de teste (só nesta prévia)</b><br />E-mail: admin@mjstore.test<br />Senha: Admin@teste2026</div>}
    </div>
  );
}

/* ───────── visão geral ───────── */
function Geral({ ir }) {
  const [r, setR] = useState(null), [er, setEr] = useState("");
  useEffect(() => { apiAdm.get("/api/admin/resumo?dias=30").then(setR).catch((e) => setEr(msgErro(e))); }, []);
  if (er) return <div className="msg msg--err" role="alert">{er}</div>;
  if (!r) return <p style={{ color: "var(--ink3)" }}>Carregando…</p>;
  const n = (s) => ((r.pedidos_por_status || []).find((x) => x.status === s) || {}).qtd || 0, a = r.atencao || {}, v = r.vendas || {};
  return (
    <div>
      <div className="adm__kpi">
        <div><span>Pix para conferir</span><b>{a.pix_para_conferir || 0}</b><small>cliente avisou que pagou</small></div>
        <div><span>Aguardando pagamento</span><b>{n("aguardando")}</b><small>pedidos em aberto</small></div>
        <div><span>A separar e enviar</span><b>{n("pago") + n("separado")}</b><small>pedidos pagos</small></div>
        <div><span>Vendas em {r.periodo_dias} dias</span><b>{brl(v.receita)}</b><small>{v.pedidos || 0} pedidos · ticket {brl(v.ticket_medio)}</small></div>
      </div>
      {(a.conflitos_de_estoque > 0 || a.emails_com_falha > 0) && <div className="msg msg--err" role="alert" style={{ marginTop: 14 }}>{a.conflitos_de_estoque > 0 && <>Há {a.conflitos_de_estoque} pedido(s) pago(s) com falta de estoque. </>}{a.emails_com_falha > 0 && <>Há {a.emails_com_falha} e-mail(s) que não foram enviados.</>}</div>}
      {a.pix_para_conferir > 0 && <p style={{ marginTop: 14 }}><button className="btn btn--sm" onClick={() => ir("pedidos")}>Conferir Pix agora</button></p>}
      <div className="adm__2c" style={{ marginTop: 22 }}>
        <div className="adm__tb"><table><thead><tr><th>Mais vendidas</th><th>Un.</th><th>Receita</th></tr></thead><tbody>
          {(r.mais_vendidos || []).map((x) => <tr key={x.produto}><td>{x.nome}</td><td>{x.qtd}</td><td>{brl(x.receita)}</td></tr>)}
          {!(r.mais_vendidos || []).length && <tr><td colSpan="3">Ainda sem vendas no período.</td></tr>}</tbody></table></div>
        <div className="adm__tb"><table><thead><tr><th>Estoque baixo</th><th>Un.</th></tr></thead><tbody>
          {(r.estoque_baixo || []).map((x) => <tr key={x.id}><td>{x.nome}</td><td>{x.qtd}</td></tr>)}
          {!(r.estoque_baixo || []).length && <tr><td colSpan="2">Nenhuma camisa com pouco estoque.</td></tr>}</tbody></table></div>
      </div>
    </div>
  );
}

/* ───────── pedidos ───────── */
function Pedidos({ falha }) {
  const [fl, setFl] = useState(""), [bu, setBu] = useState(""), [lista, setLista] = useState(null), [sel, setSel] = useState(null), [d, setD] = useState(null), [rast, setRast] = useState(""), [er, setEr] = useState(""), [ok, setOk] = useState(""), [ocupado, setOcupado] = useState(false), [canc, setCanc] = useState(false);
  const carregar = useCallback(() => {
    apiAdm.get(`/api/admin/pedidos?limite=50${fl ? "&status=" + fl : ""}${bu.trim() ? "&q=" + encodeURIComponent(bu.trim()) : ""}`).then((r) => { setLista(r.pedidos); setEr(""); }).catch((e) => { setEr(msgErro(e)); falha(e); });
  }, [fl, bu, falha]);
  useEffect(() => { const t = setTimeout(carregar, bu ? 350 : 0); return () => clearTimeout(t); }, [carregar, bu]);
  const abrir = (id) => { setSel(id); setD(null); setOk(""); setEr(""); setCanc(false); apiAdm.get("/api/admin/pedidos/" + id).then((x) => { setD(x); setRast(x.rastreio || ""); }).catch((e) => { setEr(msgErro(e)); falha(e); }); };
  const mudar = async (status, extra = {}) => {
    if (ocupado) return; setOcupado(true); setEr(""); setOk(""); setCanc(false);
    try { const x = await apiAdm.post(`/api/admin/pedidos/${d.id}/status`, { status, ...extra }); setD(x); setRast(x.rastreio || ""); setOk("Pedido atualizado. O cliente foi avisado por e-mail."); carregar(); }
    catch (e) { setEr(msgErro(e)); falha(e); }
    setOcupado(false);
  };
  const salvarRast = async () => { if (ocupado) return; setOcupado(true); setEr(""); try { const x = await apiAdm.put(`/api/admin/pedidos/${d.id}/rastreio`, { rastreio: rast }); setD(x); setOk("Rastreio salvo."); carregar(); } catch (e) { setEr(msgErro(e)); } setOcupado(false); };
  const end = d && d.endereco ? d.endereco : null, cli = d && d.cliente ? d.cliente : null;
  return (
    <div className="adm__2c">
      <div>
        <div className="opts" style={{ marginBottom: 12 }}><button className="chip" aria-pressed={!fl} onClick={() => setFl("")}>Todos</button>{ST.map(([k, l]) => <button key={k} className="chip" aria-pressed={fl === k} onClick={() => setFl(k)}>{l}</button>)}</div>
        <label className="field" style={{ marginBottom: 12 }}><span>Buscar por número, nome ou e-mail</span><input value={bu} onChange={(e) => setBu(e.target.value)} spellCheck={false} autoComplete="off" /></label>
        {er && !d && <div className="msg msg--err" role="alert">{er}</div>}
        <div className="adm__tb"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Data</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>{(lista || []).map((x) => <tr key={x.id} className={sel === x.id ? "on" : ""} onClick={() => abrir(x.id)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && abrir(x.id)}>
            <td><b>{x.id}</b>{x.pix_informado && x.status === "aguardando" && <span className="adm__st adm__st--aguardando" style={{ marginLeft: 8 }}>Pix avisado</span>}</td><td>{x.cliente}</td><td>{dataHora(x.criado)}</td><td>{brl(x.total)}</td><td><span className={"adm__st adm__st--" + x.status}>{stTxt(x.status)}</span></td></tr>)}
            {lista && !lista.length && <tr><td colSpan="5">Nenhum pedido encontrado.</td></tr>}{!lista && <tr><td colSpan="5">Carregando…</td></tr>}</tbody></table></div>
      </div>
      <aside className="adm__det" aria-live="polite">
        {!sel ? <p style={{ color: "var(--ink3)" }}>Selecione um pedido para ver os detalhes.</p> : !d ? <p>{er ? <span className="msg msg--err">{er}</span> : "Carregando…"}</p> : <>
          <h3>{d.id} <span className={"adm__st adm__st--" + d.status}>{stTxt(d.status)}</span></h3>
          <p>{cli && <>{cli.nome}<br />{cli.email} · {cli.tel}<br /></>}{end && <>{end.rua}, {end.numero}{end.comp ? " " + end.comp : ""} - {end.bairro}, {end.cidade}/{end.uf}<br />CEP {end.cep}</>}</p>
          <ul>{(d.itens || []).map((i, k) => <li key={k}><span>{i.qtd}× {i.nome} (tam. {i.tamanho})</span><b>{brl(i.qtd * i.preco_unit)}</b></li>)}
            {d.calculo && <><li><span>Frete{d.frete && d.frete.nome ? ` (${d.frete.nome})` : ""}</span><b>{Number(d.calculo.frete) ? brl(d.calculo.frete) : "Grátis"}</b></li>
              {Number(d.calculo.desconto_pix) > 0 && <li><span>Desconto Pix</span><b>-{brl(d.calculo.desconto_pix)}</b></li>}{Number(d.calculo.desconto_cupom) > 0 && <li><span>Cupom {d.cupom}</span><b>-{brl(d.calculo.desconto_cupom)}</b></li>}</>}
            <li className="t"><span>Total</span><b>{brl(d.total)}</b></li></ul>
          {d.status === "aguardando" && <p style={{ margin: 0 }}>{d.pix_informado ? <b>O cliente avisou que pagou.</b> : "O cliente ainda não avisou o pagamento."} Confira o valor de {brl(d.total)} no extrato do seu banco antes de confirmar.</p>}
          {d.estoque_conflito && <div className="msg msg--err" role="alert">Faltou estoque ao confirmar este pedido. Verifique antes de enviar.</div>}
          {d.rastreio && d.status !== "separado" && <p style={{ margin: 0 }}>Rastreio: <b>{d.rastreio}</b></p>}
          <div className="adm__ac">
            {d.status === "aguardando" && <button className="btn btn--sm" disabled={ocupado} onClick={() => mudar("pago")}>Confirmar pagamento Pix</button>}
            {d.status === "pago" && <button className="btn btn--sm" disabled={ocupado} onClick={() => mudar("separado")}>Marcar como separado</button>}
            {d.status === "separado" && <div className="adm__rast"><input value={rast} onChange={(e) => setRast(e.target.value)} placeholder="Código de rastreio" aria-label="Código de rastreio" spellCheck={false} /><button className="btn btn--sm" disabled={ocupado || rast.trim().length < 8} onClick={() => mudar("enviado", { rastreio: rast })}>Marcar como enviado</button></div>}
            {d.status === "enviado" && <><button className="btn btn--sm" disabled={ocupado} onClick={() => mudar("entregue")}>Marcar como entregue</button></>}
            {["aguardando", "pago", "separado"].includes(d.status) && (canc ? <><button className="btn btn--sm" disabled={ocupado} onClick={() => mudar("cancelado")}>Sim, cancelar o pedido</button><button className="btn btn--sm btn--light" onClick={() => setCanc(false)}>Voltar</button></> : <button className="btn btn--sm btn--light" onClick={() => setCanc(true)}>Cancelar pedido</button>)}
          </div>
          {d.status === "enviado" && <div className="adm__rast"><input value={rast} onChange={(e) => setRast(e.target.value)} placeholder="Código de rastreio" aria-label="Código de rastreio" spellCheck={false} /><button className="btn btn--sm btn--light" disabled={ocupado || rast.trim().length < 8} onClick={salvarRast}>Salvar rastreio</button></div>}
          {ok && <div role="status" style={{ fontSize: 13 }}>{ok}</div>}{er && <div className="msg msg--err" role="alert">{er}</div>}
          {(d.historico || []).length > 0 && <details><summary>Histórico</summary><ul>{d.historico.map((h, k) => <li key={k}><span>{stTxt(h.status)}{h.por ? ` · ${h.por}` : ""}</span><b>{dataHora(h.quando)}</b></li>)}</ul></details>}
        </>}
      </aside>
    </div>
  );
}

/* ───────── camisas e estoque ───────── */
const CATS = [["sel", "Seleção"], ["clu", "Clube"], ["ovs", "Oversized"], ["per", "Personalizada"]];
const TAMS = ["PP", "P", "M", "G", "GG", "EGG", "XG"];
const F0 = { nome: "", sub: "", f: "sel", r: "sul", time: "", pais: "", p: "", o: "", tag: "", q: {}, tam: ["P", "M", "G", "GG"], ativo: true };
const TIPOS_OK = /^image\/(jpeg|png|webp)$/, MAX = 3 * 1024 * 1024;

function Cadastro({ onSalvo, onCancelar, falha }) {
  const [f, setF] = useState(F0), [er, setEr] = useState({}), [fr, setFr] = useState(null), [co, setCo] = useState(null), [ocupado, setOcupado] = useState(false), [geral, setGeral] = useState("");
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const foto = (fn, k) => (e) => {
    const x = e.target.files && e.target.files[0]; if (!x) return;
    if (!TIPOS_OK.test(x.type)) return setEr((o) => ({ ...o, foto: "Use uma imagem JPG, PNG ou WebP." }));
    if (x.size > MAX) return setEr((o) => ({ ...o, foto: "Cada foto pode ter até 3 MB. Reduza a imagem e tente de novo." }));
    setEr((o) => ({ ...o, foto: "" })); fn({ file: x, url: URL.createObjectURL(x) });
  };
  const salvar = async (e) => {
    e.preventDefault(); if (ocupado) return;
    const x = {};
    if (f.nome.trim().length < 3) x.nome = "Informe o nome da camisa, por exemplo Brasil 1970.";
    if (!f.time.trim()) x.time = "Informe o time ou a seleção.";
    if (!(Number(f.p) > 0)) x.p = "Informe o preço.";
    if (f.o && Number(f.o) <= Number(f.p)) x.o = "O preço antigo precisa ser maior que o preço atual.";
    if (!f.tam.length) x.tam = "Escolha ao menos um tamanho.";
    if (f.tam.some((t) => f.q[t] === undefined || f.q[t] === "" || Number(f.q[t]) < 0 || !Number.isInteger(Number(f.q[t])))) x.est = "Informe quantas unidades há de cada tamanho (pode ser 0).";
    if (!fr) x.foto = "Envie ao menos a foto da frente.";
    setEr(x); setGeral(""); if (Object.keys(x).length) return;
    setOcupado(true);
    try {
      const imagens = [];
      for (const [nome, im] of [["frente", fr], ["costas", co]]) if (im) imagens.push((await apiAdm.midia(`${slug(f.nome)}-${nome}`, im.file)).url);
      const k = slug(f.time);
      const atributos = { f: f.f, r: f.r || undefined, cg: f.r || undefined, k, pa: f.f === "sel" ? f.time.trim() : undefined, t: "plain", c: ["#dddddd", "#111111", "#111111"], ov: f.f === "ovs", g: "Edição torcedor", cor: "Original", e: "até 5 dias úteis" };
      Object.keys(atributos).forEach((c) => atributos[c] === undefined && delete atributos[c]);
      const r = await apiAdm.post("/api/admin/produtos", { nome: f.nome.trim(), subtitulo: f.sub.trim(), preco: Number(f.p), preco_antigo: f.o ? Number(f.o) : null, selo: f.tag || null, tamanhos: f.tam, atributos, imagens, ativo: f.ativo, estoque_tam: Object.fromEntries(f.tam.map((t) => [t, Number(f.q[t])])) });
      onSalvo(`Camisa ${f.nome.trim()} cadastrada (código ${r.id}).`);
    } catch (e2) { setGeral(msgErro(e2)); falha(e2); setOcupado(false); }
  };
  const Er = ({ k }) => (er[k] ? <div className="msg msg--err" role="alert">{er[k]}</div> : null);
  return (
    <form className="adm__form" onSubmit={salvar} noValidate>
      <h3>Cadastrar camisa</h3>
      <div className="adm__g2">
        <label className="field"><span>Nome da camisa</span><input value={f.nome} onChange={(e) => set("nome", e.target.value)} placeholder="Ex.: Brasil 1970" autoComplete="off" /><Er k="nome" /></label>
        <label className="field"><span>Time ou seleção</span><input value={f.time} onChange={(e) => set("time", e.target.value)} placeholder="Ex.: Brasil" autoComplete="off" /><Er k="time" /></label>
      </div>
      <label className="field"><span>Descrição curta</span><input value={f.sub} onChange={(e) => set("sub", e.target.value)} placeholder="Ex.: Tri no México, camisa amarela canarinho" autoComplete="off" maxLength={120} /></label>
      <div className="adm__g3">
        <label className="field"><span>Categoria</span><select value={f.f} onChange={(e) => set("f", e.target.value)}>{CATS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="field"><span>Região</span><select value={f.r} onChange={(e) => set("r", e.target.value)}><option value="sul">Sul-americano</option><option value="eur">Europeu</option><option value="">Outra</option></select></label>
        <label className="field"><span>Etiqueta</span><select value={f.tag} onChange={(e) => set("tag", e.target.value)}><option value="">Nenhuma</option><option>Novo</option><option>Mais vendida</option><option>Clássico</option></select></label>
      </div>
      <div className="adm__g3">
        <label className="field"><span>Preço (R$)</span><input type="number" min="0" step="0.01" value={f.p} onChange={(e) => set("p", e.target.value)} /><Er k="p" /></label>
        <label className="field"><span>Preço antigo (opcional)</span><input type="number" min="0" step="0.01" value={f.o} onChange={(e) => set("o", e.target.value)} /><Er k="o" /></label>
        <div />
      </div>
      <fieldset className="adm__fs"><legend>Tamanhos à venda</legend>
        <div className="adm__tams">{TAMS.map((t) => <label key={t}><span>{t}</span><input type="checkbox" checked={f.tam.includes(t)} onChange={(e) => set("tam", e.target.checked ? TAMS.filter((z) => z === t || f.tam.includes(z)) : f.tam.filter((z) => z !== t))} aria-label={`Tamanho ${t}`} /></label>)}</div>
        <Er k="tam" />
      </fieldset>
      {f.tam.length > 0 && <fieldset className="adm__fs"><legend>Estoque por tamanho (unidades)</legend>
        <div className="adm__tams">{TAMS.filter((t) => f.tam.includes(t)).map((t) => <label key={t}><span>{t}</span><input type="number" min="0" step="1" value={f.q[t] ?? ""} onChange={(e) => setF((o) => ({ ...o, q: { ...o.q, [t]: e.target.value } }))} aria-label={`Estoque do tamanho ${t}`} /></label>)}</div>
        <div className="adm__tot">Total: {f.tam.reduce((a, t) => a + (Number(f.q[t]) || 0), 0)} unidades</div>
        <Er k="est" />
      </fieldset>}
      <fieldset className="adm__fs"><legend>Fotos (JPG, PNG ou WebP, até 3 MB cada)</legend>
        <div className="adm__fotos">
          <label className="adm__up">{fr ? <img src={fr.url} alt="Foto da frente" /> : <span>Frente</span>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={foto(setFr)} /></label>
          <label className="adm__up">{co ? <img src={co.url} alt="Foto das costas" /> : <span>Costas<br /><small>Aparece no botão &ldquo;Ver costas&rdquo;</small></span>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={foto(setCo)} /></label>
        </div>
        <Er k="foto" />
      </fieldset>
      <label className="adm__chk"><input type="checkbox" checked={f.ativo} onChange={(e) => set("ativo", e.target.checked)} /> Mostrar na loja assim que salvar</label>
      {geral && <div className="msg msg--err" role="alert">{geral}</div>}
      <div className="adm__ac"><button className="btn" disabled={ocupado}>{ocupado ? "Salvando…" : "Salvar camisa"}</button><button type="button" className="btn btn--light" onClick={onCancelar} disabled={ocupado}>Cancelar</button></div>
    </form>
  );
}

function Produtos({ falha }) {
  const [lista, setLista] = useState(null), [ed, setEd] = useState({}), [novo, setNovo] = useState(false), [ok, setOk] = useState(""), [er, setEr] = useState(""), [oc, setOc] = useState("");
  const carregar = useCallback(() => apiAdm.get("/api/admin/produtos").then((l) => { setLista(l); setEd({}); }).catch((e) => { setEr(msgErro(e)); falha(e); }), [falha]);
  useEffect(() => { carregar(); }, [carregar]);
  const mud = (id, k, v) => { setEd((o) => ({ ...o, [id]: { ...(o[id] || {}), [k]: v } })); setOk(""); };
  const mudTam = (x, t, v) => setEd((o) => ({ ...o, [x.id]: { ...(o[x.id] || {}), tam: { ...((o[x.id] || {}).tam || {}), [t]: v } } }));
  const tamDe = (x) => (x.tamanhos || []).map(String);
  const qtdDe = (x, t) => { const m = (ed[x.id] || {}).tam; return m && t in m ? m[t] : (x.por_tam || {})[t] ?? 0; };
  const total = (x) => tamDe(x).reduce((a, t) => a + (Number(qtdDe(x, t)) || 0), 0);
  const salvar = async (x) => {
    const m = ed[x.id]; if (!m || oc) return;
    if (m.tam && Object.values(m.tam).some((v) => v === "" || Number(v) < 0 || !Number.isInteger(Number(v)))) return setEr("As quantidades precisam ser números inteiros, de 0 para cima.");
    setOc(String(x.id)); setEr(""); setOk("");
    try {
      const prod = {}; if ("preco" in m) prod.preco = Number(m.preco); if ("ativo" in m) prod.ativo = !!m.ativo;
      if (Object.keys(prod).length) await apiAdm.put("/api/admin/produtos/" + x.id, prod);
      if (m.tam) await apiAdm.put("/api/admin/estoque/" + x.id, { tamanhos: Object.fromEntries(Object.entries(m.tam).map(([t, v]) => [t, Number(v)])) });
      setOk(`Camisa ${x.nome} atualizada.`); await carregar();
    } catch (e) { setEr(msgErro(e)); falha(e); }
    setOc("");
  };
  if (novo) return <Cadastro falha={falha} onCancelar={() => setNovo(false)} onSalvo={(t) => { setNovo(false); setOk(t); carregar(); }} />;
  return (
    <div>
      <div className="adm__bar"><button className="btn btn--sm" onClick={() => setNovo(true)}>+ Cadastrar camisa</button>{ok && <span role="status">{ok}</span>}</div>
      {er && <div className="msg msg--err" role="alert" style={{ marginBottom: 12 }}>{er}</div>}
      <div className="adm__tb"><table><thead><tr><th>Camisa</th><th>Preço (R$)</th><th>Estoque por tamanho</th><th>Na loja</th><th></th></tr></thead>
        <tbody>{(lista || []).map((x) => { const m = ed[x.id] || {}, sujo = Object.keys(m).length > 0, tot = total(x);
          return <tr key={x.id}><td><b>{x.nome}</b></td>
            <td><input className="adm__n" type="number" min="0" step="0.01" value={"preco" in m ? m.preco : x.preco} onChange={(e) => mud(x.id, "preco", e.target.value)} aria-label={`Preço de ${x.nome}`} /></td>
            <td><div className="adm__tq">{tamDe(x).map((t) => <label key={t} className={Number(qtdDe(x, t)) === 0 ? "zero" : ""}><span>{t}</span><input type="number" min="0" step="1" value={qtdDe(x, t)} onChange={(e) => mudTam(x, t, e.target.value)} aria-label={`Estoque ${x.nome}, tamanho ${t}`} /></label>)}</div>
              <div className="adm__tot">Total: {tot} un.{tot === 0 && " · esgotada"}{tot > 0 && tot <= 3 && " · pouco estoque"}</div></td>
            <td><input type="checkbox" checked={"ativo" in m ? !!m.ativo : !!x.ativo} onChange={(e) => mud(x.id, "ativo", e.target.checked)} aria-label={`Mostrar ${x.nome} na loja`} /></td>
            <td>{sujo && <button className="btn btn--sm" disabled={!!oc} onClick={() => salvar(x)}>{oc === String(x.id) ? "Salvando…" : "Salvar"}</button>}</td></tr>; })}
          {!lista && <tr><td colSpan="5">Carregando…</td></tr>}</tbody></table></div>
    </div>
  );
}

/* ───────── cupons ───────── */
const C0 = { code: "", nome: "", tipo: "pct", valor: "", minimo: "", ate: "", limite: "" };
function Cupons({ falha }) {
  const [l, setL] = useState(null), [n, setN] = useState(C0), [er, setEr] = useState(""), [ok, setOk] = useState(""), [oc, setOc] = useState(false), [exc, setExc] = useState("");
  const carregar = useCallback(() => apiAdm.get("/api/admin/cupons").then(setL).catch((e) => { setEr(msgErro(e)); falha(e); }), [falha]);
  useEffect(() => { carregar(); }, [carregar]);
  const criar = async (e) => {
    e.preventDefault(); if (oc) return; setEr(""); setOk("");
    const code = n.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return setEr("Código: 3 a 20 letras, números, - ou _, sem espaço.");
    if (!n.nome.trim()) return setEr("Dê um nome ao cupom, só para você se organizar.");
    if (n.tipo !== "fr" && !(Number(n.valor) > 0)) return setEr("Informe o valor do desconto.");
    if (n.tipo === "pct" && Number(n.valor) > 100) return setEr("A porcentagem não pode passar de 100.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(n.ate)) return setEr("Informe até que dia o cupom vale.");
    setOc(true);
    try {
      await apiAdm.post("/api/admin/cupons", { code, nome: n.nome.trim(), tipo: n.tipo, valor: n.tipo === "fr" ? 0 : Number(n.valor), minimo: Number(n.minimo) || 0, ate: n.ate, limite_usos: n.limite ? Number(n.limite) : null, ativo: true });
      setN(C0); setOk(`Cupom ${code} criado.`); carregar();
    } catch (e2) { setEr(msgErro(e2)); falha(e2); }
    setOc(false);
  };
  const ativar = async (c, v) => { setEr(""); try { await apiAdm.put("/api/admin/cupons/" + c.code, { nome: c.nome, tipo: c.tipo, valor: c.valor, minimo: c.minimo, ate: String(c.ate).slice(0, 10), limite_usos: c.limite_usos, ativo: v }); carregar(); } catch (e) { setEr(msgErro(e)); falha(e); } };
  const excluir = async (c) => { setEr(""); try { await apiAdm.del("/api/admin/cupons/" + c.code); setExc(""); setOk(`Cupom ${c.code} excluído.`); carregar(); } catch (e) { setEr(msgErro(e)); falha(e); } };
  const desc = (c) => (c.tipo === "pct" ? Number(c.valor) + "%" : c.tipo === "fr" ? "Frete grátis" : brl(c.valor));
  return (
    <div className="adm__2c">
      <div>
        {ok && <p role="status">{ok}</p>}
        <div className="adm__tb"><table><thead><tr><th>Código</th><th>Desconto</th><th>Vale até</th><th>Usos</th><th>Ativo</th><th></th></tr></thead>
          <tbody>{(l || []).map((c) => <tr key={c.code}><td><b>{c.code}</b><br /><small style={{ color: "var(--ink3)" }}>{c.nome}</small></td><td>{desc(c)}{Number(c.minimo) > 0 && <><br /><small style={{ color: "var(--ink3)" }}>a partir de {brl(c.minimo)}</small></>}</td><td>{String(c.ate).slice(0, 10).split("-").reverse().join("/")}</td><td>{c.usos}{c.limite_usos ? ` / ${c.limite_usos}` : ""}</td>
            <td><input type="checkbox" checked={!!c.ativo} onChange={(e) => ativar(c, e.target.checked)} aria-label={`Ativar ${c.code}`} /></td>
            <td>{exc === c.code ? <><button className="btn btn--sm" onClick={() => excluir(c)}>Excluir</button> <button className="link" onClick={() => setExc("")}>Voltar</button></> : <button className="link" onClick={() => setExc(c.code)}>Excluir</button>}</td></tr>)}
            {l && !l.length && <tr><td colSpan="6">Nenhum cupom criado.</td></tr>}{!l && <tr><td colSpan="6">Carregando…</td></tr>}</tbody></table></div>
      </div>
      <form className="adm__det" onSubmit={criar} noValidate>
        <h3>Novo cupom</h3>
        <label className="field"><span>Código</span><input value={n.code} onChange={(e) => setN({ ...n, code: e.target.value })} autoComplete="off" spellCheck={false} /></label>
        <label className="field"><span>Nome (só para você)</span><input value={n.nome} onChange={(e) => setN({ ...n, nome: e.target.value })} autoComplete="off" /></label>
        <label className="field"><span>Tipo</span><select value={n.tipo} onChange={(e) => setN({ ...n, tipo: e.target.value })}><option value="pct">Porcentagem</option><option value="fix">Valor fixo (R$)</option><option value="fr">Frete grátis</option></select></label>
        {n.tipo !== "fr" && <label className="field"><span>Valor</span><input type="number" min="0" step="0.01" value={n.valor} onChange={(e) => setN({ ...n, valor: e.target.value })} /></label>}
        <label className="field"><span>Pedido mínimo (R$, opcional)</span><input type="number" min="0" step="0.01" value={n.minimo} onChange={(e) => setN({ ...n, minimo: e.target.value })} /></label>
        <label className="field"><span>Vale até</span><input type="date" value={n.ate} onChange={(e) => setN({ ...n, ate: e.target.value })} /></label>
        <label className="field"><span>Limite de usos (opcional)</span><input type="number" min="1" step="1" value={n.limite} onChange={(e) => setN({ ...n, limite: e.target.value })} /></label>
        {er && <div className="msg msg--err" role="alert">{er}</div>}
        <button className="btn btn--sm" disabled={oc}>{oc ? "Criando…" : "Criar cupom"}</button>
      </form>
    </div>
  );
}

/* ───────── painel ───────── */
export default function Admin() {
  const [est, setEst] = useState("verificando"), [aba, setAba] = useState("geral");
  useEffect(() => { if (temAcessoAdm()) { setEst("dentro"); return; } let vivo = true; renovarAdm().then((ok) => vivo && setEst(ok ? "dentro" : "fora")); return () => { vivo = false; }; }, []);
  const sair = useCallback(async () => { try { await apiAdm.post("/api/auth/sair?tipo=admin", null, { auth: false }); } catch (e) {} setAcessoAdm(null); setEst("fora"); }, []);
  const falha = useCallback((e) => { if (e && e.status === 401) { setAcessoAdm(null); setEst("fora"); } }, []);
  useEffect(() => { if (est === "dentro") { const t = setInterval(() => { renovarAdm().then((ok) => !ok && setEst("fora")); }, 10 * 60 * 1000); return () => clearInterval(t); } }, [est]);
  const ABAS = useMemo(() => [["geral", "Visão geral"], ["pedidos", "Pedidos"], ["produtos", "Camisas e estoque"], ["cupons", "Cupons"]], []);
  if (est === "verificando") return <div className="wrap page"><p style={{ color: "var(--ink3)" }}>Carregando…</p></div>;
  if (est === "fora") return <Login entrou={() => { setAba("geral"); setEst("dentro"); }} />;
  return (
    <div className="wrap page adm">
      <div className="page__h" style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 12, flexWrap: "wrap" }}><h1>Painel da loja</h1><div><Link className="link" to="/">Ver loja</Link> · <button className="link" onClick={sair}>Sair</button></div></div>
      {PREVIA && <div className="adm__dica" style={{ marginBottom: 18 }}>Prévia com dados de exemplo. Nada aqui altera a loja de verdade.</div>}
      <div className="tabs" role="tablist">{ABAS.map(([k, l]) => <button key={k} role="tab" aria-selected={aba === k} className="chip" aria-pressed={aba === k} onClick={() => setAba(k)}>{l}</button>)}</div>
      <div style={{ marginTop: 18 }}>
        {aba === "geral" && <Geral ir={setAba} />}
        {aba === "pedidos" && <Pedidos falha={falha} />}
        {aba === "produtos" && <Produtos falha={falha} />}
        {aba === "cupons" && <Cupons falha={falha} />}
      </div>
    </div>
  );
}
