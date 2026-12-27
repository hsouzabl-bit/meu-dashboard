import { useEffect, useRef, useState } from "react";
import {
  SETUPS, FORA_DO_PLANO, ONDE, EMOCIONAL, SAIDA_PASSIVA, SAIDA_ATIVA, RXR, CHECKLIST, ERRO_TIPOS,
  cttsPadrao, riscoReais, resultadoReais, calcularTag, calcularChecklist, fatorR, REPLAY_CONTA, TAGS_SETUP,
} from "./config2027";
import { salvarTrade, enviarPrint, carregarPrint, comprimirImagem, fmtDataLonga } from "./dados2027";
import { cores, MONO, fmtR, fmtReais, corDe, Rotulo, Pilula, Selo, corDaTag, inputStyle, useMobile } from "./ui2027";

function contasDoOnde(onde, contas) {
  if (onde === "REPLAY") return [REPLAY_CONTA];
  if (onde === "MESAS") return contas.filter((c) => c.soMesas);
  return contas;
}

function novoTrade(data, contas) {
  return {
    id: "", data, hora: "", setup: "", direcao: "compra", stopPts: "", alvoPts: "", resultadoPts: "", men: "", mep: "",
    onde: "TODAS", contas: contas.map((c) => ({ conta: c.conta, ctts: null, stop: null })),
    regras: [], filtros: [], tags: {}, tag: "", emocional: [], descricao: "", saida: "PASSIVA", saidaDetalhe: "", rxr: "",
    checklist: [], precisao: 0, erroTipo: "", erroDesc: "", printId: "",
  };
}

