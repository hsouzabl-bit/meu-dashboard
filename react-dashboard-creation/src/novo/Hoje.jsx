import { useEffect, useState } from "react";
import {
  ITENS_PRE, ITENS_POS, LEMBRETES, CARTA_STOP, PERGUNTA_DO_ZERO, PAUSA_STOP_MIN, CARTA_TRAVA_SEG, LEMBRETE_TRAVA_SEG,
  STOPS_POR_CONTA, CHECKLIST,
} from "./config2027";
import { fmtDataLonga, MODO_LOCAL, useDados2027, recarregar2027 } from "./dados2027";
import { useRotinaHoje, ehDiaUtil } from "./Rotina2027";
import { rDoTrade, resumo, contasDoDia, focoDaSemanaAtual } from "./calculos2027";
import { cores, MONO, fmtR, fmtReais, corDe, Card, Rotulo, Pilula, inputStyle } from "./ui2027";

const lerLS = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const gravarLS = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem espaço */ } };

export default function Hoje({ th, onIrPara }) {
  const c = cores(th);
  const r = useRotinaHoje();
  const { erro } = useDados2027();
  const { hoje, dia, itens, dados } = r;
  const contas = dados?.contas || [];
  const tradesHoje = (dados?.trades || []).filter((t) => t.data === hoje && t.onde !== "REPLAY");
  const foco = focoDaSemanaAtual(dados, hoje);

  // lembrete do dia: uma vez por dia, botão travado por 20s
  const [lembrete, setLembrete] = useState(() => lerLS("lembrete_lido_" + hoje) !== "1");
  const [trava, setTrava] = useState(LEMBRETE_TRAVA_SEG);
  useEffect(() => { if (!lembrete || trava <= 0) return; const t = setTimeout(() => setTrava(trava - 1), 1000); return () => clearTimeout(t); }, [lembrete, trava]);

  // fase do dia
  const liberado = dia.rotina?.liberado === true;
  const [fase, setFase] = useState(() => { const h = new Date().getHours(); return h >= 14 ? "pos" : "pre"; });
  useEffect(() => { if (liberado && fase === "pre" && new Date().getHours() < 14) setFase("pregao"); }, [liberado]); // eslint-disable-line react-hooks/exhaustive-deps

  // check-in (texto: salva no botão)
  const [form, setForm] = useState(null);
  const f = form || { disposicao: dia.disposicao, sono: dia.sono, emocional: dia.emocional, frase: dia.frase, intencao: dia.intencao };
  const alterado = !!form;
  const [salvando, setSalvando] = useState(false);
  const [retorno, setRetorno] = useState(null); // { ok, txt }
  const hora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  async function salvarCheckin() {
    setSalvando(true); setRetorno(null);
    try { await r.salvar({ ...f }); setForm(null); setRetorno({ ok: true, txt: `Salvo na planilha às ${hora()} ✓` }); }
    catch (e) { setRetorno({ ok: false, txt: "Não salvou. Tenta de novo." }); }
    finally { setSalvando(false); }
  }
  const checkinSalvo = !!(dia.disposicao && dia.emocional);

  // pausa depois do stop
  const [pausaAte, setPausaAte] = useState(() => Number(lerLS("pausa_stop_ate") || 0));
  const [agora, setAgora] = useState(Date.now());
  const [carta, setCarta] = useState(null); // timestamp de abertura
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t); }, []);
  const restante = Math.max(0, Math.round((pausaAte - agora) / 1000));
  const travaCarta = carta ? Math.max(0, CARTA_TRAVA_SEG - Math.round((agora - carta) / 1000)) : 0;
  function registrarStop() {
    const ate = Date.now() + PAUSA_STOP_MIN * 60000;
    gravarLS("pausa_stop_ate", String(ate)); setPausaAte(ate); setCarta(Date.now());
  }
  const relogio = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  // PPT
  const [ppt, setPpt] = useState("");

  const pendOk = r.pendOntem.length === 0;
  const preOk = ITENS_PRE.every((id) => itens.find((i) => i.id === id)?.feito) && !!(dia.disposicao && dia.emocional);
  const pronto = preOk && pendOk;

  // por conta, hoje
  const porConta = contasDoDia(dados, hoje);
  const furia = porConta.some((k) => k.furia);
  const res = resumo(tradesHoje);

  const textoResumo = [
    `${fmtDataLonga(hoje)}`,
    `Check-in: disposição ${dia.disposicao || "—"} · sono ${dia.sono || "—"}h · emocional ${dia.emocional || "—"}${dia.frase ? ` · "${dia.frase}"` : ""}`,
    dia.intencao ? `Intenção: ${dia.intencao}` : null,
    `Trades: ${res.n} (${res.ganhos} G · ${res.perdas} L · ${res.zeros} 0x0) · R do dia ${fmtR(res.r)}`,
    `Precisão ${res.n ? `${tradesHoje.reduce((s, t) => s + (t.precisao || 0), 0)}/${5 * res.n}` : "—"} · trades limpos ${res.limpos}/${res.n} · dia de fúria: ${furia ? "sim" : "não"}`,
    ...tradesHoje.sort((a, b) => (a.hora > b.hora ? 1 : -1)).map((t) => `  ${t.hora} ${t.setup} ${t.direcao} ${t.tag} · ${fmtR(rDoTrade(t))} · ${t.precisao}/5${t.precisao < 5 ? ` (falhou: ${CHECKLIST.filter((_, i) => t.checklist && !t.checklist[i]).join(", ")})` : ""}`),
    `Contas: ${porConta.map((k) => `${k.conta} ${fmtReais(k.reais)} (${k.n}/${k.max} trades · ${k.stops}/${STOPS_POR_CONTA} stops)`).join(" · ")}`,
    `Rotina: ${r.feitos}/${r.total}${itens.filter((i) => !i.feito).length ? ` · faltou: ${itens.filter((i) => !i.feito).map((i) => i.label).join(", ")}` : ""}`,
    dia.pptLink ? `PPT: ${dia.pptLink}` : null,
  ].filter(Boolean).join("\n");
  const [copiado, setCopiado] = useState(false);

  const escala = (campo) => (
    <div style={{ display: "flex", gap: 6 }}>
      {[1, 2, 3, 4, 5].map((n) => <Pilula key={n} th={th} ativo={String(f[campo]) === String(n)} onClick={() => setForm({ ...f, [campo]: String(n) })} style={{ minWidth: 44 }}>{n}</Pilula>)}
    </div>
  );
  const linhaCheck = (id) => {
    const i = itens.find((x) => x.id === id); if (!i) return null;
    return (
      <label key={id} style={{ display: "flex", gap: 12, alignItems: "center", padding: 14, borderRadius: 12, background: th.resumeBg, fontSize: 15, cursor: "pointer", minHeight: 48, boxSizing: "border-box" }}>
        <input type="checkbox" checked={i.feito} onChange={() => r.alternar(id)} style={{ width: 20, height: 20, accentColor: th.accent }} />
        <span style={{ flex: 1 }}>{i.label}</span><span style={{ fontSize: 12, color: th.textMuted }}>{i.nota}</span>
      </label>
    );
  };
  const btnPrim = { minHeight: 48, padding: "0 20px", borderRadius: 12, border: 0, background: th.accent, color: "#fff", fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, color: th.text }}>
      {erro && <p style={{ margin: 0, padding: "10px 14px", borderRadius: 10, background: c.negBg, color: c.neg, fontSize: 13, fontWeight: 700 }}>{erro} <button onClick={recarregar2027} style={{ background: "none", border: 0, color: "inherit", textDecoration: "underline", cursor: "pointer", fontWeight: 800 }}>recarregar</button></p>}
      {MODO_LOCAL && <p style={{ margin: 0, padding: "10px 14px", borderRadius: 10, background: c.ambBg, color: c.amb, fontSize: 13, fontWeight: 700 }}>Modo de teste: os dados ficam só neste navegador até a planilha 2027 ser ligada.</p>}

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 14 }}>
        <div>
          <Rotulo th={th} style={{ color: th.accent }}>Hoje · {fmtDataLonga(hoje)}</Rotulo>
          <h1 style={{ margin: "6px 0 0", fontSize: 34, fontWeight: 800 }}>{ehDiaUtil(hoje) ? "Dia de trabalho" : "Fim de semana"}</h1>
        </div>
        <div role="tablist" style={{ display: "flex", gap: 6 }}>
          {[["pre", "Pré-mercado"], ["pregao", "Pregão"], ["pos", "Pós-mercado"]].map(([id, l]) => <Pilula key={id} th={th} ativo={fase === id} onClick={() => setFase(id)}>{l}</Pilula>)}
        </div>
      </div>

      {foco && (
        <div style={{ padding: "14px 18px", borderRadius: 14, background: th.navActiveBg || th.resumeBg, border: `1px solid ${th.border2 || th.border}`, display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
          <Rotulo th={th} style={{ color: th.accent }}>Foco da semana</Rotulo>
          <span style={{ fontSize: 16, fontWeight: 700 }}>{foco}</span>
        </div>
      )}

      {fase === "pre" && (
        <>
          {r.pendOntem.length > 0 && (
            <Card th={th} style={{ background: c.ambBg, borderColor: c.amb + "66", display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <Rotulo th={th} style={{ color: c.amb }}>Pendências de {fmtDataLonga(r.anterior).split(",")[0].toLowerCase()} · {r.anterior.split("-").reverse().slice(0, 2).join("/")}</Rotulo>
                <span style={{ fontSize: 13, color: c.amb }}>resolva cada uma pra liberar o pregão</span>
              </div>
              {r.pendOntem.map((i) => (
                <div key={i.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, background: th.surface, fontSize: 15 }}>
                  <span style={{ flex: 1, minWidth: 180 }}>{i.label}</span>
                  <Pilula th={th} onClick={() => r.resolverOntem(i.id, "fiz")}>Fiz agora</Pilula>
                  <Pilula th={th} cor={c.neg} onClick={() => r.resolverOntem(i.id, "nao")}>Não fiz</Pilula>
                </div>
              ))}
            </Card>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(330px, 100%), 1fr))", gap: 16 }}>
            <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Rotulo th={th} style={{ color: th.accent }}>Check-in</Rotulo>
              <div><p style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 700 }}>Disposição</p>{escala("disposicao")}</div>
              <div><p style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 700 }}>Emocional</p>{escala("emocional")}</div>
              <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: 10 }}>
                <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 700 }}>Sono (h)<input value={f.sono || ""} onChange={(e) => setForm({ ...f, sono: e.target.value })} inputMode="decimal" style={{ ...inputStyle(th), fontFamily: MONO }} /></label>
                <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 700 }}>Uma frase sobre como estou<input value={f.frase || ""} onChange={(e) => setForm({ ...f, frase: e.target.value })} style={inputStyle(th)} /></label>
              </div>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 700 }}>Intenção do dia<textarea rows={2} value={f.intencao || ""} onChange={(e) => setForm({ ...f, intencao: e.target.value })} style={{ ...inputStyle(th), padding: 12, resize: "vertical" }} /></label>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button disabled={!alterado || salvando} onClick={salvarCheckin} style={{ ...btnPrim, opacity: alterado ? 1 : 0.5 }}>{salvando ? "Salvando…" : !alterado && checkinSalvo ? "Check-in salvo ✓" : "Salvar check-in"}</button>
                {alterado ? <span style={{ fontSize: 13, fontWeight: 700, color: c.amb }}>alterações não salvas</span>
                  : retorno ? <span style={{ fontSize: 13, fontWeight: 700, color: retorno.ok ? c.pos : c.neg }}>{retorno.txt}</span>
                  : checkinSalvo ? <span style={{ fontSize: 13, color: th.textMuted }}>já está na planilha (aba Dias)</span> : null}
              </div>
            </Card>
            <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Rotulo th={th} style={{ color: th.accent }}>Antes de abrir a plataforma</Rotulo>
              {ITENS_PRE.map(linhaCheck)}
              <button onClick={() => { if (pronto) { r.salvar({ rotina: { ...dia.rotina, liberado: true } }); setFase("pregao"); } }}
                style={{ ...btnPrim, marginTop: 6, background: pronto ? th.accent : th.border2 || th.border, cursor: pronto ? "pointer" : "not-allowed" }}>
                {pronto ? "Liberar pregão" : !pendOk ? "Resolva as pendências de ontem" : "Complete o check-in e o pré pra liberar"}
              </button>
              {"Notification" in window && Notification.permission === "default" && (
                <button onClick={() => Notification.requestPermission()} style={{ background: "none", border: 0, color: th.textMuted, textDecoration: "underline", cursor: "pointer", fontSize: 13, alignSelf: "flex-start", padding: 0 }}>Ativar avisos do navegador (14h30, 18h, 18h30)</button>
              )}
            </Card>
          </div>
        </>
      )}

      {fase === "pregao" && (
        <>
          <Card th={th} style={{ background: th.navActiveBg || th.resumeBg }}>
            <p style={{ margin: 0, fontSize: 22, fontWeight: 800, lineHeight: 1.35 }}>{PERGUNTA_DO_ZERO}</p>
            <p style={{ margin: "8px 0 0", fontSize: 14, color: th.textSub }}>Posições até 12h45 · tudo zerado às 14h · pausa de {PAUSA_STOP_MIN} min depois de cada stop</p>
          </Card>
          {restante > 0 && !carta && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "14px 18px", borderRadius: 14, background: c.negBg, border: `1px solid ${c.neg}55`, color: c.neg, fontWeight: 700 }}>
              <span>Pausa depois do stop: sem novas entradas até o fim do tempo</span><span style={{ fontFamily: MONO, fontSize: 20 }}>{relogio(restante)}</span>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(220px, 100%), 1fr))", gap: 12 }}>
            {porConta.map((k) => (
              <Card key={k.conta} th={th} style={{ display: "flex", flexDirection: "column", gap: 10, padding: 18, borderColor: k.furia ? c.neg : th.border }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><strong>{k.conta}</strong><span style={{ fontSize: 13, color: th.textMuted }}>R: R$ {k.r}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 15 }}>
                  <span style={{ color: k.n >= k.max ? c.neg : th.text }}>trades {k.n}/{k.max}</span>
                  <span style={{ color: k.stops >= STOPS_POR_CONTA ? c.neg : th.textSub }}>stops {k.stops}/{STOPS_POR_CONTA}</span>
                  <span style={{ color: corDe(k.reais, c, th) }}>{fmtReais(k.reais)}</span>
                </div>
              </Card>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button onClick={registrarStop} style={{ minHeight: 48, padding: "0 20px", borderRadius: 12, border: `1px solid ${c.neg}66`, background: c.negBg, color: c.neg, fontSize: 15, fontWeight: 800, cursor: "pointer" }}>Tomei um stop</button>
            <button onClick={() => onIrPara?.("Diário")} style={{ minHeight: 48, padding: "0 20px", borderRadius: 12, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.text, fontSize: 15, fontWeight: 700, cursor: "pointer" }}>Registrar trade no diário</button>
          </div>
        </>
      )}

      {fase === "pos" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(330px, 100%), 1fr))", gap: 16 }}>
          <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Rotulo th={th} style={{ color: th.accent }}>Fechar o dia</Rotulo>
            {ITENS_POS.map(linhaCheck)}
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 700 }}>Link do PPT do dia
              <div style={{ display: "flex", gap: 8 }}>
                <input value={ppt} placeholder={dia.pptLink || "https://claude.ai/artifact/…"} onChange={(e) => setPpt(e.target.value)} style={inputStyle(th)} />
                <button disabled={!ppt} onClick={async () => { await r.salvar({ pptLink: ppt }); setPpt(""); }} style={{ ...btnPrim, minHeight: 42, opacity: ppt ? 1 : 0.5 }}>Salvar</button>
              </div>
            </label>
            {dia.pptLink && <a href={dia.pptLink} target="_blank" rel="noreferrer" style={{ fontSize: 13, color: th.accent }}>abrir PPT do dia</a>}
            <div style={{ display: "flex", justifyContent: "space-between", padding: 14, borderRadius: 12, background: furia ? c.negBg : c.posBg, fontSize: 15 }}>
              <span>Dia de fúria</span><strong style={{ color: furia ? c.neg : c.pos }}>{furia ? "Sim" : "Não"} · automático</strong>
            </div>
          </Card>
          <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Rotulo th={th} style={{ color: th.accent }}>Resumo para o Claude</Rotulo>
            <pre style={{ margin: 0, padding: 16, borderRadius: 12, background: th.bg, border: `1px solid ${th.border}`, fontFamily: MONO, fontSize: 12.5, lineHeight: 1.6, color: th.textSub, whiteSpace: "pre-wrap" }}>{textoResumo}</pre>
            <button onClick={() => { navigator.clipboard?.writeText(textoResumo).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); }); }} style={btnPrim}>{copiado ? "Copiado ✓" : "Copiar resumo"}</button>
            <p style={{ margin: 0, fontSize: 13, color: th.textMuted }}>Cola no chat pro pós-mercado.</p>
          </Card>
        </div>
      )}

      {lembrete && (
        <div role="dialog" aria-modal="true" aria-label="Lembrete do dia" style={{ position: "fixed", inset: 0, zIndex: 260, background: "rgba(0,0,0,0.86)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ width: "100%", maxWidth: 760, maxHeight: "92vh", overflowY: "auto", padding: 34, boxSizing: "border-box", borderRadius: 22, background: th.surface, border: `1px solid ${th.border2 || th.border}`, display: "flex", flexDirection: "column", gap: 16, color: th.text }}>
            <Rotulo th={th} style={{ color: th.accent }}>Antes de tudo</Rotulo>
            <ol style={{ margin: 0, paddingLeft: 26, display: "flex", flexDirection: "column", gap: 14, fontSize: 17, lineHeight: 1.55, color: th.textSub }}>
              {LEMBRETES.map(([b, resto], i) => <li key={i}><b style={{ color: th.text }}>{b}</b>{resto}</li>)}
            </ol>
            {foco && <p style={{ margin: 0, padding: "14px 16px", borderRadius: 12, background: th.navActiveBg || th.resumeBg, fontSize: 16 }}><b style={{ color: th.accent }}>Foco da semana:</b> {foco}</p>}
            <button disabled={trava > 0} onClick={() => { gravarLS("lembrete_lido_" + hoje, "1"); setLembrete(false); }}
              style={{ ...btnPrim, minHeight: 52, background: trava > 0 ? th.border2 || th.border : th.accent, color: trava > 0 ? th.textMuted : "#fff", cursor: trava > 0 ? "not-allowed" : "pointer" }}>
              {trava > 0 ? `Leia com calma · ${trava}s` : "Li. Começar o dia"}
            </button>
          </div>
        </div>
      )}

      {carta && (
        <div role="dialog" aria-modal="true" aria-label="Carta depois do stop" style={{ position: "fixed", inset: 0, zIndex: 260, background: "rgba(0,0,0,0.9)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ width: "100%", maxWidth: 680, maxHeight: "92vh", overflowY: "auto", padding: 32, boxSizing: "border-box", borderRadius: 22, background: th.surface, border: `1px solid ${c.neg}66`, display: "flex", flexDirection: "column", gap: 12, color: th.text }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><Rotulo th={th} style={{ color: c.neg }}>Depois do stop</Rotulo><span style={{ fontFamily: MONO, color: th.textSub }}>pausa {relogio(restante)}</span></div>
            <p style={{ margin: 0, fontSize: 19, fontWeight: 700, lineHeight: 1.5 }}>{CARTA_STOP.abertura}</p>
            {CARTA_STOP.paragrafos.map((p, i) => <p key={i} style={{ margin: 0, fontSize: 16, lineHeight: 1.6, color: th.textSub }}>{p}</p>)}
            <p style={{ margin: 0, fontSize: 15, fontStyle: "italic", color: th.textMuted }}>{CARTA_STOP.assinatura}</p>
            <button disabled={travaCarta > 0} onClick={() => setCarta(null)}
              style={{ ...btnPrim, marginTop: 8, background: travaCarta > 0 ? th.border2 || th.border : c.neg, color: travaCarta > 0 ? th.textMuted : "#1C1414", cursor: travaCarta > 0 ? "not-allowed" : "pointer" }}>
              {travaCarta > 0 ? `Fica aqui mais ${travaCarta}s` : "Li. Voltar pro pregão"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
