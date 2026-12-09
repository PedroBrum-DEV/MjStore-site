import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Confirmar, { IconeSair } from "../components/Confirmar.jsx";
import { travarRolagem } from "../trava.js";
import qrcode from "qrcode-generator";
import { CampoSenha } from "../components/Olho.jsx";
import { apiAdm, setAcessoAdm, renovarAdm, temAcessoAdm, tokenAdm, urlMidia } from "../api.js";
import { PREVIA, OFERTAS_URL, EXTRAS_URL, EMPRESA } from "../config.js";
import { brl, dataHora } from "../ui.js";
import { recortarCamisa, semRecorte } from "../recorte.js";

// PAINEL DA LOJA. Fala com as rotas /api/admin/* da API. O token fica só na memória; o de renovação é cookie HttpOnly.
const ST = [["aguardando", "Aguardando Pix"], ["pago", "Pago"], ["separado", "Separado"], ["enviado", "Enviado"], ["entregue", "Entregue"], ["cancelado", "Cancelado"]];
const stTxt = (s) => (ST.find((x) => x[0] === s) || [])[1] || s;
const msgErro = (e) => (e && e.message) || "Não foi possível concluir. Tente de novo.";
const qrSvg = (txt) => { try { const q = qrcode(0, "M"); q.addData(txt); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { return ""; } };
const slug = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/* ───────── entrada: senha → código do autenticador ───────── */
function Login({ entrou, pend, voltar }) {
  const [f, setF] = useState({ email: "", senha: "", codigo: "" }), [er, setEr] = useState(""), [etapa, setEtapa] = useState(pend ? (pend.etapa === "cadastrar_autenticador" ? "cadastrar" : "codigo") : "senha"), [mfa, setMfa] = useState(pend ? pend.token : null), [seg, setSeg] = useState(null), [rec, setRec] = useState(null), [ocupado, setOcupado] = useState(false);
  const s = (k) => (ev) => setF({ ...f, [k]: ev.target.value });
  const tk = { token: mfa };
  useEffect(() => { if (pend && pend.etapa === "cadastrar_autenticador") apiAdm.post("/api/admin/totp/iniciar", null, { token: pend.token }).then(setSeg).catch((e) => setEr(msgErro(e))); }, []);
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
    <div className="ad ad--login"><div className="ad__lg">
      <div className="ad__logo"><i>MJ</i>STORE</div><h1>Acesso da equipe</h1><p>Entre com o seu e-mail e a senha.</p>
      <form onSubmit={enviar} className="ad__lgf" noValidate>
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
        {etapa !== "senha" && etapa !== "recuperacao" && <button type="button" className="link" onClick={() => { if (pend) return voltar(); setEtapa("senha"); setEr(""); setF({ ...f, codigo: "" }); }}>Voltar</button>}
      </form>
      {PREVIA && <div className="adm__dica"><b>Acesso de teste (só nesta prévia)</b><br />E-mail: admin@mjstore.test<br />Senha: Admin@teste2026</div>}
    </div></div>
  );
}

/* ───────── ícones ───────── */
const Ic = ({ d, ...r }) => <svg viewBox="0 0 24 24" aria-hidden="true" {...r}>{[].concat(d).map((x, i) => <path key={i} d={x} />)}</svg>;
const ICO = {
  geral: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6v-9h-6v9Zm0-16v5h6V4h-6Z",
  pedidos: ["M6 3h12l2 5v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8l2-5Z", "M4 8h16", "M9 12a3 3 0 0 0 6 0"],
  produtos: "M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0Z",
  cupons: ["M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v3Z", "M14 5v2m0 3v2m0 3v2"],
  recompensas: ["M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21l1.4-7L2 9.3l7-.8z"],
  pix: ["M12 3 4 8v5c0 4 3.4 7 8 8 4.6-1 8-4 8-8V8l-8-5Z", "m9 12 2.2 2.2L15.5 10"],
  relogio: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5l3 2"],
  caixa: ["M3 8l9-5 9 5v8l-9 5-9-5V8Z", "M3 8l9 5 9-5", "M12 13v8"],
  dinheiro: ["M12 3v18", "M16 7.5c0-1.7-1.8-3-4-3s-4 1.2-4 3 1.6 2.6 4 3 4 1.2 4 3-1.8 3-4 3-4-1.3-4-3"],
  busca: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z", "m20 20-3.5-3.5"],
  vendas: ["M4 20V10M10 20V4M16 20v-7M22 20H2"],
  avaliacoes: ["m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3Z"],
  etiqueta: ["M3 7h18v13H3zM7 3h10v4H7zM7 12h6M7 16h10"],
  ferramentas: ["M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.400-.6-.6-2.4 2.600-2.6Z"],
  sair: ["M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3", "M10 17l-5-5 5-5M5 12h11"],
  loja: ["M3 9l1.5-5h15L21 9", "M4 9v11h16V9", "M3 9h18a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0"],
  mais: ["M4 6h16M4 12h16M4 18h16"],
  ofertas: ["M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z", "M7.5 7.5h.01"],
};
const Esq = ({ n = 4 }) => <div className="ad__skw" aria-busy="true" aria-label="Carregando">{Array.from({ length: n }, (_, i) => <div key={i} className="ad__sk" style={{ width: `${92 - i * 11}%` }} />)}</div>;

