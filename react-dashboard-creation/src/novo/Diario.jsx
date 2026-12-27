import { useEffect, useMemo, useState } from "react";
import { SETUPS, FORA_DO_PLANO, ONDE, CHECKLIST, resultadoReais } from "./config2027";
import {
  useDados2027, recarregar2027, excluirTrade, carregarPrint, MODO_LOCAL,
  hojeISO, somaDias, segundaDa, dataDe, fmtDataLonga, fmtDataCurta, MESES, pad,
} from "./dados2027";
import RegistroTrade from "./RegistroTrade";
import { rDoTrade, reaisDoTrade, resumo, emAberto } from "./calculos2027";
import { cores, MONO, fmtR, fmtReais, corDe, Card, Rotulo, Pilula, Selo, corDaTag } from "./ui2027";

const PERIODOS = [["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"], ["30d", "30 dias"], ["ano", "Ano"]];

function intervalo(periodo, ref) {
  if (periodo === "dia") return [ref, ref];
  if (periodo === "semana") { const s = segundaDa(ref); return [s, somaDias(s, 6)]; }
  if (periodo === "mes") { const d = dataDe(ref); const ini = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`; const fim = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())}`; return [ini, fim]; }
  if (periodo === "30d") return [somaDias(ref, -29), ref];
  const y = ref.slice(0, 4); return [`${y}-01-01`, `${y}-12-31`];
}
function tituloPeriodo(periodo, ref, [ini, fim]) {
  if (periodo === "dia") return fmtDataLonga(ref);
  if (periodo === "mes") { const d = dataDe(ref); return `${MESES[d.getMonth()][0].toUpperCase()}${MESES[d.getMonth()].slice(1)} de ${d.getFullYear()}`; }
  if (periodo === "ano") return ref.slice(0, 4);
  return `${fmtDataCurta(ini)} a ${fmtDataCurta(fim)}`;
}
function andar(periodo, ref, dir) {
  if (periodo === "dia") { let d = somaDias(ref, dir); while ([0, 6].includes(dataDe(d).getDay())) d = somaDias(d, dir); return d; }
  if (periodo === "semana") return somaDias(ref, 7 * dir);
  if (periodo === "mes") { const d = dataDe(ref); d.setDate(1); d.setMonth(d.getMonth() + dir); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`; }
  if (periodo === "30d") return somaDias(ref, 30 * dir);
  return `${Number(ref.slice(0, 4)) + dir}-01-01`;
}

// fixoHoje: versão embutida no Hoje (só o dia de hoje, sem troca de período)
export default function Diario({ th, fixoHoje = false }) {
  const c = cores(th);
  const { dados, carregando, erro } = useDados2027();
  const [conta, setConta] = useState("Total");
  const [periodo, setPeriodo] = useState("dia");
  const [ref, setRef] = useState(() => { let d = hojeISO(); if (fixoHoje) return d; while ([0, 6].includes(dataDe(d).getDay())) d = somaDias(d, -1); return d; });
  const [filtroSetup, setFiltroSetup] = useState("");
  const [aberto, setAberto] = useState(null);
  const [editando, setEditando] = useState(null); // null | "novo" | trade

  const contas = dados?.contas || [];
  const [ini, fim] = intervalo(periodo, ref);

  const trades = useMemo(() => {
    const todos = (dados?.trades || []).filter((t) => t.data >= ini && t.data <= fim);
    return todos
      .filter((t) => (conta === "Replay" ? t.onde === "REPLAY" : t.onde !== "REPLAY"))
      .filter((t) => conta === "Total" || conta === "Replay" || (t.contas || []).some((k) => k.conta === conta))
      .filter((t) => !filtroSetup || t.setup === filtroSetup)
      .sort((a, b) => (a.data + a.hora < b.data + b.hora ? 1 : -1));
  }, [dados, ini, fim, conta, filtroSetup]);

  const contaFin = conta === "Total" ? null : conta;
  const res = resumo(trades, contaFin);
  const porSetup = useMemo(() => {
    const m = new Map();
    trades.forEach((t) => { const k = t.setup || "—"; if (!m.has(k)) m.set(k, []); m.get(k).push(t); });
    return [...m.entries()].map(([setup, ts]) => ({ setup, ...resumo(ts, contaFin) })).sort((a, b) => b.r - a.r);
  }, [trades, contaFin]);

  const contasChips = ["Total", ...contas.map((k) => k.conta), "Replay"];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, color: th.text }}>
      {MODO_LOCAL && !fixoHoje && (
        <p style={{ margin: 0, padding: "10px 14px", borderRadius: 10, background: c.ambBg, color: c.amb, fontSize: 13, fontWeight: 700 }}>
          Modo de teste: o que você registrar aqui fica só neste navegador. Quando a planilha 2027 for ligada, os dados passam a ir pra lá.
        </p>
      )}
      {erro && !fixoHoje && <p style={{ margin: 0, padding: "10px 14px", borderRadius: 10, background: c.negBg, color: c.neg, fontSize: 13, fontWeight: 700 }}>{erro} <button onClick={recarregar2027} style={{ background: "none", border: 0, color: "inherit", textDecoration: "underline", cursor: "pointer", fontWeight: 800 }}>tentar de novo</button></p>}

      {fixoHoje ? (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{contasChips.map((k) => <Pilula key={k} th={th} ativo={conta === k} onClick={() => setConta(k)}>{k}</Pilula>)}</div>
          <button onClick={() => setEditando("novo")} style={{ minHeight: 46, padding: "0 22px", borderRadius: 12, border: 0, background: th.accent, color: "#fff", fontSize: 15, fontWeight: 800, cursor: "pointer" }}>+ Registrar trade</button>
        </div>
      ) : (<>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 14 }}>
        <div>
          <Rotulo th={th} style={{ color: th.accent }}>Diário</Rotulo>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
            <button onClick={() => setRef(andar(periodo, ref, -1))} aria-label="Anterior" style={setaStyle(th)}>‹</button>
            <h1 style={{ margin: 0, fontSize: 30, fontWeight: 800 }}>{tituloPeriodo(periodo, ref, [ini, fim])}</h1>
            <button onClick={() => setRef(andar(periodo, ref, 1))} aria-label="Próximo" style={setaStyle(th)}>›</button>
            {carregando && <span style={{ fontSize: 12, color: th.textMuted }}>atualizando…</span>}
          </div>
        </div>
        <button onClick={() => setEditando("novo")} style={{ minHeight: 46, padding: "0 22px", borderRadius: 12, border: 0, background: th.accent, color: "#fff", fontSize: 15, fontWeight: 800, cursor: "pointer" }}>+ Registrar trade</button>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {contasChips.map((k) => <Pilula key={k} th={th} ativo={conta === k} onClick={() => setConta(k)}>{k}</Pilula>)}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          {PERIODOS.map(([id, l]) => <Pilula key={id} th={th} ativo={periodo === id} onClick={() => setPeriodo(id)}>{l}</Pilula>)}
          <input type="date" value={ref} onChange={(e) => e.target.value && setRef(e.target.value)} aria-label="Escolher data"
            style={{ minHeight: 40, padding: "0 10px", borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.text, fontFamily: MONO }} />
          <select value={filtroSetup} onChange={(e) => setFiltroSetup(e.target.value)} aria-label="Filtrar por setup"
            style={{ minHeight: 40, padding: "0 10px", borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.text, fontFamily: "inherit", fontWeight: 600 }}>
            <option value="">Todos os setups</option>
            {[...SETUPS.map((s) => s.nome), FORA_DO_PLANO].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      </>)}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(150px, 100%), 1fr))", gap: 10 }}>
        <Kpi th={th} rot="R" valor={fmtR(res.r)} cor={corDe(res.r, c, th)} sub={`${res.n} trade${res.n === 1 ? "" : "s"}`} />
        {<Kpi th={th} rot={contaFin ? `Resultado ${contaFin}` : "Resultado total"} valor={fmtReais(res.reais)} cor={corDe(res.reais, c, th)} sub="todas as contas somadas" subOculto={!!contaFin} />}
        <Kpi th={th} rot="Acerto" valor={res.n ? Math.round(res.acerto * 100) + "%" : "—"} sub={`${res.ganhos}G · ${res.perdas}L · ${res.zeros} 0x0`} />
        <Kpi th={th} rot="Precisão" valor={res.precisao === null ? "—" : Math.round(res.precisao * 100) + "%"} cor={res.precisao === 1 ? c.pos : res.precisao !== null && res.precisao < 0.8 ? c.neg : th.text} sub={`${res.limpos} de ${res.n} limpos`} />
      </div>

      {periodo !== "dia" && porSetup.length > 0 && (
        <Card th={th} style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", borderBottom: `1px solid ${th.border}` }}><Rotulo th={th}>Por setup</Rotulo></div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead><tr style={{ color: th.textMuted, fontSize: 11, letterSpacing: "0.08em" }}>
                {["SETUP", "TRADES", "R", "ACERTO", "PRECISÃO"].map((h, i) => <th key={h} style={{ textAlign: i ? "right" : "left", padding: "10px 18px", fontWeight: 800 }}>{h}</th>)}
              </tr></thead>
              <tbody>{porSetup.map((s) => (
                <tr key={s.setup} style={{ borderTop: `1px solid ${th.border}` }}>
                  <td style={{ padding: "10px 18px", fontWeight: 700 }}>{s.setup}</td>
                  <td style={{ padding: "10px 18px", textAlign: "right", fontFamily: MONO }}>{s.n}</td>
                  <td style={{ padding: "10px 18px", textAlign: "right", fontFamily: MONO, color: corDe(s.r, c, th) }}>{fmtR(s.r)}</td>
                  <td style={{ padding: "10px 18px", textAlign: "right", fontFamily: MONO }}>{Math.round(s.acerto * 100)}%</td>
                  <td style={{ padding: "10px 18px", textAlign: "right", fontFamily: MONO }}>{s.precisao === null ? "—" : Math.round(s.precisao * 100) + "%"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
      )}

      <Card th={th} style={{ padding: 0, overflow: "hidden" }}>
        {trades.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center", color: th.textSub }}>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{periodo === "dia" ? "Nenhum trade neste dia." : "Nenhum trade neste período."}</p>
            {periodo === "dia" && <p style={{ margin: "6px 0 0", fontSize: 14, color: th.textMuted }}>Dia sem trade é resultado.</p>}
          </div>
        ) : trades.map((t) => (
          <LinhaTrade key={t.id} th={th} c={c} t={t} contaFin={contaFin} mostrarData={periodo !== "dia"} aberto={aberto === t.id}
            onAbrir={() => setAberto(aberto === t.id ? null : t.id)} onEditar={() => setEditando(t)} />
        ))}
      </Card>

      {editando && (
        <RegistroTrade th={th} contas={contas} todosTrades={dados?.trades || []} trade={editando === "novo" ? null : editando} dataPadrao={periodo === "dia" ? ref : hojeISO()}
          onFechar={() => setEditando(null)} onSalvo={(t) => { setEditando(null); setAberto(t.id); if (periodo === "dia" && !fixoHoje) setRef(t.data); }} />
      )}
    </div>
  );
}

const setaStyle = (th) => ({ width: 38, height: 38, borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.textSub, fontSize: 18, cursor: "pointer" });

function Kpi({ th, rot, valor, cor, sub, subOculto }) {
  return (
    <div style={{ padding: "14px 16px", borderRadius: 14, background: th.cardBg || th.surface, border: `1px solid ${th.border}` }}>
      <Rotulo th={th}>{rot}</Rotulo>
      <p style={{ margin: "4px 0 0", fontFamily: MONO, fontSize: 22, fontWeight: 700, color: cor || th.text }}>{valor}</p>
      {sub && !subOculto && <p style={{ margin: "2px 0 0", fontSize: 12, color: th.textMuted }}>{sub}</p>}
    </div>
  );
}

function LinhaTrade({ th, c, t, contaFin, mostrarData, aberto, onAbrir, onEditar }) {
  const r = rDoTrade(t);
  const reais = reaisDoTrade(t, contaFin);
  const [corTag, fundoTag] = corDaTag(t.tag, c);
  const onde = ONDE.find((o) => o.id === t.onde);
  return (
    <div style={{ borderTop: `1px solid ${th.border}` }}>
      <button type="button" onClick={onAbrir} aria-expanded={aberto}
        style={{ width: "100%", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: "14px 18px", background: aberto ? th.resumeBg : "transparent", border: 0, color: th.text, cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
        <span style={{ fontFamily: MONO, fontSize: 13, color: th.textMuted, minWidth: mostrarData ? 100 : 48 }}>{mostrarData ? `${fmtDataCurta(t.data)} · ` : ""}{t.hora || "--:--"}</span>
        <span style={{ fontWeight: 800, minWidth: 120 }}>{t.setup || "—"}</span>
        <span style={{ fontSize: 13, color: t.direcao === "compra" ? c.pos : c.neg }}>{t.direcao === "compra" ? "▲ compra" : "▼ venda"}</span>
        <Selo texto={t.tag || "—"} cor={corTag} fundo={fundoTag} />
        {onde && <Selo texto={onde.tag} cor={th.textSub} fundo={th.resumeBg} style={{ border: `1px solid ${th.border}` }} />}
        {emAberto(t) ? <span style={{ marginLeft: "auto" }}><Selo texto="EM ABERTO · falta a saída" cor={c.amb} fundo={c.ambBg} /></span> :
        <span style={{ marginLeft: "auto", display: "flex", gap: 18, alignItems: "baseline", fontFamily: MONO }}>
          <span style={{ fontSize: 13, color: t.precisao === 5 ? c.pos : c.amb }}>{t.precisao}/5</span>
          <span style={{ fontSize: 14, color: corDe(reais, c, th), minWidth: 90, textAlign: "right" }}>{fmtReais(reais)}</span>
          <span style={{ fontSize: 17, fontWeight: 700, color: corDe(r, c, th), minWidth: 64, textAlign: "right" }}>{fmtR(r)}</span>
        </span>}
      </button>
      {aberto && <PainelTrade th={th} c={c} t={t} onEditar={onEditar} />}
    </div>
  );
}

export function PainelTrade({ th, c, t, onEditar }) {
  const [img, setImg] = useState(null);
  const [carregandoImg, setCarregandoImg] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    let vivo = true;
    if (t.printId) { setCarregandoImg(true); carregarPrint(t.printId).then((u) => vivo && setImg(u)).catch(() => {}).finally(() => vivo && setCarregandoImg(false)); }
    return () => { vivo = false; };
  }, [t.printId]);
  const setup = SETUPS.find((s) => s.nome === t.setup);
  const linha = (rot, val) => val ? <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}><span style={{ color: th.textMuted, fontWeight: 700 }}>{rot}: </span>{val}</p> : null;
  return (
    <div style={{ padding: "4px 18px 18px", background: th.resumeBg, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))", gap: 16 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {linha("Stop · alvo · resultado", `${t.stopPts ?? "—"} · ${t.alvoPts ?? "—"} · ${t.resultadoPts ?? "—"} pts`)}
        {linha("MEN · MEP", t.men !== null || t.mep !== null ? `${t.men ?? "—"} · ${t.mep ?? "—"} pts` : "")}
        {linha("Contas", (t.contas || []).map((k) => `${k.conta} ${k.ctts}ctt (${fmtReais(resultadoReais(t.resultadoPts || 0, k.ctts))})`).join(" · "))}
        {setup && linha("Filtros", setup.filtros.filter((_, i) => t.filtros?.[i]).join(" · ") || "nenhum")}
        {t.tags && (t.tags.t20 || t.tags.m2) && linha("Tags", [t.tags.t20 && `20+ barras: ${t.tags.t20 === "sim" ? "sim" : "não"}`, t.tags.m2 && `entrada M2: ${t.tags.m2 === "sim" ? "sim" : "não"}`].filter(Boolean).join(" · "))}
        {linha("Emocional", (t.emocional || []).join(", "))}
        {linha("Saída", [t.saidaDetalhe, t.rxr].filter(Boolean).join(" · "))}
        {t.precisao < 5 && linha("Falhou", CHECKLIST.filter((_, i) => t.checklist && !t.checklist[i]).join(", "))}
        {t.erroTipo && linha(`Erro ${t.erroTipo.toLowerCase()}`, t.erroDesc || "—")}
        {t.descricao && <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{t.descricao}</p>}
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button onClick={onEditar} style={{ minHeight: 38, padding: "0 16px", borderRadius: 10, border: `1px solid ${emAberto(t) ? th.accent : th.border2 || th.border}`, background: emAberto(t) ? th.accent : th.surface, color: emAberto(t) ? "#fff" : th.text, fontWeight: 700, cursor: "pointer" }}>{emAberto(t) ? "Registrar saída" : "Editar"}</button>
          {!confirmar
            ? <button onClick={() => setConfirmar(true)} style={{ minHeight: 38, padding: "0 16px", borderRadius: 10, border: `1px solid ${th.border}`, background: "none", color: c.neg, fontWeight: 700, cursor: "pointer" }}>Excluir</button>
            : <button disabled={excluindo} onClick={async () => { setExcluindo(true); try { await excluirTrade(t.id); } catch { setExcluindo(false); setConfirmar(false); } }} style={{ minHeight: 38, padding: "0 16px", borderRadius: 10, border: 0, background: c.neg, color: "#1C1414", fontWeight: 800, cursor: "pointer" }}>{excluindo ? "Excluindo…" : "Confirmar exclusão"}</button>}
        </div>
      </div>
      <div style={{ minHeight: 160, borderRadius: 12, border: `1px solid ${th.border}`, background: th.bg, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        {img ? <button type="button" onClick={() => setZoom(true)} aria-label="Ampliar print" style={{ display: "block", padding: 0, border: 0, background: "none", cursor: "zoom-in" }}><img src={img} alt={`Print do trade ${t.setup} ${t.hora}`} style={{ maxWidth: "100%", display: "block" }} /></button>
          : <span style={{ color: th.textMuted, fontSize: 14 }}>{carregandoImg ? "carregando print…" : "sem print"}</span>}
      </div>
      {zoom && img && (
        <div role="dialog" aria-modal="true" aria-label="Print ampliado" onClick={() => setZoom(false)}
          style={{ position: "fixed", inset: 0, zIndex: 320, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, cursor: "zoom-out" }}>
          <img src={img} alt="Print ampliado" style={{ maxWidth: "100%", maxHeight: "100%" }} />
        </div>
      )}
    </div>
  );
}
