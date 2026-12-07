import { CampoSenha } from "../components/Olho.jsx";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useLoja, entrarCliente, registrar, sair, carregarConta, toast } from "../store.js";
import { api, apiAdm, setAcessoAdm } from "../api.js";
import { carregando } from "../components/Carregando.jsx";
import { Fidelidade } from "../components/Diferenciais.jsx";
import { emailOk, soDigitos, fmtTel, fmtCep } from "../ui.js";

const Campo = ({ rotulo, v, set, ...r }) => r.type === "password" ? <CampoSenha rotulo={rotulo} v={v} set={set} {...r} /> : <label className="field"><span>{rotulo}</span><input value={v} onChange={(e) => set(e.target.value)} {...r} /></label>;
const Msg = ({ m }) => (m ? <div className={"msg " + (m.ok ? "msg--ok" : "msg--err")} role="alert">{m.t}</div> : null);

function Entrada() {
  const nav = useNavigate(), [modo, setModo] = useState("entrar"), [busy, setBusy] = useState(false), [m, setM] = useState(null);
  const [v, setV] = useState({ nome: "", tel: "", email: "", senha: "" }), s = (k) => (x) => setV((o) => ({ ...o, [k]: k === "tel" ? fmtTel(x) : x }));
  const enviar = async (e) => {
    e.preventDefault(); if (busy) return; const erro = (t) => setM({ t });
    if (!emailOk(v.email)) return erro("Informe um e-mail válido.");
    if (modo !== "esqueci" && !v.senha) return erro("Informe a senha.");
    if (modo === "criar" && (v.nome.trim().length < 3 || soDigitos(v.tel).length < 10)) return erro("Informe o nome completo e o telefone com DDD.");
    setBusy(true); setM(null);
    const entrando = modo === "entrar" || modo === "criar";
    if (entrando) carregando.mostrar();
    // A animação de abertura roda até o fim (rápida); a página nova já entra por baixo e a cortina se dissolve.
    const concluir = async (destino) => { await carregando.terminar(); nav(destino, { replace: true }); carregando.ok(); };
    try { const em = v.email.trim().toLowerCase();
      if (modo === "entrar") {
        // Neste aparelho, quem já entrou como equipe tenta o painel primeiro (uma ida ao servidor em vez de duas).
        let guardado = ""; try { guardado = localStorage.getItem("mj:eq") || ""; } catch (e0) {}
        const comoEquipe = async () => { try { const r = await apiAdm.post("/api/admin/entrar", { email: em, senha: v.senha }, { auth: false }); if (r && r.acesso) { setAcessoAdm(r.acesso); try { localStorage.setItem("mj:eq", em); } catch (e0) {} return true; } if (r && r.token_mfa) { try { sessionStorage.setItem("mj:mfa", JSON.stringify({ token: r.token_mfa, etapa: r.etapa })); localStorage.setItem("mj:eq", em); } catch (e0) {} return true; } } catch (e2) {} return false; };
        if (guardado === em && await comoEquipe()) { await concluir("/admin"); return; }
        try { await entrarCliente(em, v.senha); }
        catch (e1) {   // não é cliente? tenta como equipe da loja; quem não for nenhum dos dois vê o mesmo erro de sempre
          if (e1.status !== 401) throw e1;
          if (guardado !== em && await comoEquipe()) { await concluir("/admin"); return; }
          throw e1;
        }
      } else if (modo === "criar") await registrar({ nome: v.nome.trim(), email: em, senha: v.senha, tel: soDigitos(v.tel) });
      else { const r = await api.post("/api/conta/esqueci-senha", { email: em }, { auth: false }); setM({ ok: true, t: r.mensagem || "Se o e-mail existir, enviamos o código." }); setBusy(false); return; }
      await concluir("/conta");
    } catch (er) { carregando.fechar(); erro(er.message); setBusy(false); }
  };
  const trocar = (k) => { setModo(k); setM(null); };
  const regras = [["10 caracteres ou mais", v.senha.length >= 10], ["Uma letra", /[a-zA-Z]/.test(v.senha)], ["Um número", /\d/.test(v.senha)]];
  const cab = { entrar: ["Bem-vindo de volta", "Entre para acompanhar seus pedidos, pontos e cupons."], criar: ["Crie sua conta", "Leva menos de 1 minuto. Comprar sem conta também funciona."], esqueci: ["Recuperar senha", "Informe o e-mail da conta e enviamos um código para criar uma nova senha."] }[modo];
  const fade = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto", transition: { duration: .3, ease: [.22, 1, .36, 1] } }, exit: { opacity: 0, height: 0, transition: { duration: .2 } } };
  return (
    <div className="auth">
      <aside className="auth__vis" aria-hidden="true">
        <img src="/arte/login.webp" alt="" decoding="async" fetchpriority="high" />
        <div className="auth__vis-c">
          <span className="logo"><i>MJ</i>STORE</span>
          <h2>Vista o manto.<br />Acompanhe tudo.</h2>
          <ul>
            <li>Pedidos e rastreio em um só lugar</li>
            <li>1 ponto a cada R$ 1, troque por desconto</li>
            <li>Endereço salvo, checkout mais rápido</li>
            <li>Indique amigos e ganhe R$ 20</li>
          </ul>
        </div>
      </aside>
      <section className="auth__card">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={modo === "esqueci" ? "e" : "n"} className="auth__head" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .22 }}>
            <h1>{cab[0]}</h1><p>{cab[1]}</p>
          </motion.div>
        </AnimatePresence>
        {modo !== "esqueci" && <div className="auth__seg" role="tablist" aria-label="Entrar ou criar conta">
          {[["entrar", "Entrar"], ["criar", "Criar conta"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={modo === k} onClick={() => trocar(k)}>
            {modo === k && <motion.span layoutId="auth-pill" className="auth__pill" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}<span>{l}</span></button>)}
        </div>}
        <form onSubmit={enviar} noValidate className="auth__f">
          <AnimatePresence initial={false}>{modo === "criar" && <motion.div key="cr" {...fade} style={{ overflow: "hidden" }}>
            <Campo rotulo="Nome completo" v={v.nome} set={s("nome")} autoComplete="name" placeholder="Seu nome e sobrenome" />
            <Campo rotulo="Telefone / WhatsApp" v={v.tel} set={s("tel")} autoComplete="tel" inputMode="tel" placeholder="(11) 90000-0000" />
          </motion.div>}</AnimatePresence>
          <Campo rotulo="E-mail" v={v.email} set={s("email")} type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" />
          {modo !== "esqueci" && <Campo rotulo="Senha" v={v.senha} set={s("senha")} type="password" autoComplete={modo === "criar" ? "new-password" : "current-password"} placeholder={modo === "criar" ? "Crie uma senha" : "Sua senha"} />}
          <AnimatePresence initial={false}>{modo === "criar" && <motion.ul key="rg" className="auth__reg" {...fade} aria-label="Requisitos da senha">
            {regras.map(([t, ok]) => <li key={t} className={ok ? "ok" : ""}><i aria-hidden="true">{ok ? "✓" : ""}</i>{t}</li>)}
          </motion.ul>}</AnimatePresence>
          {modo === "entrar" && <button type="button" className="auth__esq" onClick={() => trocar("esqueci")}>Esqueci a senha</button>}
          <Msg m={m} />
          <button className="btn btn--gold btn--block auth__go" disabled={busy}>{busy ? "Aguarde…" : modo === "criar" ? "Criar minha conta" : modo === "esqueci" ? "Enviar código" : "Entrar"}</button>
          {modo === "esqueci" && <button type="button" className="auth__esq auth__esq--c" onClick={() => trocar("entrar")}>← Voltar para entrar</button>}
        </form>
        {modo !== "esqueci" && <>
          <div className="auth__ou"><span>ou</span></div>
          <Link to="/camisas" className="btn btn--light btn--block">Continuar sem conta</Link>
        </>}
        <p className="auth__lgpd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6l7-3Z" /></svg><span>Seus dados ficam protegidos. Veja a <Link to="/legal/privacidade">política de privacidade</Link>.</span></p>
      </section>
    </div>
  );
}

