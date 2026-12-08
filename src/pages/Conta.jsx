import { CampoSenha } from "../components/Olho.jsx";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion, PresenceContext } from "framer-motion";
import { useLoja, entrarCliente, registrar, sair, carregarConta, toast, stTxt } from "../store.js";
import { api, apiAdm, setAcessoAdm } from "../api.js";
import { carregando } from "../components/Carregando.jsx";
import { Fidelidade, useFidelidade } from "../components/Diferenciais.jsx";
import Confirmar, { IconeSair } from "../components/Confirmar.jsx";
import { nivelDe } from "../pontos.js";
import { emailOk, soDigitos, fmtTel, fmtCep, brl, dataHora } from "../ui.js";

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
            <li>1 ponto a cada R$ 1, troque por prêmios</li>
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

const SECOES = [
  ["geral", "Visão geral", "M3 11 12 4l9 7v9h-6v-6H9v6H3z"],
  ["pedidos", "Pedidos", "M5 7h14l-1 13H6L5 7Zm4 0a3 3 0 0 1 6 0"],
  ["ind", "Indique e ganhe", "M12 8v13M4 12h16v9H4zM3 8h18v4H3zM12 8S10 3 7.5 4 9 8 12 8Zm0 0s2-5 4.5-4S15 8 12 8Z"],
  ["dados", "Dados pessoais", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0"],
  ["ends", "Endereços", "M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"],
  ["seg", "Senha e segurança", "M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"],
  ["priv", "Privacidade", "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z"],
];
const Ic = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const COR_ST = { aguardando: "pf__st--ag", cancelado: "pf__st--x" };

function Painel() {
  const S = useLoja(), nav = useNavigate(), [sp, setSp] = useSearchParams(), c = S.conta || {};
  const [nome, setNome] = useState(c.nome || ""), [tel, setTel] = useState(fmtTel(c.telefone || "")), [pm, setPm] = useState(null), [fe, setFe] = useState(false), [em, setEm] = useState(null);
  const [e, setE] = useState({ cep: "", rua: "", num: "", comp: "", bairro: "", cidade: "", uf: "" }), [sa, setSa] = useState(""), [sn, setSn] = useState(""), [sm, setSm] = useState(null), [lm, setLm] = useState(null), [fx, setFx] = useState(false), [xs, setXs] = useState("");
  const [confSair, setConfSair] = useState(false), [saindo, setSaindo] = useState(false), [peds, setPeds] = useState(null);
  const { d: fid } = useFidelidade();
  useEffect(() => { setNome(c.nome || ""); setTel(fmtTel(c.telefone || "")); }, [S.conta]);
  useEffect(() => { api.get("/api/conta/pedidos").then((l) => setPeds([...(l || [])].sort((a, b) => String(b.criado).localeCompare(String(a.criado))))).catch(() => setPeds([])); }, []);
  const ends = c.enderecos || [], sec = SECOES.some((x) => x[0] === sp.get("sec")) ? sp.get("sec") : "geral";
  const setSec = (k) => { setSp(k === "geral" ? {} : { sec: k }, { replace: true }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const cepChange = async (x) => { const f = fmtCep(x); setE((o) => ({ ...o, cep: f })); const d = soDigitos(f); if (d.length === 8) { try { const r = await api.get(`/api/cep/${d}`, { auth: false }); setE((o) => ({ ...o, rua: r.rua || o.rua, bairro: r.bairro || o.bairro, cidade: r.cidade || o.cidade, uf: r.uf || o.uf })); } catch (er) {} } };
  const k = (n) => (x) => setE((o) => ({ ...o, [n]: n === "uf" ? x.toUpperCase().slice(0, 2) : x }));
  const sairAgora = async () => { setSaindo(true); await sair(); setSaindo(false); setConfSair(false); toast("Você saiu da conta"); nav("/", { replace: true }); };
  const pt = (fid && fid.pontos) || {}, nv = nivelDe(pt.ganhos || 0), primeiro = (c.nome || "").trim().split(/\s+/)[0];
  const ult = peds && peds[0];
  return (
    <div className="wrap page pf">
      <motion.header className="pf__hero" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45, ease: [.22, 1, .36, 1] }}>
        <span className="pf__av" aria-hidden="true">{(c.nome || c.email || "?").trim().charAt(0).toUpperCase()}</span>
        <div className="pf__who"><small>Olá{primeiro ? "," : ""}</small><h1>{primeiro || "Minha conta"}</h1><span>{c.email}</span></div>
        <Link to="/pontos" className="pf__pts"><span className={"pts__chip pts__chip--" + nv.atual.id}>{nv.atual.nome}</span><b>{fid ? (pt.saldo || 0).toLocaleString("pt-BR") : "…"}<small> pts</small></b><em>Resgatar pontos →</em></Link>
        <button className="pf__sair" onClick={() => setConfSair(true)}><Ic d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />Sair</button>
      </motion.header>

      <div className="pf__body">
        <nav className="pf__nav" aria-label="Menu da conta">
          {SECOES.map(([id, l, d]) => <button key={id} className={"pf__tab" + (sec === id ? " on" : "")} aria-current={sec === id ? "page" : undefined} onClick={() => setSec(id)}>
            {sec === id && <motion.span layoutId="pf-pill" className="pf__pill" transition={{ type: "spring", stiffness: 480, damping: 38 }} />}<Ic d={d} /><span>{l}</span></button>)}
          <Link className="pf__tab" to="/pontos"><Ic d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21l1.4-7L2 9.3l7-.8z" /><span>Resgatar pontos</span></Link>
          <button className="pf__tab pf__tab--sair" onClick={() => setConfSair(true)}><Ic d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" /><span>Sair da conta</span></button>
        </nav>

        <motion.div key={sec} className="pf__c" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .25 }}>
          <h2 className="pf__t">{SECOES.find((x) => x[0] === sec)[1]}</h2>

          {sec === "geral" && <div className="pf__g">
            <Link to="/pontos" className="pf__card pf__card--pts">
              <div className="pf__card-h"><span>Pontos MjStore</span><span className={"pts__chip pts__chip--" + nv.atual.id}>{nv.atual.nome}</span></div>
              <b className="pf__big">{fid ? (pt.saldo || 0).toLocaleString("pt-BR") : "…"}<small> pts</small></b>
              <div className="pts__bar"><i style={{ width: `${nv.pct}%` }} /></div>
              <small className="pf__mut">{nv.prox ? `Faltam ${nv.falta.toLocaleString("pt-BR")} pts para ${nv.prox.nome}` : "Você está no nível máximo"}</small>
              <span className="pf__cta">Ver prêmios →</span>
            </Link>
            <div className="pf__card">
              <div className="pf__card-h"><span>Último pedido</span>{ult && <span className={"pf__st " + (COR_ST[ult.status] || "")}>{stTxt(ult.status)}</span>}</div>
              {peds === null ? <div className="pf__sk" /> : ult ? <>
                <b className="pf__big pf__big--s">{ult.id}</b>
                <small className="pf__mut">{dataHora(ult.criado)} · {brl(ult.total)}</small>
                <div className="pf__row"><Link className="btn btn--sm btn--gold" to={`/pedido/${encodeURIComponent(ult.id)}`}>{ult.status === "aguardando" ? "Pagar agora" : "Acompanhar"}</Link><button className="btn btn--sm btn--light" onClick={() => setSec("pedidos")}>Todos os pedidos</button></div>
              </> : <><p className="pf__mut">Você ainda não fez pedidos com esta conta.</p><Link className="btn btn--sm btn--gold" to="/camisas">Ver camisas</Link></>}
            </div>
            <div className="pf__mini">
              {[["pedidos", "Pedidos", peds ? peds.length : "…"], ["ends", "Endereços", ends.length], ["ind", "Indicações", fid && fid.indicacao ? fid.indicacao.usos || 0 : "…"]].map(([id, l, n]) =>
                <button key={id} onClick={() => setSec(id)}><b>{n}</b><span>{l}</span></button>)}
              <Link to="/favoritos"><b>{(S.favs || []).length}</b><span>Favoritas</span></Link>
            </div>
            {!c.nome || !c.telefone ? <button className="pf__aviso" onClick={() => setSec("dados")}><Ic d="M12 8v5m0 3v.01M12 3 2 21h20z" /><span>Complete seus dados para agilizar as próximas compras.</span><em>Completar →</em></button> : null}
          </div>}

          {sec === "pedidos" && <div className="pf__list">
            {peds === null ? <div className="pf__sk" /> : peds.length === 0 ? <div className="pf__vazio"><b>Nenhum pedido ainda</b><p>Quando você comprar com esta conta, os pedidos aparecem aqui.</p><Link className="btn btn--gold btn--sm" to="/camisas">Ver camisas</Link></div> :
              peds.map((o) => <Link key={o.id} className="pf__ped" to={`/pedido/${encodeURIComponent(o.id)}`}><div><b>{o.id}</b><small>{dataHora(o.criado)}</small></div><span className={"pf__st " + (COR_ST[o.status] || "")}>{stTxt(o.status)}</span><b>{brl(o.total)}</b></Link>)}
          </div>}

          {sec === "ind" && <Fidelidade soIndicacao />}

          {sec === "dados" && (<div className="pf__box"><Campo rotulo="Nome completo" v={nome} set={setNome} autoComplete="name" /><Campo rotulo="Telefone / WhatsApp" v={tel} set={(x) => setTel(fmtTel(x))} inputMode="tel" autoComplete="tel" /><label className="field"><span>E-mail</span><input value={c.email || ""} disabled /></label><Msg m={pm} />
          <button className="btn btn--gold" onClick={async () => { if (nome.trim().length < 3 || soDigitos(tel).length < 10) return setPm({ t: "Informe o nome completo e o telefone com DDD." }); try { await api.put("/api/conta", { nome: nome.trim(), tel: soDigitos(tel) }); await carregarConta(); setPm({ ok: true, t: "Dados salvos." }); } catch (er) { setPm({ t: er.message }); } }}>Salvar dados</button></div>)}

          {sec === "ends" && (<div className="pf__box">
            {ends.length ? <div className="pf__ends">{ends.map((x) => <div className="pf__end" key={x.id}><Ic d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" /><span><b>{x.rua}, {x.numero}{x.comp ? " - " + x.comp : ""}</b><small>{x.bairro} · {x.cidade}/{x.uf} · CEP {fmtCep(x.cep)}</small></span><button className="pf__x" onClick={async () => { try { await api.del(`/api/conta/enderecos/${x.id}`); await carregarConta(); toast("Endereço removido"); } catch (er) { toast(er.message); } }}>Remover</button></div>)}</div> : <p className="pf__mut">Nenhum endereço salvo. O endereço da sua próxima compra fica salvo aqui.</p>}
            {!fe ? <button className="btn btn--light" style={{ marginTop: 14 }} onClick={() => setFe(true)}>+ Adicionar endereço</button> :
            <div className="pf__form"><Campo rotulo="CEP" v={e.cep} set={cepChange} inputMode="numeric" maxLength={9} /><Campo rotulo="Rua" v={e.rua} set={k("rua")} /><div className="g2"><Campo rotulo="Número" v={e.num} set={k("num")} /><Campo rotulo="Complemento" v={e.comp} set={k("comp")} /></div><div className="g2"><Campo rotulo="Bairro" v={e.bairro} set={k("bairro")} /><Campo rotulo="Cidade" v={e.cidade} set={k("cidade")} /></div><Campo rotulo="UF" v={e.uf} set={k("uf")} maxLength={2} /><Msg m={em} />
              <div className="pf__row"><button className="btn btn--gold" onClick={async () => { try { await api.post("/api/conta/enderecos", { cep: soDigitos(e.cep), rua: e.rua.trim(), numero: e.num.trim(), comp: e.comp.trim(), bairro: e.bairro.trim(), cidade: e.cidade.trim(), uf: e.uf.trim().toUpperCase(), rotulo: "" }); await carregarConta(); setFe(false); setEm(null); toast("Endereço salvo"); } catch (er) { setEm({ t: er.message }); } }}>Salvar endereço</button><button className="btn btn--light" onClick={() => { setFe(false); setEm(null); }}>Cancelar</button></div></div>}</div>)}

          {sec === "seg" && (<div className="pf__box"><p className="pf__mut" style={{ marginBottom: 12 }}>Depois de trocar a senha, você entra de novo com a senha nova.</p><Campo rotulo="Senha atual" v={sa} set={setSa} type="password" autoComplete="current-password" /><Campo rotulo="Nova senha (10+ caracteres, com letras e números)" v={sn} set={setSn} type="password" autoComplete="new-password" /><Msg m={sm} />
          <button className="btn btn--gold" onClick={async () => { try { await api.post("/api/conta/senha", { atual: sa, nova: sn }); setSm({ ok: true, t: "Senha alterada. Entre de novo." }); await sair(); setTimeout(() => nav("/conta", { replace: true }), 900); } catch (er) { setSm({ t: er.message }); } }}>Trocar senha</button></div>)}

          {sec === "priv" && (<div className="pf__box"><p className="pf__mut" style={{ marginBottom: 14 }}>Você pode baixar tudo o que guardamos sobre você ou excluir a conta (LGPD).</p><Msg m={lm} />
          <div className="pf__row">
            <button className="btn btn--light" onClick={async () => { try { const d = await api.get("/api/conta/dados"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" })); a.download = "meus-dados-mjstore.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); } catch (er) { setLm({ t: er.message }); } }}>Baixar meus dados</button>
            <button className="btn btn--light pf__perigo" onClick={() => setFx(true)}>Excluir minha conta</button></div>
          {fx && <div className="pf__form"><Campo rotulo="Digite sua senha para excluir a conta" v={xs} set={setXs} type="password" /><button className="btn cfm__perigo" onClick={async () => { try { await api.del("/api/conta", { senha: xs }); await sair(); nav("/", { replace: true }); } catch (er) { setLm({ t: er.message }); } }}>Confirmar exclusão</button></div>}</div>)}
        </motion.div>
      </div>

      <Confirmar aberto={confSair} titulo="Sair da conta?" texto="Você vai precisar entrar de novo para ver seus pedidos e pontos. A sua sacola continua salva neste aparelho."
        icone={IconeSair} perigo confirmar="Sim, sair" cancelar="Continuar conectado" ocupado={saindo} onConfirmar={sairAgora} onFechar={() => setConfSair(false)} />
    </div>
  );
}

export function Conta() {
  const S = useLoja(); useEffect(() => { document.title = "Minha conta · MjStore"; }, []);
  if (!S.sessao.pronta) return <div className="load"><div className="ball" /></div>;
  // Isola as animações internas (abas, campos) da troca de página: ao trocar de "entrar" para "minha conta"
  // elas ficavam registradas na transição da rota e travavam a navegação depois do login.
  return <PresenceContext.Provider value={null}>{S.sessao.tipo === "cliente" ? <Painel /> : <Entrada />}</PresenceContext.Provider>;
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