/* ───────── visão geral ───────── */
function Geral({ ir, r, er }) {
  if (er) return <div className="msg msg--err" role="alert">{er}</div>;
  if (!r) return <><div className="adm__kpi">{[0, 1, 2, 3].map((i) => <div key={i}><div className="ad__sk" style={{ width: "50%" }} /><div className="ad__sk" style={{ width: "36%", height: 30 }} /><div className="ad__sk" style={{ width: "70%" }} /></div>)}</div></>;
  const n = (s) => ((r.pedidos_por_status || []).find((x) => x.status === s) || {}).qtd || 0, a = r.atencao || {}, v = r.vendas || {};
  const mv = r.mais_vendidos || [], max = Math.max(1, ...mv.map((x) => Number(x.qtd) || 0));
  const kpis = [
    ["pix", "Pix para conferir", a.pix_para_conferir || 0, "cliente avisou que pagou", (a.pix_para_conferir || 0) > 0],
    ["relogio", "Aguardando pagamento", n("aguardando"), "pedidos em aberto", false],
    ["caixa", "A separar e enviar", n("pago") + n("separado"), "pedidos pagos", false],
    ["dinheiro", `Vendas em ${r.periodo_dias} dias`, brl(v.receita), `${v.pedidos || 0} pedidos · ticket ${brl(v.ticket_medio)}`, false],
  ];
  return (
    <div className="ad__stack">
      <div className="adm__kpi">
        {kpis.map(([ic, t, n1, h, hot]) => <div key={t} className={hot ? "hot" : ""}><span className="ad__ico"><Ic d={ICO[ic]} /></span><span>{t}</span><b>{n1}</b><small>{h}</small>{hot && <button className="btn btn--sm btn--light" onClick={() => ir("pedidos")}>Conferir agora</button>}</div>)}
      </div>
      {(a.conflitos_de_estoque > 0 || a.emails_com_falha > 0) && <div className="msg msg--err" role="alert">{a.conflitos_de_estoque > 0 && <>Há {a.conflitos_de_estoque} pedido(s) pago(s) com falta de estoque. </>}{a.emails_com_falha > 0 && <>Há {a.emails_com_falha} e-mail(s) que não foram enviados.</>}</div>}
      <div className="adm__2c">
        <section className="ad__card"><h2>Mais vendidas</h2>
          {mv.length ? <ol className="ad__rank">{mv.map((x, i) => <li key={x.produto}><span className="ad__pos">{i + 1}</span><div><b>{x.nome}</b><i style={{ "--w": `${Math.max(6, (Number(x.qtd) / max) * 100)}%` }} /></div><span className="ad__un">{x.qtd} un.<small>{brl(x.receita)}</small></span></li>)}</ol> : <p className="ad__vazio">Ainda sem vendas no período.</p>}
        </section>
        <section className="ad__card"><h2>Estoque baixo</h2>
          {(r.estoque_baixo || []).length ? <ul className="ad__low">{r.estoque_baixo.map((x) => <li key={x.id}><span>{x.nome}</span><b className={Number(x.qtd) === 0 ? "zero" : ""}>{Number(x.qtd) === 0 ? "esgotada" : x.qtd + " un."}</b></li>)}</ul> : <p className="ad__vazio">Nenhuma camisa com pouco estoque.</p>}
        </section>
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
  const fechar = () => { setSel(null); setD(null); setEr(""); };
  useEffect(() => { if (!sel) return; const k = (e) => e.key === "Escape" && fechar(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [sel]);
  return (
    <div>
      <div className="ad__tools">
        <label className="ad__busca"><Ic d={ICO.busca} /><input value={bu} onChange={(e) => setBu(e.target.value)} spellCheck={false} autoComplete="off" placeholder="Buscar por número, nome ou e-mail" aria-label="Buscar pedidos" /></label>
        <div className="opts"><button className="chip" aria-pressed={!fl} onClick={() => setFl("")}>Todos</button>{ST.map(([k, l]) => <button key={k} className="chip" aria-pressed={fl === k} onClick={() => setFl(k)}>{l}</button>)}</div>
      </div>
      {er && !d && !sel && <div className="msg msg--err" role="alert">{er}</div>}
      {!lista ? <section className="ad__card"><Esq n={5} /></section> : <section className="ad__card ad__card--t"><div className="adm__tb"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Data</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>{(lista || []).map((x) => <tr key={x.id} className={sel === x.id ? "on" : ""} onClick={() => abrir(x.id)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && abrir(x.id)}>
            <td><b>{x.id}</b>{x.pix_informado && x.status === "aguardando" && <span className="adm__st adm__st--aguardando" style={{ marginLeft: 8 }}>Pix avisado</span>}</td><td>{x.cliente}</td><td>{dataHora(x.criado)}</td><td>{brl(x.total)}</td><td><span className={"adm__st adm__st--" + x.status}>{stTxt(x.status)}</span></td></tr>)}
            {lista && !lista.length && <tr><td colSpan="5">Nenhum pedido encontrado.</td></tr>}</tbody></table></div></section>}
      {sel && <div className="ad__ov" onClick={fechar}>
        <aside className="ad__dr adm__det" role="dialog" aria-modal="true" aria-label="Detalhes do pedido" aria-live="polite" onClick={(e) => e.stopPropagation()}>
          <button className="ad__x" onClick={fechar} aria-label="Fechar detalhes">×</button>
          {!d ? <p>{er ? <span className="msg msg--err">{er}</span> : "<Esq n={5} />"}</p> : <>
          <h3>{d.id} <span className={"adm__st adm__st--" + d.status}>{stTxt(d.status)}</span></h3>
          {d.frete && (d.frete.id === "uber" || d.frete.id === "retirada") && <div className="msg msg--ok" role="note" style={{ margin: 0 }}>{d.frete.id === "uber" ? <><b>Uber Moto.</b> O cliente chama a corrida (coleta na loja) e manda motorista e placa pelo WhatsApp. Não precisa de rastreio.</> : <><b>Retirada na loja.</b> Marque como separado para o cliente receber o aviso de que está pronto.</>}</div>}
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
            {d.status === "separado" && d.frete && (d.frete.id === "uber" || d.frete.id === "retirada") ? <button className="btn btn--sm" disabled={ocupado} onClick={() => mudar(d.frete.id === "uber" ? "enviado" : "entregue")}>{d.frete.id === "uber" ? "Entregue ao motoboy" : "Cliente retirou"}</button>
            : d.status === "separado" && <div className="adm__rast"><input value={rast} onChange={(e) => setRast(e.target.value)} placeholder="Código de rastreio" aria-label="Código de rastreio" spellCheck={false} /><button className="btn btn--sm" disabled={ocupado || rast.trim().length < 8} onClick={() => mudar("enviado", { rastreio: rast })}>Marcar como enviado</button></div>}
            {d.status === "enviado" && <><button className="btn btn--sm" disabled={ocupado} onClick={() => mudar("entregue")}>Marcar como entregue</button></>}
            {["aguardando", "pago", "separado"].includes(d.status) && (canc ? <><button className="btn btn--sm" disabled={ocupado} onClick={() => mudar("cancelado")}>Sim, cancelar o pedido</button><button className="btn btn--sm btn--light" onClick={() => setCanc(false)}>Voltar</button></> : <button className="btn btn--sm btn--light" onClick={() => setCanc(true)}>Cancelar pedido</button>)}
          </div>
          {d.status === "enviado" && <div className="adm__rast"><input value={rast} onChange={(e) => setRast(e.target.value)} placeholder="Código de rastreio" aria-label="Código de rastreio" spellCheck={false} /><button className="btn btn--sm btn--light" disabled={ocupado || rast.trim().length < 8} onClick={salvarRast}>Salvar rastreio</button></div>}
          <div className="adm__extra">
            <button className="btn btn--sm btn--light" onClick={() => imprimirEtiqueta(d)}><Ic d={ICO.etiqueta} />Imprimir etiqueta</button>
            {cli && cli.tel && <a className="btn btn--sm btn--light adm__wa" target="_blank" rel="noopener noreferrer" href={linkWhats(d)}>Mensagem no WhatsApp</a>}
          </div>
          {ok && <div role="status" style={{ fontSize: 13 }}>{ok}</div>}{er && <div className="msg msg--err" role="alert">{er}</div>}
          {(d.historico || []).length > 0 && <details><summary>Histórico</summary><ul>{d.historico.map((h, k) => <li key={k}><span>{stTxt(h.status)}{h.por ? ` · ${h.por}` : ""}</span><b>{dataHora(h.quando)}</b></li>)}</ul></details>}
        </>}
        </aside>
      </div>}
    </div>
  );
}

/* ───────── camisas e estoque ───────── */
const CATS = [["sel", "Seleção"], ["clu", "Clube"], ["ret", "Retrô"]];
const TAMS = ["PP", "P", "M", "G", "GG", "G1", "XXL", "EGG", "XG"];
const F0 = { nome: "", sub: "", f: "sel", r: "sul", time: "", pais: "", p: "", o: "", tag: "", q: {}, tam: ["P", "M", "G", "GG", "G1"], ativo: true };
const TIPOS_OK = /^image\/(jpeg|png|webp)$/, MAX = 15 * 1024 * 1024;

function Cadastro({ onSalvo, onCancelar, falha }) {
  const [f, setF] = useState(F0), [er, setEr] = useState({}), [fr, setFr] = useState(null), [co, setCo] = useState(null), [ocupado, setOcupado] = useState(false), [geral, setGeral] = useState("");
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  // Ao escolher a foto, o próprio painel recorta a camisa (tira o fundo e apara) para ela ficar pendurada na arara como as outras.
  const foto = (fn, k) => async (e) => {
    const x = e.target.files && e.target.files[0]; e.target.value = ""; if (!x) return;
    if (!TIPOS_OK.test(x.type)) return setEr((o) => ({ ...o, foto: "Use uma imagem JPG, PNG ou WebP." }));
    if (x.size > MAX) return setEr((o) => ({ ...o, foto: "Cada foto pode ter até 15 MB." }));
    setEr((o) => ({ ...o, foto: "" })); fn({ proc: true, orig: x, url: URL.createObjectURL(x) });
    try { const r = await recortarCamisa(x, { nome: k }); fn({ ...r, orig: x }); }
    catch (er2) { fn(null); setEr((o) => ({ ...o, foto: er2.message || "Não foi possível abrir a imagem." })); }
  };
  const alternar = (im, fn, k) => async () => {
    if (!im || im.proc) return; fn({ ...im, proc: true });
    try { const r = im.recortada ? await semRecorte(im.orig, { nome: k }) : await recortarCamisa(im.orig, { nome: k }); fn({ ...r, orig: im.orig }); } catch (er2) { fn({ ...im, proc: false }); }
  };
  const Up = ({ im, fn, k, vazio, alt }) => <div className="adm__upw">
    <label className={"adm__up" + (im && im.recortada ? " adm__up--rec" : "")} aria-busy={!!(im && im.proc)}>{im ? <img src={im.url} alt={alt} /> : vazio}
      {im && im.proc && <span className="adm__upproc">Recortando a camisa…</span>}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={foto(fn, k)} disabled={!!(im && im.proc)} /></label>
    {im && !im.proc && <div className="adm__upinfo">
      <span>{im.recortada ? "Recortada para a arara" : "Sem recorte"}</span>
      <button type="button" className="adm__uplink" onClick={alternar(im, fn, k)}>{im.recortada ? "Usar foto original" : "Tentar recortar"}</button>
      {im.aviso && <small>{im.aviso}</small>}
    </div>}
  </div>;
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
    else if (fr.proc || (co && co.proc)) x.foto = "Espere o recorte da foto terminar.";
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
      <fieldset className="adm__fs"><legend>Fotos (JPG, PNG ou WebP). Fotografe a camisa esticada sobre um fundo liso: o painel tira o fundo e deixa pronta para a arara.</legend>
        <div className="adm__fotos">
          {Up({ im: fr, fn: setFr, k: "frente", alt: "Foto da frente", vazio: <span>Frente<br /><small>O fundo é retirado sozinho</small></span> })}
          {Up({ im: co, fn: setCo, k: "costas", alt: "Foto das costas", vazio: <span>Costas<br /><small>Aparece no botão &ldquo;Ver costas&rdquo;</small></span> })}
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
  const [q, setQ] = useState(""), [vis, setVis] = useState("");
  if (novo) return <Cadastro falha={falha} onCancelar={() => setNovo(false)} onSalvo={(t) => { setNovo(false); setOk(t); carregar(); }} />;
  const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const filtrada = (lista || []).filter((x) => (!q.trim() || norm(x.nome).includes(norm(q))) && (vis === "" || (vis === "esg" ? total(x) === 0 : vis === "pou" ? total(x) > 0 && total(x) <= 3 : !x.ativo)));
  return (
    <div>
      <div className="ad__tools">
        <label className="ad__busca"><Ic d={ICO.busca} /><input value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} autoComplete="off" placeholder="Buscar camisa" aria-label="Buscar camisa" /></label>
        <div className="opts">{[["", "Todas"], ["esg", "Esgotadas"], ["pou", "Pouco estoque"], ["ocu", "Ocultas"]].map(([k, l]) => <button key={k} className="chip" aria-pressed={vis === k} onClick={() => setVis(k)}>{l}</button>)}</div>
        <button className="btn btn--sm ad__novo" onClick={() => setNovo(true)}>+ Cadastrar camisa</button>
      </div>
      {ok && <div className="ad__ok" role="status">{ok}</div>}
      {er && <div className="msg msg--err" role="alert" style={{ marginBottom: 12 }}>{er}</div>}
      {!lista ? <section className="ad__card"><Esq n={5} /></section> : <div className="ad__plist">
        {filtrada.map((x) => { const m = ed[x.id] || {}, sujo = Object.keys(m).length > 0, tot = total(x), img = urlMidia((x.imagens || [])[0]);
          return <article key={x.id} className={"ad__p" + (sujo ? " sujo" : "") + (!("ativo" in m ? m.ativo : x.ativo) ? " off" : "")}>
            <div className="ad__pt"><Ic d={ICO.produtos} />{img ? <img src={img} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : null}</div>
            <div className="ad__pm"><b>{x.nome}</b><span className={"ad__tot" + (tot === 0 ? " zero" : tot <= 3 ? " pouco" : "")}>{tot === 0 ? "Esgotada" : `${tot} un. no total${tot <= 3 ? " · pouco estoque" : ""}`}</span></div>
            <label className="ad__preco"><span>Preço (R$)</span><input className="adm__n" type="number" min="0" step="0.01" value={"preco" in m ? m.preco : x.preco} onChange={(e) => mud(x.id, "preco", e.target.value)} aria-label={`Preço de ${x.nome}`} /></label>
            <div className="adm__tq">{tamDe(x).map((t) => <label key={t} className={Number(qtdDe(x, t)) === 0 ? "zero" : ""}><span>{t}</span><input type="number" min="0" step="1" value={qtdDe(x, t)} onChange={(e) => mudTam(x, t, e.target.value)} aria-label={`Estoque de ${x.nome} no tamanho ${t}`} /></label>)}</div>
            <label className="ad__sw" title="Mostrar na loja"><input type="checkbox" checked={"ativo" in m ? !!m.ativo : !!x.ativo} onChange={(e) => mud(x.id, "ativo", e.target.checked)} aria-label={`Mostrar ${x.nome} na loja`} /><i /><span>Na loja</span></label>
            <div className="ad__ps">{sujo && <button className="btn btn--sm" disabled={!!oc} onClick={() => salvar(x)}>{oc === String(x.id) ? "Salvando…" : "Salvar"}</button>}</div>
          </article>; })}
        {!filtrada.length && <p className="ad__vazio">Nenhuma camisa encontrada.</p>}
      </div>}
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

/* ───────── ofertas com prazo ───────── */
const DURACOES = [["6h", "6 horas", 6], ["12h", "12 horas", 12], ["24h", "24 horas", 24], ["3d", "3 dias", 72], ["7d", "7 dias", 168], ["outro", "Escolher data", 0]];
const paraLocal = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 16); };
async function chamarOfertas(metodo, corpo) {
  if (PREVIA) return { ativa: metodo === "POST", fim: corpo && corpo.fim, itens: corpo ? corpo.itens.map((x) => ({ produto: x.produto, preco_oferta: x.preco })) : [] };
  const ir = () => fetch(OFERTAS_URL, { method: metodo, headers: { "Content-Type": "application/json", Authorization: "Bearer " + (tokenAdm() || "") }, body: corpo ? JSON.stringify(corpo) : undefined });
  let r = await ir();
  if (r.status === 401 && (await renovarAdm())) r = await ir();
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && j.erro && j.erro.mensagem) || "Não foi possível salvar a oferta.");
  return j;
}
function Ofertas({ falha }) {
  const [lista, setLista] = useState(null), [atual, setAtual] = useState(null), [sel, setSel] = useState({}), [q, setQ] = useState("");
  const [pct, setPct] = useState("15"), [dur, setDur] = useState("24h"), [data, setData] = useState(() => paraLocal(new Date(Date.now() + 86400000)));
  const [ok, setOk] = useState(""), [er, setEr] = useState(""), [oc, setOc] = useState(false);
  const carregar = useCallback(async () => {
    try {
      const [l, o] = await Promise.all([apiAdm.get("/api/admin/produtos"), PREVIA ? Promise.resolve({ ativa: false }) : fetch(OFERTAS_URL, { cache: "no-store" }).then((r) => r.json())]);
      setLista(l); setAtual(o);
    } catch (e) { setEr(msgErro(e)); falha(e); }
  }, [falha]);
  useEffect(() => { carregar(); }, [carregar]);
  const nomeDe = (id) => ((lista || []).find((x) => x.id === id) || {}).nome || "Camisa " + id;
  const original = (x) => { const it = atual && atual.ativa && (atual.itens || []).find((i) => i.produto === x.id); return it ? Number(it.preco_original) : Number(x.preco); };
  const comPct = (x, p) => (Math.round(original(x) * (1 - (Number(p) || 0) / 100) * 100) / 100).toFixed(2);
  const marcar = (x) => setSel((s) => { const n = { ...s }; if (n[x.id] != null) delete n[x.id]; else n[x.id] = comPct(x, pct); return n; });
  const aplicarPct = () => setSel((s) => Object.fromEntries(Object.keys(s).map((id) => [id, comPct((lista || []).find((x) => String(x.id) === id), pct)])));
  const fimEscolhido = () => { const d = DURACOES.find((x) => x[0] === dur); return d && d[2] ? new Date(Date.now() + d[2] * 3600e3) : new Date(data); };
  const publicar = async () => {
    setEr(""); setOk("");
    const itens = Object.entries(sel).map(([id, preco]) => ({ produto: Number(id), preco: Number(preco) }));
    if (!itens.length) return setEr("Marque pelo menos uma camisa.");
    const ruim = itens.find((i) => { const x = lista.find((y) => y.id === i.produto); return !(i.preco > 0) || i.preco >= original(x); });
    if (ruim) return setEr(`O preço de oferta de ${nomeDe(ruim.produto)} precisa ser maior que zero e menor que ${brl(original(lista.find((y) => y.id === ruim.produto)))}.`);
    const fim = fimEscolhido();
    if (isNaN(fim.getTime()) || fim.getTime() < Date.now() + 5 * 60000) return setEr("Escolha um término pelo menos 5 minutos à frente.");
    if (atual && atual.ativa && !confirm("Já existe uma oferta ativa. Ela será substituída por esta. Continuar?")) return;
    setOc(true);
    try { const o = await chamarOfertas("POST", { itens, fim: fim.toISOString() }); setAtual(o); setSel({}); setOk(`Oferta publicada com ${itens.length} camisa${itens.length > 1 ? "s" : ""}, até ${dataHora(fim.toISOString())}.`); await carregar(); }
    catch (e) { setEr(msgErro(e)); }
    setOc(false);
  };
  const encerrar = async () => {
    if (!confirm("Encerrar a oferta agora? Os preços voltam ao normal na hora.")) return;
    setOc(true); setEr(""); setOk("");
    try { await chamarOfertas("DELETE"); setOk("Oferta encerrada. Os preços voltaram ao normal."); await carregar(); } catch (e) { setEr(msgErro(e)); }
    setOc(false);
  };
  const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const vis = (lista || []).filter((x) => x.ativo && (!q.trim() || norm(x.nome).includes(norm(q))));
  const nSel = Object.keys(sel).length;
  return (
    <div className="of">
      {ok && <div className="ad__ok" role="status">{ok}</div>}
      {er && <div className="msg msg--err" role="alert" style={{ marginBottom: 12 }}>{er}</div>}
      <section className="ad__card of__atual">
        <h2>Oferta ativa</h2>
        {!atual ? <Esq n={2} /> : atual.ativa ? <>
          <p className="of__fim"><Ic d={ICO.relogio} />Termina em <b>{dataHora(atual.fim)}</b></p>
          <ul className="of__lst">{(atual.itens || []).map((i) => <li key={i.produto}><span>{nomeDe(i.produto)}</span><s>{brl(i.preco_original)}</s><b>{brl(i.preco_oferta)}</b></li>)}</ul>
          <button className="btn btn--light btn--sm" onClick={encerrar} disabled={oc}>Encerrar oferta agora</button>
        </> : <p className="of__vazio">Nenhuma oferta ativa. A seção "Ofertas" não aparece na loja enquanto não houver uma.</p>}
      </section>

      <section className="ad__card">
        <h2>{atual && atual.ativa ? "Criar nova oferta (substitui a atual)" : "Criar oferta"}</h2>
        <div className="of__passo"><b>1</b><span>Escolha o desconto e marque as camisas. Você pode ajustar o preço de cada uma.</span></div>
        <div className="of__bar">
          <label className="of__pct"><span>Desconto</span><input type="number" min="1" max="90" value={pct} onChange={(e) => setPct(e.target.value)} aria-label="Desconto em porcentagem" /><i>%</i></label>
          <button className="btn btn--light btn--sm" onClick={aplicarPct} disabled={!nSel}>Aplicar nas marcadas</button>
          <label className="ad__busca"><Ic d={ICO.busca} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar camisa" aria-label="Buscar camisa" /></label>
        </div>
        {!lista ? <Esq n={5} /> : <div className="of__grid">
          {vis.map((x) => { const on = sel[x.id] != null, img = urlMidia((x.imagens || [])[0]), orig = original(x), v = Number(sel[x.id]);
            return <div key={x.id} className={"of__it" + (on ? " on" : "")}>
              <label className="of__ck"><input type="checkbox" checked={on} onChange={() => marcar(x)} aria-label={`Colocar ${x.nome} na oferta`} />{img ? <img src={img} alt="" loading="lazy" /> : null}<span><b>{x.nome}</b><small>Preço normal {brl(orig)}</small></span></label>
              {on && <label className="of__pr"><span>Oferta (R$)</span><input type="number" min="0" step="0.01" value={sel[x.id]} onChange={(e) => setSel((s) => ({ ...s, [x.id]: e.target.value }))} aria-label={`Preço de oferta de ${x.nome}`} />{v > 0 && v < orig && <em>-{Math.round((1 - v / orig) * 100)}%</em>}</label>}
            </div>; })}
        </div>}
        <div className="of__passo"><b>2</b><span>Quanto tempo a oferta vai durar?</span></div>
        <div className="opts">{DURACOES.map(([k, l]) => <button key={k} className="chip" aria-pressed={dur === k} onClick={() => setDur(k)}>{l}</button>)}</div>
        {dur === "outro" && <label className="of__data"><span>Termina em</span><input type="datetime-local" value={data} min={paraLocal(new Date())} onChange={(e) => setData(e.target.value)} /></label>}
        <p className="of__resumo">{nSel ? `${nSel} camisa${nSel > 1 ? "s" : ""} marcada${nSel > 1 ? "s" : ""}` : "Nenhuma camisa marcada"} · termina em {(() => { const f = fimEscolhido(); return isNaN(f.getTime()) ? "—" : dataHora(f.toISOString()); })()}</p>
        <p className="of__dica">Durante a oferta, a camisa aparece com o preço antigo riscado e o novo preço. Quando o prazo acaba, os preços voltam sozinhos ao normal.</p>
        <button className="btn" onClick={publicar} disabled={oc || !nSel}>{oc ? "Salvando…" : "Publicar oferta"}</button>
      </section>
    </div>
  );
}