function Painel() {
  const S = useLoja(), nav = useNavigate(), c = S.conta || {};
  const [nome, setNome] = useState(c.nome || ""), [tel, setTel] = useState(fmtTel(c.telefone || "")), [pm, setPm] = useState(null), [fe, setFe] = useState(false), [em, setEm] = useState(null);
  const [e, setE] = useState({ cep: "", rua: "", num: "", comp: "", bairro: "", cidade: "", uf: "" }), [sa, setSa] = useState(""), [sn, setSn] = useState(""), [sm, setSm] = useState(null), [lm, setLm] = useState(null), [fx, setFx] = useState(false), [xs, setXs] = useState("");
  useEffect(() => { setNome(c.nome || ""); setTel(fmtTel(c.telefone || "")); }, [S.conta]);
  const ends = c.enderecos || [], [sec, setSec] = useState("geral");
  const SEC = [["geral", "Visão geral"], ["fid", "Pontos e indicação"], ["dados", "Dados pessoais"], ["ends", "Endereços"], ["seg", "Senha e segurança"], ["priv", "Privacidade"]];
  const cepChange = async (x) => { const f = fmtCep(x); setE((o) => ({ ...o, cep: f })); const d = soDigitos(f); if (d.length === 8) { try { const r = await api.get(`/api/cep/${d}`, { auth: false }); setE((o) => ({ ...o, rua: r.rua || o.rua, bairro: r.bairro || o.bairro, cidade: r.cidade || o.cidade, uf: r.uf || o.uf })); } catch (er) {} } };
  const k = (n) => (x) => setE((o) => ({ ...o, [n]: n === "uf" ? x.toUpperCase().slice(0, 2) : x }));
  return (
    <div className="wrap page acc">
      <aside className="acc__nav" aria-label="Menu da conta">
        <div className="acc__id"><span className="acc__av" aria-hidden="true">{(c.nome || c.email || "?").trim().charAt(0).toUpperCase()}</span><div><b>{c.nome || "Minha conta"}</b><small>{c.email}</small></div></div>
        <nav>{SEC.map(([k, l]) => <button key={k} className={"acc__i" + (sec === k ? " on" : "")} aria-current={sec === k} onClick={() => setSec(k)}>{l}</button>)}<Link className="acc__i" to="/pedidos">Meus pedidos</Link></nav>
        <button className="acc__sair" onClick={async () => { await sair(); nav("/conta", { replace: true }); }}>Sair da conta</button>
      </aside>
      <div className="acc__c">
        <h1 className="acc__t">{SEC.find((x) => x[0] === sec)[1]}</h1>
        {sec === "geral" && <div className="acc__g">
          <button className="acc__k acc__k--fid" onClick={() => setSec("fid")}><span>Pontos MjStore</span><b>Ver saldo</b><small>Troque pontos por desconto e indique amigos</small></button>
          <Link to="/pedidos" className="acc__k"><span>Meus pedidos</span><b>{(S.pedidosLocais || []).length}</b><small>Acompanhe status e rastreio</small></Link>
          <Link to="/favoritos" className="acc__k"><span>Favoritas</span><b>{(S.favs || []).length}</b><small>Camisas que você salvou</small></Link>
          <button className="acc__k" onClick={() => setSec("ends")}><span>Endereços</span><b>{ends.length}</b><small>Para receber mais rápido</small></button>
          <button className="acc__k" onClick={() => setSec("dados")}><span>Dados pessoais</span><b>{c.nome ? "Completo" : "Falta o nome"}</b><small>Nome e telefone de contato</small></button>
        </div>}
        
        {sec === "fid" && <Fidelidade />}
        {sec === "dados" && (<div className="panel"><h2>Dados</h2><Campo rotulo="Nome completo" v={nome} set={setNome} /><Campo rotulo="Telefone / WhatsApp" v={tel} set={(x) => setTel(fmtTel(x))} inputMode="tel" /><Msg m={pm} />
        <button className="btn btn--sm" onClick={async () => { if (nome.trim().length < 3 || soDigitos(tel).length < 10) return setPm({ t: "Informe o nome completo e o telefone com DDD." }); try { await api.put("/api/conta", { nome: nome.trim(), tel: soDigitos(tel) }); await carregarConta(); setPm({ ok: true, t: "Dados salvos." }); } catch (er) { setPm({ t: er.message }); } }}>Salvar dados</button></div>)}
        {sec === "ends" && (<div className="panel"><h2>Endereços</h2>
        {ends.length ? ends.map((x) => <div className="row" key={x.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}><span>{x.rua}, {x.numero}{x.comp ? " - " + x.comp : ""}<br /><small style={{ color: "var(--ink3)" }}>{x.bairro} · {x.cidade}/{x.uf} · CEP {fmtCep(x.cep)}</small></span><button className="line__x" onClick={async () => { try { await api.del(`/api/conta/enderecos/${x.id}`); await carregarConta(); } catch (er) { toast(er.message); } }}>Remover</button></div>) : <p style={{ color: "var(--ink3)" }}>Nenhum endereço salvo.</p>}
        <button className="btn btn--light btn--sm" style={{ marginTop: 12 }} onClick={() => setFe(true)}>Adicionar endereço</button>
        {fe && <div style={{ marginTop: 14 }}><Campo rotulo="CEP" v={e.cep} set={cepChange} inputMode="numeric" maxLength={9} /><Campo rotulo="Rua" v={e.rua} set={k("rua")} /><div className="g2"><Campo rotulo="Número" v={e.num} set={k("num")} /><Campo rotulo="Complemento" v={e.comp} set={k("comp")} /></div><div className="g2"><Campo rotulo="Bairro" v={e.bairro} set={k("bairro")} /><Campo rotulo="Cidade" v={e.cidade} set={k("cidade")} /></div><Campo rotulo="UF" v={e.uf} set={k("uf")} maxLength={2} /><Msg m={em} />
          <button className="btn btn--sm" onClick={async () => { try { await api.post("/api/conta/enderecos", { cep: soDigitos(e.cep), rua: e.rua.trim(), numero: e.num.trim(), comp: e.comp.trim(), bairro: e.bairro.trim(), cidade: e.cidade.trim(), uf: e.uf.trim().toUpperCase(), rotulo: "" }); await carregarConta(); setFe(false); setEm(null); toast("Endereço salvo"); } catch (er) { setEm({ t: er.message }); } }}>Salvar endereço</button></div>}</div>)}
        {sec === "seg" && (<div className="panel"><h2>Trocar senha</h2><Campo rotulo="Senha atual" v={sa} set={setSa} type="password" autoComplete="current-password" /><Campo rotulo="Nova senha (10+ caracteres, com letras e números)" v={sn} set={setSn} type="password" autoComplete="new-password" /><Msg m={sm} />
        <button className="btn btn--light btn--sm" onClick={async () => { try { await api.post("/api/conta/senha", { atual: sa, nova: sn }); setSm({ ok: true, t: "Senha alterada. Entre de novo." }); await sair(); setTimeout(() => nav("/conta", { replace: true }), 900); } catch (er) { setSm({ t: er.message }); } }}>Trocar senha</button></div>)}
        {sec === "priv" && (<div className="panel"><h2>Seus dados (LGPD)</h2><p style={{ color: "var(--ink2)", marginBottom: 12 }}>Você pode baixar tudo o que guardamos sobre você ou excluir a conta.</p><Msg m={lm} />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn--light btn--sm" onClick={async () => { try { const d = await api.get("/api/conta/dados"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" })); a.download = "meus-dados-mjstore.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); } catch (er) { setLm({ t: er.message }); } }}>Baixar meus dados</button>
          <button className="btn btn--light btn--sm" onClick={() => setFx(true)}>Excluir minha conta</button></div>
        {fx && <div style={{ marginTop: 14 }}><Campo rotulo="Digite sua senha para excluir a conta" v={xs} set={setXs} type="password" /><button className="btn btn--sm" style={{ background: "var(--red)" }} onClick={async () => { try { await api.del("/api/conta", { senha: xs }); await sair(); nav("/", { replace: true }); } catch (er) { setLm({ t: er.message }); } }}>Confirmar exclusão</button></div>}</div>)}
      </div>
    </div>
  );
}

