// Rotina do dia: o contador "x/y" que aparece em todas as abas, os avisos por horário e as pendências de ontem.
import { useEffect, useState } from "react";
import { ROTINA, AVISOS, IMPLEMENTACAO } from "./config2027";
import { useDados2027, salvarDia, hojeISO, somaDias, segundaDa, dataDe } from "./dados2027";
import { cores, Rotulo, inputStyle } from "./ui2027";
import { feriadoDe } from "./calendario2027";

// Dia útil = dia de pregão: segunda a sexta, fora dos feriados
export const ehDiaUtil = (iso) => { const w = dataDe(iso).getDay(); return w >= 1 && w <= 5 && !feriadoDe(iso); };
export const diaUtilAnterior = (iso) => { let d = somaDias(iso, -1); while (!ehDiaUtil(d)) d = somaDias(d, -1); return d; };
// último dia de pregão da semana (sexta, ou antes se a sexta for feriado)
const ehSexta = (iso) => { if (!ehDiaUtil(iso)) return false; let d = somaDias(iso, 1); while (dataDe(d).getDay() >= 1 && dataDe(d).getDay() <= 5) { if (ehDiaUtil(d)) return false; d = somaDias(d, 1); } return true; };

export function linhaDia(dados, data) {
  const d = (dados?.dias || []).find((x) => x.data === data);
  return d ? { ...d, rotina: d.rotina || {}, links: d.links || [] } : { data, disposicao: "", sono: "", emocional: "", frase: "", intencao: "", rotina: {}, pptLink: "", revisaoGeral: "", links: [] };
}

export function itensDoDia(dados, data) {
  const dia = linhaDia(dados, data);
  const trades = (dados?.trades || []).filter((t) => t.data === data);
  const anterior = diaUtilAnterior(data);
  const diaAnt = (dados?.dias || []).find((x) => x.data === anterior);
  const tradesAnt = (dados?.trades || []).filter((t) => t.data === anterior);
  const semana = (dados?.semanas || []).find((s) => s.inicio === segundaDa(data));
  const auto = {
    checkin: !!(dia.disposicao && dia.emocional),
    ontem: !diaAnt || diaAnt.rotina?.diario === true || tradesAnt.length > 0,
    diario: trades.length > 0,
    ppt: !!dia.pptLink,
    rev: semana?.revisada === "sim",
  };
  // fim de semana e feriado: só os itens de Estudos
  const pregao = ehDiaUtil(data);
  return ROTINA.filter((i) => (pregao ? !i.soSexta || ehSexta(data) : i.grupo === "Estudos")).map((i) => ({ ...i, feito: dia.rotina[i.id] === true || !!auto[i.id] }));
}

export function useRotinaHoje(dataRef) {
  const { dados } = useDados2027();
  const [agora, setAgora] = useState(hojeISO());
  useEffect(() => { const t = setInterval(() => setAgora(hojeISO()), 60000); return () => clearInterval(t); }, []);
  const hoje = dataRef || agora;
  const dia = linhaDia(dados, hoje);
  const itens = itensDoDia(dados, hoje);
  const feitos = itens.filter((i) => i.feito).length;

  // pendências do último dia útil (só se o app foi usado naquele dia)
  const anterior = diaUtilAnterior(hoje);
  const diaAnt = (dados?.dias || []).find((x) => x.data === anterior);
  const pendOntem = diaAnt ? itensDoDia(dados, anterior).filter((i) => !i.feito && diaAnt.rotina?.[i.id] !== "nao") : [];

  async function salvar(patch) { await salvarDia({ ...linhaDia(dados, hoje), ...patch }); }
  async function alternar(id) {
    const it = itens.find((i) => i.id === id);
    const r = { ...dia.rotina, [id]: !(dia.rotina[id] === true) };
    if (it?.auto && it.feito && dia.rotina[id] !== true) return; // marcado pelo app: não desmarca na mão
    try { await salvar({ rotina: r }); } catch { /* a tela já voltou; o erro aparece no topo */ }
  }
  async function resolverOntem(id, valor) {
    const d = linhaDia(dados, anterior);
    try { await salvarDia({ ...d, rotina: { ...d.rotina, [id]: valor === "fiz" ? true : "nao" } }); } catch { /* a tela já voltou */ }
  }
  return { hoje, dia, itens, feitos, total: itens.length, salvar, alternar, pendOntem, anterior, resolverOntem, dados };
}