/* ───────── etiqueta de envio e mensagem pronta ───────── */
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function imprimirEtiqueta(d) {
  const e = d.endereco || {}, c = d.cliente || {}, cep = String(e.cep || "").replace(/(\d{5})(\d{3})/, "$1-$2");
  const itens = (d.itens || []).map((i) => `${i.qtd}× ${esc(i.nome)} (${esc(i.tamanho)})`).join("<br>");
  const w = window.open("", "_blank", "width=480,height=720");
  if (!w) { alert("Libere as janelas pop-up deste site para imprimir a etiqueta."); return; }
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Etiqueta ${esc(d.id)}</title><style>
    @page{size:100mm 150mm;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#000}
    .et{width:100mm;height:150mm;padding:7mm;display:flex;flex-direction:column;gap:4mm;border:1px dashed #999}
    .h{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #000;padding-bottom:3mm}.h b{font-size:20px;letter-spacing:-.5px}.h span{font-size:12px}
    h3{margin:0 0 1.5mm;font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#444}.dest{font-size:15px;line-height:1.35}.dest b{font-size:18px}
    .cep{font-size:26px;font-weight:bold;letter-spacing:2px;margin-top:2mm}.rem{font-size:11px;line-height:1.35;border-top:1px solid #000;padding-top:3mm}
    .itens{font-size:10.5px;line-height:1.35;border-top:1px solid #000;padding-top:3mm;margin-top:auto}.ped{font-size:13px;font-weight:bold}
    @media print{.et{border:0}.np{display:none}}.np{margin:10px;font:14px Arial}
  </style></head><body>
    <div class="np"><button onclick="print()">Imprimir</button> · Tamanho 10 × 15 cm (ou imprima numa folha A4 e recorte)</div>
    <div class="et">
      <div class="h"><b>MjStore</b><span class="ped">Pedido ${esc(d.id)}</span></div>
      <div><h3>Destinatário</h3><div class="dest"><b>${esc(c.nome)}</b><br>${esc(e.rua)}, ${esc(e.numero)}${e.comp ? " - " + esc(e.comp) : ""}<br>${esc(e.bairro)}<br>${esc(e.cidade)} / ${esc(e.uf)}${c.tel ? "<br>Tel.: " + esc(c.tel) : ""}</div><div class="cep">CEP ${esc(cep)}</div></div>
      <div class="rem"><h3>Remetente</h3>${esc(EMPRESA.razao || EMPRESA.fantasia)}${EMPRESA.endereco ? "<br>" + esc(EMPRESA.endereco) : ""}<br>WhatsApp ${esc(EMPRESA.whats)}</div>
      <div class="itens"><h3>Conteúdo</h3>${itens}</div>
    </div>
    <script>setTimeout(function(){print()},400)</script></body></html>`);
  w.document.close();
}
function linkWhats(d) {
  const c = d.cliente || {}, tel = String(c.tel || "").replace(/\D/g, "").replace(/^55/, ""), nome = String(c.nome || "").split(" ")[0];
  const url = `https://mjstore-site.vercel.app/pedido/${encodeURIComponent(d.id)}`;
  const t = {
    aguardando: `Olá, ${nome}! Aqui é da MjStore. Recebemos o seu pedido ${d.id} (${brl(d.total)}). O link de pagamento (Pix ou cartão em até 12x) está na página do pedido. Assim que o pagamento for aprovado, o pedido é confirmado sozinho e já separamos a sua camisa. ⚽`,
    pago: `Olá, ${nome}! Seu pagamento do pedido ${d.id} foi confirmado ✅. Já estamos separando a sua camisa. Acompanhe aqui: ${url}`,
    separado: `Olá, ${nome}! Seu pedido ${d.id} está separado e embalado 📦. Em breve vai para os Correios.`,
    enviado: `Olá, ${nome}! Seu pedido ${d.id} foi enviado 🚚.${d.rastreio ? ` Código de rastreio: ${d.rastreio}.` : ""} Acompanhe: ${url}`,
    entregue: `Olá, ${nome}! Vimos que seu pedido ${d.id} foi entregue. Esperamos que tenha gostado! Se puder, deixe sua avaliação com foto na página da camisa. Obrigado pela compra! 💚`,
    cancelado: `Olá, ${nome}! O pedido ${d.id} foi cancelado por falta de pagamento. Se ainda quiser a camisa, é só fazer um novo pedido no site ou falar com a gente por aqui.`,
  }[d.status] || `Olá, ${nome}! Sobre o seu pedido ${d.id} na MjStore:`;
  return `https://wa.me/55${tel}?text=${encodeURIComponent(t)}`;
}

/* ───────── vendas (relatório) ───────── */
async function chamarExtras(rota, opts = {}) {
  if (PREVIA) { const r = rota.split("?")[0]; return r === "/admin/relatorio" ? relatorioExemplo() : r === "/admin/config" ? { email_dono: "" } : r === "/admin/jogos" ? { jogos: [] } : r === "/admin/historias" ? { historias: [] } : r === "/admin/premios" ? { premios: PREMIOS_EX } : { avaliacoes: [], ok: true }; }
  const ir = () => fetch(EXTRAS_URL + rota, { ...opts, headers: { "Content-Type": "application/json", Authorization: "Bearer " + (tokenAdm() || ""), ...(opts.headers || {}) } });
  let r = await ir();
  if (r.status === 401 && (await renovarAdm())) r = await ir();
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && j.erro && j.erro.mensagem) || "Não foi possível carregar.");
  return j;
}
function relatorioExemplo() {
  const hoje = new Date(); const por_dia = Array.from({ length: 30 }, (_, i) => { const d = new Date(hoje); d.setDate(d.getDate() - 29 + i); const n = Math.max(0, Math.round(3 + 3 * Math.sin(i / 3) + (i % 7 === 5 ? 4 : 0))); return { dia: d.toISOString().slice(0, 10), pedidos: n, receita: n * 224.91 }; });
  return { por_dia, totais: { receita: por_dia.reduce((a, x) => a + x.receita, 0), pedidos: por_dia.reduce((a, x) => a + x.pedidos, 0), pecas: 140 }, tamanhos: [{ tamanho: "M", qtd: 52 }, { tamanho: "G", qtd: 44 }, { tamanho: "GG", qtd: 25 }, { tamanho: "P", qtd: 19 }], categorias: [{ f: "clu", qtd: 90 }, { f: "sel", qtd: 50 }], semana: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ dow: d, pedidos: [8, 12, 14, 13, 15, 22, 18][d] })), cancelados: 3, avisos_estoque: 4, avaliacoes_pendentes: 2 };
}
const DOW = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
function Vendas({ falha }) {
  const [dias, setDias] = useState(30), [r, setR] = useState(null), [er, setEr] = useState(""), [hov, setHov] = useState(-1);
  useEffect(() => { setR(null); setEr(""); chamarExtras(`/admin/relatorio?dias=${dias}`).then(setR).catch((e) => { setEr(msgErro(e)); falha(e); }); }, [dias]);
  if (er) return <div className="msg msg--err" role="alert">{er}</div>;
  const pd = (r && r.por_dia) || [], max = Math.max(1, ...pd.map((x) => Number(x.receita) || 0)), t = (r && r.totais) || {};
  const tm = (r && r.tamanhos) || [], maxT = Math.max(1, ...tm.map((x) => Number(x.qtd)));
  const sem = DOW.map((_, i) => Number(((r && r.semana) || []).find((x) => x.dow === i)?.pedidos || 0)), maxS = Math.max(1, ...sem);
  const cat = (r && r.categorias) || [], totCat = cat.reduce((a, x) => a + Number(x.qtd), 0) || 1;
  const sel = hov >= 0 ? pd[hov] : null;
  return (
    <div className="ad__stack">
      <div className="opts">{[7, 30, 90].map((d) => <button key={d} className="chip" aria-pressed={dias === d} onClick={() => setDias(d)}>Últimos {d} dias</button>)}</div>
      <div className="adm__kpi">
        {[["dinheiro", "Faturamento", brl(t.receita), `${t.pedidos || 0} pedidos pagos`], ["caixa", "Camisas vendidas", t.pecas || 0, "peças"], ["dinheiro", "Ticket médio", brl(t.pedidos ? t.receita / t.pedidos : 0), "por pedido"], ["relogio", "Cancelados", r ? r.cancelados : "–", "sem pagamento no prazo"]].map(([ic, a, b, c]) => <div key={a}><span className="ad__ico"><Ic d={ICO[ic]} /></span><span>{a}</span><b>{r ? b : "…"}</b><small>{c}</small></div>)}
      </div>
      <section className="ad__card"><h2>Vendas por dia</h2>
        {!r ? <Esq n={4} /> : <>
          <p className="vd__sel">{sel ? <><b>{sel.dia.split("-").reverse().join("/")}</b> · {brl(sel.receita)} · {sel.pedidos} {Number(sel.pedidos) === 1 ? "pedido" : "pedidos"}</> : "Passe o mouse ou toque numa barra para ver o dia."}</p>
          <div className="vd__g" onMouseLeave={() => setHov(-1)} style={{ "--n": pd.length }}>{pd.map((x, i) => <button key={x.dia} className={"vd__b" + (hov === i ? " on" : "")} onMouseEnter={() => setHov(i)} onFocus={() => setHov(i)} onClick={() => setHov(i)} aria-label={`${x.dia}: ${brl(x.receita)}`}><i style={{ height: `${Math.max(2, (Number(x.receita) / max) * 100)}%` }} /></button>)}</div>
          <div className="vd__eixo"><span>{pd[0] && pd[0].dia.split("-").reverse().slice(0, 2).join("/")}</span><span>hoje</span></div>
        </>}
      </section>
      <div className="adm__2c">
        <section className="ad__card"><h2>Tamanhos mais vendidos</h2>
          {tm.length ? <ol className="ad__rank">{tm.map((x, i) => <li key={x.tamanho}><span className="ad__pos">{x.tamanho}</span><div><b>{x.qtd} un.</b><i style={{ "--w": `${(Number(x.qtd) / maxT) * 100}%` }} /></div></li>)}</ol> : <p className="of__vazio">{r ? "Ainda sem vendas no período." : "…"}</p>}
          <p className="of__dica" style={{ marginTop: 12 }}>Use para decidir quais tamanhos repor primeiro.</p>
        </section>
        <section className="ad__card"><h2>Dias da semana que mais vendem</h2>
          <div className="vd__sem">{sem.map((v, i) => <div key={i}><i style={{ height: `${Math.max(3, (v / maxS) * 100)}%` }} className={v === maxS && v > 0 ? "top" : ""} /><span>{DOW[i]}</span></div>)}</div>
          {cat.length > 0 && <p className="of__dica" style={{ marginTop: 12 }}>{cat.map((x) => `${x.f === "sel" ? "Seleções" : x.f === "clu" ? "Clubes" : x.f}: ${Math.round((Number(x.qtd) / totCat) * 100)}%`).join(" · ")}</p>}
        </section>
      </div>
      {r && (r.avisos_estoque > 0 || r.avaliacoes_pendentes > 0) && <div className="msg">{r.avisos_estoque > 0 && <>{r.avisos_estoque} cliente(s) pediram aviso de volta ao estoque: reponha os tamanhos esgotados e eles recebem o e-mail sozinhos. </>}{r.avaliacoes_pendentes > 0 && <>{r.avaliacoes_pendentes} avaliação(ões) esperando aprovação.</>}</div>}
    </div>
  );
}

/* ───────── avaliações (moderação) ───────── */
function AvaliacoesAdm({ falha }) {
  const [st, setSt] = useState("pendente"), [l, setL] = useState(null), [er, setEr] = useState(""), [prods, setProds] = useState({});
  const carregar = useCallback(() => { setL(null); chamarExtras(`/admin/avaliacoes?status=${st}`).then((j) => setL(j.avaliacoes || [])).catch((e) => { setEr(msgErro(e)); falha(e); }); }, [st]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => { apiAdm.get("/api/admin/produtos").then((ps) => setProds(Object.fromEntries((ps || []).map((p) => [p.id, p.nome])))).catch(() => {}); }, []);
  const mudar = async (id, status) => { try { await chamarExtras(`/admin/avaliacoes/${id}`, { method: "POST", body: JSON.stringify({ status }) }); setL((x) => x.filter((a) => a.id !== id)); } catch (e) { setEr(msgErro(e)); } };
  return (
    <div className="ad__stack">
      <div className="opts">{[["pendente", "Para aprovar"], ["aprovada", "Aprovadas"], ["recusada", "Recusadas"]].map(([k, t]) => <button key={k} className="chip" aria-pressed={st === k} onClick={() => setSt(k)}>{t}</button>)}</div>
      {er && <div className="msg msg--err" role="alert">{er}</div>}
      {!l ? <section className="ad__card"><Esq n={3} /></section> : !l.length ? <section className="ad__card"><p className="of__vazio">{st === "pendente" ? "Nenhuma avaliação esperando aprovação." : "Nada por aqui."}</p></section> :
        <div className="avadm">{l.map((a) => <section key={a.id} className="ad__card avadm__i">
          {a.foto && <a href={a.foto} target="_blank" rel="noopener noreferrer"><img src={a.foto} alt="" /></a>}
          <div><b>{a.nome}</b> <span className="avadm__n">{"★".repeat(a.nota)}{"☆".repeat(5 - a.nota)}</span><small>{prods[a.produto] || "Camisa " + a.produto} · {dataHora(a.criado)}</small>{a.texto && <p>{a.texto}</p>}
            <div className="avadm__ac">{st !== "aprovada" && <button className="btn btn--sm" onClick={() => mudar(a.id, "aprovada")}>Aprovar</button>}{st !== "recusada" && <button className="btn btn--sm btn--light" onClick={() => mudar(a.id, "recusada")}>Recusar</button>}</div></div>
        </section>)}</div>}
      <p className="of__dica">Só as avaliações aprovadas aparecem na página da camisa. Recuse fotos inadequadas ou que não sejam da camisa.</p>
    </div>
  );
}

/* ───────── ferramentas: e-mail do dono, planilha, jogos e história das camisas ───────── */
function Ferramentas({ falha }) {
  const [prods, setProds] = useState([]);
  useEffect(() => { apiAdm.get("/api/admin/produtos").then((l) => setProds(l || [])).catch((e) => falha(e)); }, []);
  return <div className="ad__stack"><div className="adm__2c"><EmailDono falha={falha} /><Exportar /></div><JogosAdm prods={prods} falha={falha} /><HistoriasAdm prods={prods} falha={falha} /></div>;
}
function EmailDono({ falha }) {
  const [v, setV] = useState(""), [salvo, setSalvo] = useState(null), [m, setM] = useState(null);
  useEffect(() => { chamarExtras("/admin/config").then((j) => { setV(j.email_dono || ""); setSalvo(j.email_dono || ""); }).catch((e) => falha(e)); }, []);
  const salvar = async () => { setM(null); try { const j = await chamarExtras("/admin/config", { method: "POST", body: JSON.stringify({ email_dono: v.trim() }) }); setSalvo(j.email_dono || ""); setM({ ok: true, t: j.email_dono ? "Salvo. Os avisos vão para este e-mail." : "Avisos desligados." }); } catch (e) { setM({ t: msgErro(e) }); } };
  return (
    <section className="ad__card"><h2>Avisos por e-mail</h2>
      <p className="of__dica">Toda segunda às 8h chega o resumo da semana (vendas, camisas mais vendidas e estoque baixo). Quando um tamanho fica com 1 peça ou acaba, chega um alerta na hora.</p>
      <label className="field" style={{ marginTop: 12 }}><span>E-mail que recebe os avisos</span><input type="email" value={v} onChange={(e) => setV(e.target.value)} placeholder="voce@email.com" disabled={salvo === null} /></label>
      {m && <div className={"msg " + (m.ok ? "msg--ok" : "msg--err")} role="status">{m.t}</div>}
      <button className="btn btn--sm" onClick={salvar} disabled={salvo === null || v.trim() === salvo}>Salvar</button>
    </section>
  );
}
function Exportar() {
  const [mes, setMes] = useState(() => new Date().toISOString().slice(0, 7)), [busy, setBusy] = useState(false), [er, setEr] = useState("");
  const baixar = async () => { setBusy(true); setEr("");
    try {
      let blob;
      if (PREVIA) blob = new Blob(["\ufeffPedido;Data;Status;Cliente;Total\r\nMJ-1001;01/12/2026;pago;Exemplo;249,90"], { type: "text/csv" });
      else { const ir = () => fetch(`${EXTRAS_URL}/admin/exportar?mes=${mes}`, { headers: { Authorization: "Bearer " + (tokenAdm() || "") } }); let r = await ir(); if (r.status === 401 && (await renovarAdm())) r = await ir(); if (!r.ok) throw new Error("Não foi possível gerar a planilha."); blob = await r.blob(); }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `pedidos-${mes}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) { setEr(msgErro(e)); } setBusy(false); };
  return (
    <section className="ad__card"><h2>Planilha de pedidos</h2>
      <p className="of__dica">Baixa todos os pedidos do mês (cliente, itens, valores, frete, status e rastreio). Abre direto no Excel ou no Google Planilhas.</p>
      <label className="field" style={{ marginTop: 12 }}><span>Mês</span><input type="month" value={mes} max={new Date().toISOString().slice(0, 7)} onChange={(e) => setMes(e.target.value)} /></label>
      {er && <div className="msg msg--err" role="alert">{er}</div>}
      <button className="btn btn--sm" onClick={baixar} disabled={busy || !mes}>{busy ? "Gerando…" : "Baixar planilha"}</button>
    </section>
  );
}
const nomeT = (n) => String(n || "").replace(/\s*((19|20)\d\d|\d\d\/\d\d).*$/, "").replace(/\s+(I{1,3}|IV|V)$/, "").trim() || n;
function JogosAdm({ prods, falha }) {
  const [l, setL] = useState(null), [f, setF] = useState({ time: "", adversario: "", quando: "", competicao: "", local: "" }), [m, setM] = useState(null);
  const times = useMemo(() => { const o = {}; prods.forEach((p) => { const k = p.atributos && p.atributos.k; if (k && !o[k]) o[k] = nomeT(p.nome); }); return Object.entries(o).sort((a, b) => a[1].localeCompare(b[1])); }, [prods]);
  const nomeK = Object.fromEntries(times);
  useEffect(() => { chamarExtras("/admin/jogos").then((j) => setL(j.jogos || [])).catch((e) => { setL([]); falha(e); }); }, []);
  const s = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  const add = async (e) => { e.preventDefault(); setM(null); if (!f.time || !f.adversario.trim() || !f.quando) return setM({ t: "Escolha o time, o adversário e a data." });
    try { const j = await chamarExtras("/admin/jogos", { method: "POST", body: JSON.stringify({ ...f, quando: new Date(f.quando).toISOString() }) }); setL(j.jogos || []); setF((o) => ({ ...o, adversario: "", quando: "" })); setM({ ok: true, t: "Jogo adicionado." }); } catch (x) { setM({ t: msgErro(x) }); } };
  const del = async (id) => { try { const j = await chamarExtras(`/admin/jogos?id=${id}`, { method: "DELETE" }); setL(j.jogos || []); } catch (x) { setM({ t: msgErro(x) }); } };
  return (
    <section className="ad__card"><h2>Calendário de jogos</h2>
      <p className="of__dica">Os próximos jogos aparecem na página do time, chamando o torcedor para comprar antes do jogo. Jogos passados somem sozinhos.</p>
      <form className="jg__f" onSubmit={add}>
        <label className="field"><span>Time</span><select value={f.time} onChange={s("time")}><option value="">Escolha</option>{times.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label className="field"><span>Adversário</span><input value={f.adversario} onChange={s("adversario")} maxLength={60} /></label>
        <label className="field"><span>Data e hora</span><input type="datetime-local" value={f.quando} onChange={s("quando")} /></label>
        <label className="field"><span>Competição</span><input value={f.competicao} onChange={s("competicao")} maxLength={60} placeholder="Brasileirão" /></label>
        <label className="field"><span>Local</span><input value={f.local} onChange={s("local")} maxLength={60} placeholder="Maracanã" /></label>
        <button className="btn btn--sm">Adicionar jogo</button>
      </form>
      {m && <div className={"msg " + (m.ok ? "msg--ok" : "msg--err")} role="status">{m.t}</div>}
      {!l ? <Esq n={2} /> : !l.length ? <p className="of__vazio">Nenhum jogo cadastrado.</p> :
        <ul className="jg__l">{l.map((j) => <li key={j.id}><span><b>{nomeK[j.time_k] || j.time_k} × {j.adversario}</b><small>{dataHora(j.quando)}{j.competicao ? " · " + j.competicao : ""}{j.local ? " · " + j.local : ""}</small></span><button className="line__x" onClick={() => del(j.id)}>Remover</button></li>)}</ul>}
    </section>
  );
}
function HistoriasAdm({ prods, falha }) {
  const [h, setH] = useState({}), [sel, setSel] = useState(""), [txt, setTxt] = useState(""), [m, setM] = useState(null);
  useEffect(() => { chamarExtras("/admin/historias").then((j) => setH(Object.fromEntries((j.historias || []).map((x) => [x.produto, x.texto])))).catch((e) => falha(e)); }, []);
  const escolher = (id) => { setSel(id); setTxt(h[id] || ""); setM(null); };
  const salvar = async () => { try { await chamarExtras("/admin/historia", { method: "POST", body: JSON.stringify({ produto: Number(sel), texto: txt }) }); setH((o) => { const n = { ...o }; if (txt.trim()) n[sel] = txt.trim(); else delete n[sel]; return n; }); setM({ ok: true, t: txt.trim() ? "História salva. Já aparece na página da camisa." : "História removida." }); } catch (e) { setM({ t: msgErro(e) }); } };
  const ord = [...prods].sort((a, b) => a.nome.localeCompare(b.nome));
  return (
    <section className="ad__card"><h2>História da camisa</h2>
      <p className="of__dica">Um texto curto sobre a camisa (lançamento, detalhes do design, jogos marcantes). Aparece na página da camisa e ajuda a vender. {Object.keys(h).length} de {prods.length} camisas já têm história.</p>
      <label className="field" style={{ marginTop: 12 }}><span>Camisa</span><select value={sel} onChange={(e) => escolher(e.target.value)}><option value="">Escolha a camisa</option>{ord.map((p) => <option key={p.id} value={p.id}>{h[p.id] ? "✓ " : ""}{p.nome}</option>)}</select></label>
      {sel && <><label className="field"><span>Texto ({txt.length}/1500)</span><textarea rows={6} value={txt} maxLength={1500} onChange={(e) => setTxt(e.target.value)} placeholder="Ex.: A camisa 1 de 26/27 resgata o verde clássico dos anos 90, com detalhes dourados na gola..." /></label>
        {m && <div className={"msg " + (m.ok ? "msg--ok" : "msg--err")} role="status">{m.t}</div>}
        <button className="btn btn--sm" onClick={salvar} disabled={(h[sel] || "") === txt.trim()}>Salvar história</button></>}
    </section>
  );
}

/* ───────── recompensas: prêmios que o cliente troca por pontos (aparecem em /pontos) ───────── */
const PREMIOS_EX = [{ id: "d10", nome: "R$ 10 de desconto", descricao: "Em qualquer compra.", pontos: 100, tipo: "fix", valor: 10, minimo: 0, validade_dias: 90, icone: "cupom", destaque: false, ativo: true, resgates: 3 }, { id: "camisa", nome: "Camisa grátis", descricao: "Uma camisa de até R$ 249,90 por nossa conta.", pontos: 2000, tipo: "fix", valor: 249.9, minimo: 0, validade_dias: 90, icone: "camisa", destaque: true, ativo: true, resgates: 0 }];
const VAZIO_PR = { id: "", nome: "", descricao: "", pontos: "", tipo: "fix", valor: "", minimo: "0", validade_dias: "90", icone: "cupom", destaque: false, ativo: true };
const TIPO_PR = { fix: "Desconto em R$", pct: "Desconto em %", fr: "Frete grátis" };
const ICONE_PR = { cupom: "Cupom", frete: "Caminhão", pct: "Porcentagem", camisa: "Camisa", conjunto: "Conjunto", presente: "Presente" };
function RecompensasAdm({ falha }) {
  const [l, setL] = useState(null), [f, setF] = useState(VAZIO_PR), [m, setM] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => { chamarExtras("/admin/premios").then((j) => setL(j.premios || [])).catch((e) => { setL([]); falha(e); }); }, []);
  const s = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const editar = (p) => { setF({ ...p, pontos: String(p.pontos), valor: String(p.valor), minimo: String(p.minimo), validade_dias: String(p.validade_dias) }); setM(null); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const salvar = async (e) => { e.preventDefault(); if (busy) return; setBusy(true); setM(null);
    try { const j = await chamarExtras("/admin/premios", { method: "POST", body: JSON.stringify({ ...f, pontos: Number(f.pontos), valor: Number(String(f.valor).replace(",", ".")) || 0, minimo: Number(String(f.minimo).replace(",", ".")) || 0, validade_dias: Number(f.validade_dias) }) }); setL(j.premios || []); setM({ ok: true, t: f.id ? "Prêmio atualizado. Já aparece na página de pontos." : "Prêmio criado. Já aparece na página de pontos." }); setF(VAZIO_PR); }
    catch (x) { setM({ t: msgErro(x) }); } setBusy(false); };
  const alternar = async (p) => { try { const j = await chamarExtras("/admin/premios", { method: "POST", body: JSON.stringify({ ...p, ativo: !p.ativo }) }); setL(j.premios || []); } catch (x) { setM({ t: msgErro(x) }); } };
  const remover = async (p) => { if (!window.confirm(`Remover "${p.nome}"? ${p.resgates ? "Como já foi resgatado, ele só fica escondido da loja." : ""}`)) return; try { const j = await chamarExtras(`/admin/premios?id=${encodeURIComponent(p.id)}`, { method: "DELETE" }); setL(j.premios || []); } catch (x) { setM({ t: msgErro(x) }); } };
  const desc = (p) => (p.tipo === "fr" ? "Frete grátis" : p.tipo === "pct" ? `${Number(p.valor)}% de desconto` : `${brl(p.valor)} de desconto`) + (Number(p.minimo) > 0 ? ` · compras a partir de ${brl(p.minimo)}` : "") + ` · vale ${p.validade_dias} dias`;
  return (
    <div className="ad__stack">
      <section className="ad__card"><h2>{f.id ? "Editar prêmio" : "Novo prêmio"}</h2>
        <p className="of__dica">Tudo o que você cadastra aqui aparece na página "Resgatar pontos" da loja. Quando o cliente resgata, ele recebe um cupom de uso único com este desconto. Regra: 1 ponto a cada R$ 1 em pedidos pagos.</p>
        <form className="pr__f" onSubmit={salvar}>
          <label className="field pr__n"><span>Nome do prêmio</span><input value={f.nome} onChange={s("nome")} maxLength={60} placeholder="Ex.: Camisa grátis" /></label>
          <label className="field"><span>Pontos necessários</span><input type="number" min="10" value={f.pontos} onChange={s("pontos")} placeholder="2000" /></label>
          <label className="field"><span>Tipo</span><select value={f.tipo} onChange={s("tipo")}>{Object.entries(TIPO_PR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          {f.tipo !== "fr" && <label className="field"><span>{f.tipo === "pct" ? "Desconto (%)" : "Desconto (R$)"}</span><input inputMode="decimal" value={f.valor} onChange={s("valor")} placeholder={f.tipo === "pct" ? "15" : "249,90"} /></label>}
          <label className="field"><span>Compra mínima (R$)</span><input inputMode="decimal" value={f.minimo} onChange={s("minimo")} /></label>
          <label className="field"><span>Validade do cupom (dias)</span><input type="number" min="1" max="365" value={f.validade_dias} onChange={s("validade_dias")} /></label>
          <label className="field"><span>Ícone</span><select value={f.icone} onChange={s("icone")}>{Object.entries(ICONE_PR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="field pr__n"><span>Descrição (aparece no cartão)</span><input value={f.descricao} onChange={s("descricao")} maxLength={160} placeholder="Ex.: Uma camisa de até R$ 249,90 por nossa conta." /></label>
          <label className="check"><input type="checkbox" checked={!!f.destaque} onChange={s("destaque")} /><span>Destacar como "Mais vantajoso"</span></label>
          <label className="check"><input type="checkbox" checked={f.ativo !== false} onChange={s("ativo")} /><span>Aparece na loja</span></label>
          <div className="pr__b"><button className="btn btn--sm" disabled={busy}>{busy ? "Salvando…" : f.id ? "Salvar alterações" : "Criar prêmio"}</button>{f.id && <button type="button" className="btn btn--sm btn--light" onClick={() => { setF(VAZIO_PR); setM(null); }}>Cancelar</button>}</div>
        </form>
        {m && <div className={"msg " + (m.ok ? "msg--ok" : "msg--err")} role="status">{m.t}</div>}
      </section>
      <section className="ad__card"><h2>Prêmios cadastrados</h2>
        {!l ? <Esq n={3} /> : !l.length ? <p className="of__vazio">Nenhum prêmio cadastrado.</p> :
          <ul className="pr__l">{l.map((p) => <li key={p.id} className={p.ativo ? "" : "off"}>
            <span className="pr__pts"><b>{Number(p.pontos).toLocaleString("pt-BR")}</b><small>pts</small></span>
            <span className="pr__i"><b>{p.nome}{p.destaque ? " ★" : ""}{!p.ativo && <em> · escondido</em>}</b><small>{desc(p)} · {p.resgates || 0} {p.resgates === 1 ? "resgate" : "resgates"}</small></span>
            <span className="pr__ac"><button className="line__x" onClick={() => editar(p)}>Editar</button><button className="line__x" onClick={() => alternar(p)}>{p.ativo ? "Esconder" : "Mostrar"}</button><button className="line__x" onClick={() => remover(p)}>Remover</button></span>
          </li>)}</ul>}
      </section>
    </div>
  );
}

const GRUPOS = [["Loja", ["geral", "pedidos", "produtos", "ofertas"]], ["Clientes", ["cupons", "recompensas", "avaliacoes"]], ["Gestão", ["vendas", "ferramentas"]]];
const ABAS = [
  ["geral", "Visão geral", "Como a loja está indo nos últimos 30 dias"],
  ["pedidos", "Pedidos", "Confira o Pix, separe e envie"],
  ["produtos", "Camisas e estoque", "Preços, tamanhos e o que aparece na loja"],
  ["cupons", "Cupons", "Descontos que você cria para a loja"],
  ["recompensas", "Recompensas", "Prêmios que o cliente troca por pontos"],
  ["ofertas", "Ofertas", "Camisas em oferta, preço de oferta e prazo"],
  ["vendas", "Vendas", "Gráfico de vendas, tamanhos e dias que mais vendem"],
  ["avaliacoes", "Avaliações", "Aprove as avaliações e fotos dos clientes"],
  ["ferramentas", "Ferramentas", "Relatório por e-mail, planilha de pedidos, jogos e história das camisas"],
];
export default function Admin() {
  const [pend, setPend] = useState(() => { try { const x = JSON.parse(sessionStorage.getItem("mj:mfa") || "null"); sessionStorage.removeItem("mj:mfa"); return x && x.token ? x : null; } catch (e) { return null; } }), [est, setEst] = useState("verificando"), [aba, setAbaR] = useState(() => { try { const a = sessionStorage.getItem("mj:aba"); return ["geral", "pedidos", "produtos", "cupons"].includes(a) ? a : "geral"; } catch (e) { return "geral"; } }), [res, setRes] = useState(null), [erRes, setErRes] = useState("");
  const nav = useNavigate(), [menu, setMenu] = useState(false), [confSair, setConfSair] = useState(false), [saindo, setSaindo] = useState(false);
  useEffect(() => { if (!menu) return; const soltar = travarRolagem(); const f = (e) => e.key === "Escape" && setMenu(false); document.addEventListener("keydown", f); return () => { soltar(); document.removeEventListener("keydown", f); }; }, [menu]);
  useEffect(() => { document.title = "Painel · MjStore"; let m = document.querySelector('meta[name="robots"]'), novo = false; if (!m) { m = document.createElement("meta"); m.name = "robots"; document.head.appendChild(m); novo = true; } const antes = m.content; m.content = "noindex, nofollow"; return () => { if (novo) m.remove(); else m.content = antes; }; }, []);
  useEffect(() => { if (temAcessoAdm()) { setEst("dentro"); return; } let vivo = true; renovarAdm().then((ok) => vivo && setEst(ok ? "dentro" : "fora")); return () => { vivo = false; }; }, []);
  const setAba = useCallback((k) => { setAbaR(k); try { sessionStorage.setItem("mj:aba", k); } catch (e) {} }, []);
  const falha = useCallback((e) => { if (e && e.status === 401) { setAcessoAdm(null); setEst("fora"); } }, []);
  useEffect(() => { if (est === "dentro") { const t = setInterval(() => { renovarAdm().then((ok) => !ok && setEst("fora")); }, 10 * 60 * 1000); return () => clearInterval(t); } }, [est]);
  const carregarRes = useCallback(() => apiAdm.get("/api/admin/resumo?dias=30").then((r) => { setRes(r); setErRes(""); }).catch((e) => { setErRes(msgErro(e)); falha(e); }), [falha]);
  useEffect(() => { if (est === "dentro" && (aba === "geral" || aba === "pedidos")) carregarRes(); }, [est, aba, carregarRes]);
  if (est === "verificando") return <div className="ad ad--centro"><div className="ad__spin" role="status" aria-label="Carregando" /></div>;
  // Sem sessão, o painel não se mostra: quem chega pela URL cai na entrada única (/conta). Só aparece o código do autenticador depois da senha.
  if (est === "fora") return pend ? <Login pend={pend} voltar={() => { setPend(null); }} entrou={() => { setPend(null); setAba("geral"); setEst("dentro"); }} /> : <Navigate to="/conta" replace />;
  const pix = res && res.atencao ? res.atencao.pix_para_conferir || 0 : 0, atual = ABAS.find((x) => x[0] === aba);
  const ir = (k) => { setAba(k); setMenu(false); window.scrollTo({ top: 0 }); };
  const sairPainel = async () => { setSaindo(true); try { await apiAdm.post("/api/auth/sair?tipo=admin", null, { auth: false }); } catch (e) {} setAcessoAdm(null); try { localStorage.removeItem("mj:eq"); } catch (e) {} setSaindo(false); setConfSair(false); nav("/conta", { replace: true }); };
  const Nav = ({ k, l }) => <button className={"ad__nv" + (aba === k ? " on" : "")} onClick={() => ir(k)} aria-current={aba === k ? "page" : undefined}><Ic d={ICO[k]} /><span>{k === "produtos" ? "Camisas" : l}</span>{k === "pedidos" && pix > 0 && <em>{pix}</em>}</button>;
  return (
    <div className="ad ad2">
      <aside className="ad__sb">
        <div className="ad__logo"><i>MJ</i>STORE<small>Painel</small></div>
        <nav aria-label="Seções do painel">{GRUPOS.map(([g, ks]) => <div className="ad__grp" key={g}><span>{g}</span>{ks.map((k) => { const a = ABAS.find((x) => x[0] === k); return <Nav key={k} k={k} l={a[1]} />; })}</div>)}</nav>
        <div className="ad__sbf">
          <a className="ad__nv" href="/" target="_blank" rel="noopener noreferrer"><Ic d={ICO.loja} /><span>Ver loja</span></a>
          <button className="ad__nv ad__nv--sair" onClick={() => setConfSair(true)}><Ic d={ICO.sair} /><span>Sair do painel</span></button>
        </div>
      </aside>
      <div className="ad__main">
        <header className="ad__top">
          <div className="ad__tt"><span className="ad__crumb">Painel</span><h1>{atual[0] === "produtos" ? "Camisas e estoque" : atual[1]}</h1><p>{atual[2]}</p></div>
          <div className="ad__ta">{PREVIA && <span className="ad__prev">Prévia</span>}<button className="ad__sairtop" onClick={() => setConfSair(true)}><Ic d={ICO.sair} /><span>Sair</span></button></div>
        </header>
        <div className="ad__bar">
          <button className="ad__burg" onClick={() => setMenu(true)} aria-label="Abrir menu"><Ic d={ICO.mais} /></button>
          <div className="ad__logo ad__logo--m"><i>MJ</i></div>
          <b>{atual[0] === "produtos" ? "Camisas" : atual[1]}</b>
          <button className="ad__barb" onClick={() => setConfSair(true)} aria-label="Sair do painel"><Ic d={ICO.sair} /></button>
        </div>
        <div className="ad__body" key={aba}>
          {aba === "geral" && <Geral ir={ir} r={res} er={erRes} />}
          {aba === "pedidos" && <Pedidos falha={falha} />}
          {aba === "produtos" && <Produtos falha={falha} />}
          {aba === "cupons" && <Cupons falha={falha} />}
          {aba === "ofertas" && <Ofertas falha={falha} />}
          {aba === "vendas" && <Vendas falha={falha} />}
          {aba === "avaliacoes" && <AvaliacoesAdm falha={falha} />}
          {aba === "ferramentas" && <Ferramentas falha={falha} />}
          {aba === "recompensas" && <RecompensasAdm falha={falha} />}
        </div>
      </div>
      <AnimatePresence>{menu && <motion.div key="ov" className="ad__dov" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(false)} />}</AnimatePresence>
      <AnimatePresence>{menu && <motion.aside key="dr" className="ad__drw" role="dialog" aria-label="Menu do painel" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 420, damping: 40 }}>
        <div className="ad__drw-h"><div className="ad__logo"><i>MJ</i>STORE<small>Painel</small></div><button className="ad__drw-x" onClick={() => setMenu(false)} aria-label="Fechar menu">×</button></div>
        <div className="ad__drw-c">
          {GRUPOS.map(([g, ks], gi) => <motion.div className="ad__grp" key={g} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .08 + gi * .06 }}><span>{g}</span>{ks.map((k) => { const a = ABAS.find((x) => x[0] === k); return <button key={k} className={"ad__drw-i" + (aba === k ? " on" : "")} onClick={() => ir(k)}><span className="ad__drw-ic"><Ic d={ICO[k]} /></span><b>{k === "produtos" ? "Camisas" : a[1]}</b>{k === "pedidos" && pix > 0 && <em>{pix}</em>}<svg className="ad__drw-s" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></button>; })}</motion.div>)}
        </div>
        <div className="ad__drw-f"><a href="/" target="_blank" rel="noopener noreferrer"><Ic d={ICO.loja} />Ver loja</a><button onClick={() => { setMenu(false); setConfSair(true); }}><Ic d={ICO.sair} />Sair do painel</button></div>
      </motion.aside>}</AnimatePresence>
      <Confirmar aberto={confSair} titulo="Sair do painel?" texto="Você vai precisar entrar de novo com e-mail e senha para mexer na loja." icone={IconeSair} perigo confirmar="Sim, sair" cancelar="Continuar no painel" ocupado={saindo} onConfirmar={sairPainel} onFechar={() => setConfSair(false)} />
    </div>
  );
}