export default function RegistroTrade({ th, contas: contasReais, trade, dataPadrao, onFechar, onSalvo, todosTrades = [] }) {
  const contas = [...contasReais, REPLAY_CONTA];
  const c = cores(th);
  const mobile = useMobile();
  const [t, setT] = useState(() => {
    if (!trade) return novoTrade(dataPadrao, contas);
    // contas que não estavam no trade entram desligadas (ctts 0) para poder editar
    const doTrade = trade.contas || [];
    return { ...trade, contas: contas.map((k) => doTrade.find((x) => x.conta === k.conta) || { conta: k.conta, ctts: null, stop: null }) };
  });
  const [passo, setPasso] = useState(() => (trade && (trade.resultadoPts === null || trade.resultadoPts === "") ? 2 : 1));
  const [arquivo, setArquivo] = useState(null);
  const [previa, setPrevia] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [arrastando, setArrastando] = useState(false);
  const inputArquivo = useRef(null);

  const set = (p) => setT((x) => ({ ...x, ...p }));
  const setup = SETUPS.find((s) => s.nome === t.setup);

  // print já salvo
  useEffect(() => {
    let vivo = true;
    if (t.printId && !arquivo) carregarPrint(t.printId).then((u) => { if (vivo) setPrevia(u); }).catch(() => {});
    return () => { vivo = false; };
  }, [t.printId, arquivo]);

  // Esc fecha. Se já tiver algo preenchido, o 1º Esc avisa e o 2º fecha (pra não perder o registro sem querer).
  const inicial = useRef(JSON.stringify(t));
  const [avisoEsc, setAvisoEsc] = useState(false);
  const refEsc = useRef({});
  refEsc.current = { sujo: JSON.stringify(t) !== inicial.current || !!arquivo, avisoEsc, onFechar };
  useEffect(() => {
    let timer;
    const tecla = (e) => {
      if (e.key !== "Escape") return;
      const { sujo, avisoEsc: jaAvisou, onFechar: fechar } = refEsc.current;
      if (!sujo || jaAvisou) { fechar(); return; }
      setAvisoEsc(true); clearTimeout(timer); timer = setTimeout(() => setAvisoEsc(false), 3000);
    };
    window.addEventListener("keydown", tecla);
    return () => { window.removeEventListener("keydown", tecla); clearTimeout(timer); };
  }, []);

  // Ctrl+V em qualquer lugar do registro
  useEffect(() => {
    const colar = (e) => {
      const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
      if (item) { e.preventDefault(); usarArquivo(item.getAsFile()); }
    };
    window.addEventListener("paste", colar);
    return () => window.removeEventListener("paste", colar);
  }, []);

  async function usarArquivo(f) {
    if (!f || !f.type.startsWith("image/")) return;
    setArquivo(f);
    try { const { previa: p } = await comprimirImagem(f); setPrevia(p); } catch { setErro("Não consegui ler a imagem."); }
  }

  const tradesDoDia = todosTrades.filter((x) => x.data === t.data && x.onde !== "REPLAY");
  // contas ativas conforme "onde entrou"
  const ativas = contasDoOnde(t.onde, contas).map((k) => k.conta);
  const linhasContas = (t.onde === "REPLAY" ? [REPLAY_CONTA] : contasReais).map((k) => {
    const v = t.contas.find((x) => x.conta === k.conta) || { conta: k.conta };
    const stop = Number(v.stop) || Number(t.stopPts) || 0;
    const fator = fatorR(k, t, tradesDoDia);
    const ctts = v.ctts !== null && v.ctts !== undefined && v.ctts !== "" ? Number(v.ctts) : cttsPadrao(k, stop, fator);
    const risco = riscoReais(stop, ctts);
    return { cfg: k, fator, ativa: ativas.includes(k.conta), stop, ctts, risco, acimaR: risco > k.r, resultado: resultadoReais(Number(t.resultadoPts) || 0, ctts), stopEditado: v.stop, cttsEditado: v.ctts };
  });
  const setConta = (nome, campo, valor) => set({ contas: t.contas.map((x) => (x.conta === nome ? { ...x, [campo]: valor === "" ? null : valor } : x)) });

  const stopN = Number(t.stopPts) || 0;
  const resN = Number(t.resultadoPts) || 0;
  const rTrade = stopN > 0 ? resN / stopN : 0;
  const totalReais = linhasContas.filter((l) => l.ativa).reduce((s, l) => s + l.resultado, 0);
  const riscoTotal = linhasContas.filter((l) => l.ativa).reduce((s, l) => s + l.risco, 0);

  const tag = t.setup === FORA_DO_PLANO ? "FORA DO PLANO" : calcularTag(t.setup, t.regras, t.filtros);
  const contasGravar = linhasContas.filter((l) => l.ativa).map((l) => ({ conta: l.cfg.conta, ctts: l.ctts, stop: l.stop }));
  const tFinal = { ...t, tag, contas: contasGravar, alvoPts: t.alvoPts === "" ? t.stopPts : t.alvoPts };
  const checks = calcularChecklist(tFinal, contas, tradesDoDia);
  const precisao = checks.filter(Boolean).length;

  const faltando = [];
  if (!t.hora) faltando.push("horário");
  if (!stopN) faltando.push("stop");
  const semResultado = t.resultadoPts === "" || t.resultadoPts === null || t.resultadoPts === undefined;
  if (!t.setup) faltando.push("setup");

  async function gravar(soEntrada = false) {
    if (!soEntrada && semResultado) faltando.push("resultado");
    if (faltando.length) { setErro("Falta preencher: " + faltando.join(", ") + "."); return; }
    setSalvando(true); setErro("");
    try {
      let printId = t.printId;
      if (arquivo) printId = await enviarPrint(arquivo, t.data);
      const salvo = await salvarTrade({ ...tFinal, printId, checklist: checks, precisao, erroTipo: precisao < 5 ? t.erroTipo : "", erroDesc: precisao < 5 ? t.erroDesc : "" });
      onSalvo?.(salvo);
    } catch (e) {
      setErro("Não salvou: " + (e.message || e) + ". Nada foi perdido, tenta de novo.");
    } finally { setSalvando(false); }
  }

  const campo = (rotulo, chave, extra = {}) => (
    <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 700, color: th.textSub }}>
      {rotulo}
      <input value={t[chave] ?? ""} onChange={(e) => set({ [chave]: e.target.value })} style={{ ...inputStyle(th), fontFamily: extra.mono ? MONO : "inherit" }} {...extra.props} />
    </label>
  );

  const [corTag, fundoTag] = corDaTag(tag, c);

  return (
    <div role="dialog" aria-modal="true" aria-label="Registrar trade"
      onDragOver={(e) => { e.preventDefault(); setArrastando(true); }} onDragLeave={() => setArrastando(false)}
      onDrop={(e) => { e.preventDefault(); setArrastando(false); usarArquivo(e.dataTransfer.files?.[0]); }}
      style={{ position: "fixed", inset: 0, zIndex: 280, background: "rgba(0,0,0,0.62)", display: "flex", justifyContent: "center", alignItems: "flex-start", overflowY: "auto", padding: mobile ? "8px 6px 90px" : "28px 16px" }}>
      <div style={{ width: "100%", maxWidth: 1000, background: th.surface, border: `1px solid ${th.border}`, borderRadius: mobile ? 16 : 20, padding: mobile ? 14 : 24, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 18, color: th.text }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <Rotulo th={th} style={{ color: th.accent }}>{trade ? "Editar trade" : "Registrar trade"}</Rotulo>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
              <input type="date" value={t.data} onChange={(e) => set({ data: e.target.value })} style={{ ...inputStyle(th), width: 170, fontFamily: MONO }} />
              <span style={{ fontSize: 15, color: th.textSub }}>{t.data ? fmtDataLonga(t.data) : ""}</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["1 · Entrada", "2 · Saída"].map((l, i) => (
              <Pilula key={l} th={th} ativo={passo === i + 1} onClick={() => setPasso(i + 1)}>{l}</Pilula>
            ))}
            <button type="button" onClick={onFechar} aria-label="Fechar" style={{ width: 40, height: 40, borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.textSub, fontSize: 20, cursor: "pointer" }}>×</button>
          </div>
        </div>

        {passo === 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(130px, 100%), 1fr))", gap: 12 }}>
              {campo("Horário", "hora", { mono: true, props: { type: "time" } })}
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 700, color: th.textSub, gridColumn: "span 2" }}>
                Direção
                <div style={{ display: "flex", gap: 6 }}>
                  <Pilula th={th} ativo={t.direcao === "compra"} cor={c.pos} onClick={() => set({ direcao: "compra" })} style={{ flex: 1 }}>▲ Compra</Pilula>
                  <Pilula th={th} ativo={t.direcao === "venda"} cor={c.neg} onClick={() => set({ direcao: "venda" })} style={{ flex: 1 }}>▼ Venda</Pilula>
                </div>
              </div>
              {campo("Stop (pts)", "stopPts", { mono: true, props: { inputMode: "numeric" } })}
              {campo("Alvo (pts) · 1x1", "alvoPts", { mono: true, props: { inputMode: "numeric", placeholder: t.stopPts || "= stop" } })}
            </div>
            {stopN > 500 && <p style={{ margin: 0, padding: "10px 14px", borderRadius: 10, background: c.negBg, color: c.neg, fontSize: 14, fontWeight: 700 }}>Stop acima de 500 pontos: fora da regra geral.</p>}

            <div>
              <Rotulo th={th} style={{ marginBottom: 8 }}>Onde entrou</Rotulo>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {ONDE.map((o) => <Pilula key={o.id} th={th} ativo={t.onde === o.id} onClick={() => set({ onde: o.id })}>{o.label}</Pilula>)}
              </div>
            </div>

            {(
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(210px, 100%), 1fr))", gap: 10 }}>
                {linhasContas.map((l) => (
                  <div key={l.cfg.conta} style={{ padding: 14, borderRadius: 12, background: l.ativa ? th.resumeBg : th.bg, border: `1px solid ${l.ativa ? th.border2 || th.border : th.border}`, opacity: l.ativa ? 1 : 0.5, display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ fontWeight: 800 }}>{l.cfg.conta}</span>
                      <span style={{ fontSize: 12, color: l.fator < 1 ? c.amb : th.textMuted }}>{l.fator < 1 ? "0,5R (gain no 1º)" : `R: ${fmtReais(l.cfg.r).replace("+", "")}`}</span>
                    </div>
                    {l.ativa ? (
                      <>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, fontWeight: 800, color: th.textMuted }}>CTTS
                            <input value={l.cttsEditado ?? ""} placeholder={String(l.ctts)} onChange={(e) => setConta(l.cfg.conta, "ctts", e.target.value)} inputMode="numeric" style={{ ...inputStyle(th), minHeight: 36, fontFamily: MONO }} />
                          </label>
                          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, fontWeight: 800, color: th.textMuted }}>STOP
                            <input value={l.stopEditado ?? ""} placeholder={String(stopN || "")} onChange={(e) => setConta(l.cfg.conta, "stop", e.target.value)} inputMode="numeric" style={{ ...inputStyle(th), minHeight: 36, fontFamily: MONO }} />
                          </label>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontFamily: MONO }}>
                          <span style={{ color: l.acimaR ? c.neg : th.textSub }}>risco R$ {Math.round(l.risco)}{l.acimaR ? " · acima do R" : ""}</span>
                          <span style={{ color: corDe(l.resultado, c, th) }}>{fmtReais(l.resultado)}</span>
                        </div>
                      </>
                    ) : <span style={{ fontSize: 13, color: th.textMuted }}>não entra neste trade</span>}
                  </div>
                ))}
              </div>
            )}
            {t.onde === "REPLAY" && <p style={{ margin: 0, fontSize: 13, color: th.textMuted }}>Replay fica fora das metas e dos números ao vivo; aparece no botão Replay do Diário e do Painel.</p>}

            <div style={{ height: 1, background: th.border, margin: "4px 0" }} />
            <div>
              <Rotulo th={th} style={{ marginBottom: 8 }}>Setup</Rotulo>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {SETUPS.map((s) => <Pilula key={s.nome} th={th} ativo={t.setup === s.nome} onClick={() => set({ setup: s.nome, regras: s.regras.map(() => false), filtros: [false, false, false, false], tags: {} })}>{s.nome}</Pilula>)}
                <Pilula th={th} ativo={t.setup === FORA_DO_PLANO} cor={c.neg} onClick={() => set({ setup: FORA_DO_PLANO, regras: [], filtros: [] })}>{FORA_DO_PLANO}</Pilula>
              </div>
            </div>

            {setup && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))", gap: 12 }}>
                {[["Regras · todas obrigatórias", "regras", setup.regras], ["Filtros · mínimo 2 de 4", "filtros", setup.filtros]].map(([rot, chave, itens]) => {
                  const marcados = (t[chave] || []).filter(Boolean).length;
                  const ok = chave === "regras" ? marcados === itens.length : marcados >= 2;
                  return (
                    <div key={chave} style={{ padding: 16, borderRadius: 14, background: th.resumeBg, border: `1px solid ${th.border}`, display: "flex", flexDirection: "column", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}><Rotulo th={th}>{rot}</Rotulo><span style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: ok ? c.pos : c.neg }}>{marcados}/{itens.length}</span></div>
                      {itens.map((txt, i) => (
                        <label key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, lineHeight: 1.4, cursor: "pointer", padding: "6px 0" }}>
                          <input type="checkbox" checked={!!t[chave]?.[i]} onChange={() => { const a = itens.map((_, j) => !!t[chave]?.[j]); a[i] = !a[i]; set({ [chave]: a }); }} style={{ width: 18, height: 18, marginTop: 1, accentColor: th.accent }} />
                          {txt}
                        </label>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}

            {(TAGS_SETUP[t.setup] || []).length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
                {TAGS_SETUP[t.setup].map((tg) => (
                  <div key={tg.id} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 14, fontWeight: 700 }}>{tg.label}</span>
                    {[["sim", "Sim"], ["nao", "Não"]].map(([v, l]) => (
                      <Pilula key={v} th={th} ativo={(t.tags || {})[tg.id] === v} onClick={() => set({ tags: { ...(t.tags || {}), [tg.id]: (t.tags || {})[tg.id] === v ? undefined : v } })} style={{ minHeight: 36 }}>{l}</Pilula>
                    ))}
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Rotulo th={th}>Classificação</Rotulo>
              <Selo texto={t.setup ? tag : "—"} cor={corTag} fundo={fundoTag} style={{ fontSize: 13, padding: "5px 12px" }} />
            </div>

            <div>
              <Rotulo th={th} style={{ marginBottom: 8 }}>Como você estava (até 3)</Rotulo>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {EMOCIONAL.map((e) => {
                  const on = t.emocional.includes(e.nome);
                  const cor = e.tom === "bom" ? c.pos : e.tom === "medio" ? c.amb : c.neg;
                  return <Pilula key={e.nome} th={th} ativo={on} cor={cor} onClick={() => set({ emocional: on ? t.emocional.filter((x) => x !== e.nome) : t.emocional.length < 3 ? [...t.emocional, e.nome] : t.emocional })}>{e.nome}</Pilula>;
                })}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))", gap: 12 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 700, color: th.textSub }}>
                Descrição
                <textarea rows={4} value={t.descricao} onChange={(e) => set({ descricao: e.target.value })} style={{ ...inputStyle(th), padding: 12, lineHeight: 1.5, resize: "vertical" }} />
              </label>

            </div>
          </div>
        )}

        {passo === 2 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))", gap: 12 }}>
            {campo("Resultado (pts)", "resultadoPts", { mono: true, props: { inputMode: "numeric", placeholder: "ex.: 300 ou -250" } })}
            {campo("MEN (pts)", "men", { mono: true, props: { inputMode: "numeric" } })}
            {campo("MEP (pts)", "mep", { mono: true, props: { inputMode: "numeric" } })}
          </div>
        )}
        {passo === 2 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))", gap: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <Rotulo th={th} style={{ marginBottom: 8 }}>Como saiu</Rotulo>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <Pilula th={th} ativo={t.saida === "PASSIVA"} onClick={() => set({ saida: "PASSIVA", saidaDetalhe: "" })}>Alvo ou stop</Pilula>
                  <Pilula th={th} ativo={t.saida === "ATIVA"} onClick={() => set({ saida: "ATIVA", saidaDetalhe: "" })}>Gerenciamento ativo</Pilula>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {(t.saida === "ATIVA" ? SAIDA_ATIVA : SAIDA_PASSIVA).map((s) => (
                  <Pilula key={s} th={th} ativo={t.saidaDetalhe === s} cor={s === "Saída fora do plano" ? c.neg : undefined} onClick={() => set({ saidaDetalhe: s })}>{s}</Pilula>
                ))}
              </div>
              <div>
                <Rotulo th={th} style={{ marginBottom: 8 }}>RxR · opcional</Rotulo>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {RXR.map((r) => <Pilula key={r} th={th} ativo={t.rxr === r} onClick={() => set({ rxr: t.rxr === r ? "" : r })}>{r}</Pilula>)}
                </div>
              </div>
            </div>
            <div style={{ padding: 18, borderRadius: 14, background: th.resumeBg, border: `1px solid ${th.border}`, display: "flex", flexDirection: "column", gap: 8 }}>
              <Rotulo th={th}>Checklist de precisão · automático</Rotulo>
              {CHECKLIST.map((nome, i) => (
                <div key={nome} style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", borderRadius: 10, background: th.bg, fontSize: 14 }}>
                  <span>{nome}</span><span style={{ fontWeight: 800, color: checks[i] ? c.pos : c.neg }}>{checks[i] ? "ok" : "falhou"}</span>
                </div>
              ))}
              <p style={{ margin: "6px 0 0", fontFamily: MONO, fontSize: 15, fontWeight: 700 }}>Precisão {precisao}/5{precisao === 5 ? " · trade limpo" : ""}</p>
              {precisao < 5 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
                  <Rotulo th={th}>O erro foi</Rotulo>
                  <div style={{ display: "flex", gap: 6 }}>{ERRO_TIPOS.map((e) => <Pilula key={e} th={th} ativo={t.erroTipo === e} cor={c.neg} onClick={() => set({ erroTipo: e })}>{e}</Pilula>)}</div>
                  <textarea rows={3} placeholder="O que aconteceu, em uma frase" value={t.erroDesc} onChange={(e) => set({ erroDesc: e.target.value })} style={{ ...inputStyle(th), padding: 12, resize: "vertical" }} />
                </div>
              )}
            </div>
          </div>
        )}

        {passo === 2 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 700, color: th.textSub }}>
                Print do trade (Ctrl+V)
                <div onClick={() => inputArquivo.current?.click()}
                  style={{ flex: 1, minHeight: 150, borderRadius: 12, border: `2px dashed ${arrastando ? th.accent : th.border2 || th.border}`, background: th.bg, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", overflow: "hidden" }}>
                  {previa ? <img src={previa} alt="Print do trade" style={{ maxWidth: "100%", maxHeight: 260, display: "block" }} />
                    : <span style={{ padding: 16, textAlign: "center", color: th.textMuted, fontWeight: 600 }}>Ctrl+V para colar, arraste a imagem ou clique para escolher</span>}
                </div>
                {previa && <button type="button" onClick={() => { setArquivo(null); setPrevia(null); set({ printId: "" }); }} style={{ alignSelf: "flex-start", background: "none", border: 0, color: c.neg, fontWeight: 700, cursor: "pointer", padding: 0 }}>remover print</button>}
                <input ref={inputArquivo} type="file" accept="image/*" hidden onChange={(e) => usarArquivo(e.target.files?.[0])} />
              </div>
        )}

        {avisoEsc && <p style={{ margin: 0, padding: "10px 14px", borderRadius: 10, background: c.ambBg, color: c.amb, fontWeight: 700, fontSize: 14 }}>Aperte Esc de novo para fechar sem salvar.</p>}
        {erro && <p style={{ margin: 0, padding: "10px 14px", borderRadius: 10, background: c.negBg, color: c.neg, fontWeight: 700, fontSize: 14 }}>{erro}</p>}

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 22, padding: "16px 20px", borderRadius: 16, background: th.resumeBg, border: `1px solid ${th.border}` }}>
          <div><Rotulo th={th}>R do trade</Rotulo><p style={{ margin: "4px 0 0", fontFamily: MONO, fontSize: 22, fontWeight: 700, color: corDe(rTrade, c, th) }}>{stopN ? fmtR(rTrade) : "—"}</p></div>
          {<div><Rotulo th={th}>Resultado total</Rotulo><p style={{ margin: "4px 0 0", fontFamily: MONO, fontSize: 22, fontWeight: 700, color: corDe(totalReais, c, th) }}>{fmtReais(totalReais)}</p></div>}
          {<div><Rotulo th={th}>Risco somado</Rotulo><p style={{ margin: "4px 0 0", fontFamily: MONO, fontSize: 17, fontWeight: 700 }}>R$ {Math.round(riscoTotal).toLocaleString("pt-BR")}</p></div>}
          <div style={{ marginLeft: "auto", display: "flex", gap: 10 }}>
            <button type="button" onClick={() => (passo === 1 ? onFechar() : setPasso(passo - 1))} style={{ minHeight: 44, padding: "0 18px", borderRadius: 12, border: `1px solid ${th.border2 || th.border}`, background: "none", color: th.textSub, fontSize: 14, fontWeight: 700, cursor: "pointer" }}>{passo === 1 ? "Cancelar" : "Voltar"}</button>
            {passo === 1 && <button type="button" disabled={salvando} onClick={() => gravar(true)} style={{ minHeight: 44, padding: "0 18px", borderRadius: 12, border: `1px solid ${th.accent}`, background: "none", color: th.accent, fontSize: 14, fontWeight: 800, cursor: "pointer" }}>Salvar entrada</button>}
            <button type="button" disabled={salvando} onClick={() => (passo < 2 ? setPasso(passo + 1) : gravar())} style={{ minHeight: 44, padding: "0 22px", borderRadius: 12, border: 0, background: th.accent, color: "#fff", fontSize: 14, fontWeight: 800, cursor: salvando ? "wait" : "pointer", opacity: salvando ? 0.7 : 1 }}>{salvando ? "Salvando…" : passo < 2 ? "Saída →" : "Gravar"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