/* ───────── contador do menu + popover + avisos (montado uma vez no App) ───────── */

let abrirPopoverExterno = () => {};
let abrirImplExterno = () => {};
// Botão "ler" do item da implementação: abre o texto por cima de qualquer aba.
export function BotaoLerImpl({ th }) {
  return (
    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); abrirImplExterno(); }}
      style={{ minHeight: 32, padding: "0 12px", borderRadius: 8, border: `1px solid ${th.accent}`, background: "transparent", color: th.accent, fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>ler</button>
  );
}
export function SeloRotina({ th }) {
  const { feitos, total, hoje } = useRotinaHoje();
  const c = cores(th);
  const ok = feitos === total;
  return (
    <span role="button" tabIndex={0} title="Rotina do dia"
      onClick={(e) => { e.stopPropagation(); abrirPopoverExterno(); }}
      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); abrirPopoverExterno(); } }}
      style={{ marginLeft: "auto", fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999,
        background: ok ? c.pos : c.ambBg, color: ok ? "#0C1513" : c.amb, border: ok ? 0 : `1px solid ${c.amb}55`, cursor: "pointer" }}>
      {feitos}/{total}
    </span>
  );
}

const hhmm = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
function lerVistos(data) { try { return JSON.parse(localStorage.getItem("avisos_2027_" + data)) || {}; } catch { return {}; } }
function gravarVistos(data, v) { try { localStorage.setItem("avisos_2027_" + data, JSON.stringify(v)); } catch { /* sem espaço */ } }

function notificar(titulo, corpo) {
  try { if (document.hidden && "Notification" in window && Notification.permission === "granted") new Notification(titulo, { body: corpo }); } catch { /* sem suporte */ }
}