export function Conta() {
  const S = useLoja(); useEffect(() => { document.title = "Minha conta · MjStore"; }, []);
  if (!S.sessao.pronta) return <div className="load"><div className="ball" /></div>;
  return S.sessao.tipo === "cliente" ? <Painel /> : <Entrada />;
}

export function Redefinir() {
  const [sp] = useSearchParams(), token = sp.get("token") || "", [cod, setCod] = useState(""), [s1, setS1] = useState(""), [s2, setS2] = useState(""), [m, setM] = useState(null), [ok, setOk] = useState(false);
  const enviar = async (e) => { e.preventDefault(); const c = token || cod; if (s1 !== s2) return setM({ t: "As senhas não são iguais." }); if (!c || !s1) return setM({ t: "Preencha todos os campos." }); try { await api.post("/api/conta/redefinir-senha", { codigo: c.trim(), senha: s1 }, { auth: false }); setOk(true); } catch (er) { setM({ t: er.message }); } };
  return (
    <div className="wrap page"><div className="narrow" style={{ maxWidth: 520 }}><div className="page__h"><h1>Criar nova senha</h1></div>
      {ok ? <><div className="msg msg--ok">Senha alterada. Agora é só entrar.</div><Link className="btn btn--gold" to="/conta">Entrar</Link></> :
        <form onSubmit={enviar} noValidate>{!token && <Campo rotulo="Código recebido por e-mail" v={cod} set={setCod} />}<Campo rotulo="Nova senha (10+ caracteres, com letras e números)" v={s1} set={setS1} type="password" autoComplete="new-password" /><Campo rotulo="Repita a nova senha" v={s2} set={setS2} type="password" autoComplete="new-password" /><Msg m={m} /><button className="btn btn--gold btn--block">Salvar nova senha</button></form>}
    </div></div>
  );
}