export function AvisosRotina({ th, onIrPara }) {
  const c = cores(th);
  const r = useRotinaHoje();
  const [aviso, setAviso] = useState(null); // diario | fech | check
  const [popover, setPopover] = useState(false);
  const [relogio, setRelogio] = useState(hhmm());
  const [link, setLink] = useState("");
  const [salvando, setSalvando] = useState(false);
  abrirPopoverExterno = () => setPopover((x) => !x);
  const [impl, setImpl] = useState(false);
  abrirImplExterno = () => { setPopover(false); setImpl(true); };

  useEffect(() => { const t = setInterval(() => setRelogio(hhmm()), 20000); return () => clearInterval(t); }, []);

  const feito = (id) => r.itens.find((i) => i.id === id)?.feito;
  const pendentes = r.itens.filter((i) => !i.feito);

  useEffect(() => {
    if (aviso || !ehDiaUtil(r.hoje) || !r.dados) return;
    const v = lerVistos(r.hoje);
    const adiado = (k) => v[k] && v[k] !== true && v[k] > relogio;
    const ja = (k) => v[k] === true || adiado(k);
    if (relogio >= AVISOS.diario && !feito("diario") && !ja("diario")) { setAviso("diario"); notificar("14h30 · Diário de trades", "Hora de registrar os trades do dia."); return; }
    if (relogio >= AVISOS.fechamento && !feito("ppt") && !ja("fech")) { setAviso("fech"); notificar("18h · Fechamento do dia", "Vídeo de fechamento e PPT do dia."); return; }
    if (relogio >= AVISOS.checklist && pendentes.length > 0 && !ja("check")) { setAviso("check"); notificar("Checklist do dia", `Faltam ${pendentes.length} itens.`); }
  }, [relogio, r.dados, r.hoje, aviso, pendentes.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const fechar = (k, adiarMin) => {
    const v = lerVistos(r.hoje);
    if (adiarMin) { const d = new Date(Date.now() + adiarMin * 60000); v[k] = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; }
    else v[k] = true;
    gravarVistos(r.hoje, v);
    setAviso(null);
  };

  async function salvarPpt() {
    setSalvando(true);
    try {
      await r.salvar({ pptLink: link || r.dia.pptLink, rotina: { ...r.dia.rotina, video: r.dia.rotina.video === true || feito("video") } });
      const v = lerVistos(r.hoje); v.fech = true; gravarVistos(r.hoje, v);
      setAviso("check");
    } finally { setSalvando(false); }
  }

  const caixa = { width: "100%", maxWidth: 540, maxHeight: "90vh", overflowY: "auto", padding: 28, boxSizing: "border-box", borderRadius: 20, background: th.surface, border: `1px solid ${th.border2 || th.border}`, display: "flex", flexDirection: "column", gap: 12, color: th.text };
  const fundo = { position: "fixed", inset: 0, zIndex: 250, background: "rgba(0,0,0,0.62)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 };
  const btn = (primario) => ({ minHeight: 46, padding: "0 18px", borderRadius: 12, border: primario ? 0 : `1px solid ${th.border}`, background: primario ? th.accent : th.resumeBg, color: primario ? "#fff" : th.textSub, fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" });

  const ListaItens = ({ itens }) => itens.map((i) => (
    <label key={i.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 12px", borderRadius: 10, background: th.resumeBg, fontSize: 14, cursor: "pointer", minHeight: 44, boxSizing: "border-box" }}>
      <input type="checkbox" checked={i.feito} onChange={() => r.alternar(i.id)} style={{ width: 18, height: 18, accentColor: th.accent }} />
      <span style={{ flex: 1, color: i.feito ? th.textMuted : th.text, textDecoration: i.feito ? "line-through" : "none" }}>{i.label}</span>
      {i.id === "impl" ? <BotaoLerImpl th={th} /> : <span style={{ fontSize: 11, color: th.textMuted }}>{i.nota || i.grupo}</span>}
    </label>
  ));

  const grupos = [...new Set(r.itens.map((i) => i.grupo))];

  return (
    <>
      {popover && (
        <div onClick={() => setPopover(false)} style={{ position: "fixed", inset: 0, zIndex: 240 }}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Rotina do dia"
            style={{ position: "fixed", ...(window.innerWidth <= 760 ? { left: 10, right: 10, bottom: 84 } : { top: 84, left: 240, width: 380 }), maxHeight: "75vh", overflowY: "auto", padding: 18, boxSizing: "border-box", borderRadius: 16, background: th.surface, border: `1px solid ${th.border2 || th.border}`, boxShadow: "0 18px 40px rgba(0,0,0,0.45)", display: "flex", flexDirection: "column", gap: 8, color: th.text }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <strong style={{ fontSize: 15 }}>Rotina do dia</strong>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", color: th.accent }}>{r.feitos}/{r.total}</span>
            </div>
            <div style={{ height: 6, borderRadius: 999, background: th.resumeBg }}><div style={{ height: "100%", width: `${(r.feitos / r.total) * 100}%`, borderRadius: 999, background: c.pos }} /></div>
            {grupos.map((g) => (
              <div key={g} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <Rotulo th={th} style={{ marginTop: 8 }}>{g}</Rotulo>
                <ListaItens itens={r.itens.filter((i) => i.grupo === g)} />
              </div>
            ))}
            <p style={{ margin: "6px 0 0", fontSize: 12, color: th.textMuted }}>O que sobrar hoje aparece amanhã no pré, antes de liberar o pregão.</p>
            <button onClick={() => { setPopover(false); onIrPara?.("Hoje"); }} style={{ ...btn(false), minHeight: 40, marginTop: 4 }}>Abrir o Hoje</button>
          </div>
        </div>
      )}

      {impl && (
        <div role="dialog" aria-modal="true" aria-label="Implementação da rotina de estudos" onClick={() => setImpl(false)} style={{ ...fundo, zIndex: 270 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ ...caixa, maxWidth: 680, gap: 14 }}>
            <Rotulo th={th} style={{ color: th.accent }}>Implementação · rotina de estudos</Rotulo>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>1. Por que eu quero fazer isso</p>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: th.textSub }}>{IMPLEMENTACAO.porque}</p>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>2. O obstáculo mais provável</p>
            <ul style={{ margin: 0, paddingLeft: 22, fontSize: 15, lineHeight: 1.6, color: th.textSub }}>{IMPLEMENTACAO.obstaculos.map((o) => <li key={o}>{o}</li>)}</ul>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>3. Se acontecer, vou fazer</p>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: th.textSub }}>{IMPLEMENTACAO.seAcontecer}</p>
            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <button style={{ ...btn(true), flex: 1 }} onClick={() => { if (!feito("impl")) r.alternar("impl"); setImpl(false); }}>{feito("impl") ? "Fechar" : "Li. Marcar como feito"}</button>
              {!feito("impl") && <button style={btn(false)} onClick={() => setImpl(false)}>Fechar</button>}
            </div>
          </div>
        </div>
      )}

      {aviso === "diario" && (
        <div role="dialog" aria-modal="true" aria-label="Aviso do diário" style={fundo}>
          <div style={caixa}>
            <Rotulo th={th} style={{ color: th.accent }}>14h30 · Diário</Rotulo>
            <p style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Hora do diário de trades</p>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: th.textSub }}>Registre cada trade com as contas em que entrou. Se não operou, marque o diário como feito.</p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button style={{ ...btn(true), flex: 1 }} onClick={() => { fechar("diario"); onIrPara?.("Diário"); }}>Abrir diário</button>
              <button style={btn(false)} onClick={() => { r.alternar("diario"); fechar("diario"); }}>Não operei hoje</button>
              <button style={btn(false)} onClick={() => fechar("diario", 15)}>Em 15 min</button>
            </div>
          </div>
        </div>
      )}

      {aviso === "fech" && (
        <div role="dialog" aria-modal="true" aria-label="Fechamento do dia" style={fundo}>
          <div style={caixa}>
            <Rotulo th={th} style={{ color: th.accent }}>18h · Fechamento do dia</Rotulo>
            <p style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Vídeo de fechamento e PPT</p>
            <p style={{ margin: 0, fontSize: 15, color: th.textSub }}>Entradas feitas, não feitas e melhorias para amanhã. Teto de 20 minutos.</p>
            <ListaItens itens={r.itens.filter((i) => i.id === "video")} />
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 700 }}>Link do PPT do dia
              <input value={link} placeholder={r.dia.pptLink || "https://claude.ai/artifact/…"} onChange={(e) => setLink(e.target.value)} style={inputStyle(th)} />
            </label>
            <div style={{ display: "flex", gap: 10 }}>
              <button disabled={salvando || !(link || r.dia.pptLink)} style={{ ...btn(true), flex: 1, opacity: link || r.dia.pptLink ? 1 : 0.5 }} onClick={salvarPpt}>{salvando ? "Salvando…" : "Salvar link do PPT"}</button>
              <button style={btn(false)} onClick={() => fechar("fech")}>Depois</button>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: th.textMuted }}>Salvou o link → abre o checklist do dia. Sem link, o checklist abre sozinho às {AVISOS.checklist.replace(":", "h")}.</p>
          </div>
        </div>
      )}

      {aviso === "check" && (
        <div role="dialog" aria-modal="true" aria-label="Checklist do dia" style={fundo}>
          <div style={{ ...caixa, borderColor: c.amb }}>
            <Rotulo th={th} style={{ color: c.amb }}>Checklist do dia · {r.feitos}/{r.total}</Rotulo>
            <p style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 800 }}>{pendentes.length === 0 ? "Tudo feito hoje" : pendentes.length === 1 ? "Falta 1 item" : `Faltam ${pendentes.length} itens`}</p>
            <ListaItens itens={r.itens.filter((i) => !i.feito)} />
            <button style={{ ...btn(true), marginTop: 6 }} onClick={() => fechar("check")}>Fechar</button>
            <p style={{ margin: 0, fontSize: 12, color: th.textMuted }}>O que ficar sem marcar aparece no pré do próximo dia útil, antes de liberar o pregão.</p>
          </div>
        </div>
      )}
    </>
  );
}
