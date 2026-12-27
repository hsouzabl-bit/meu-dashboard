// Dashboard: o resumo visual de tudo, em poucos números.
import { useMemo, useState } from "react";
import { ROTINA } from "./config2027";
import { useDados2027, hojeISO, somaDias, segundaDa, dataDe, fmtDataCurta, MESES, pad } from "./dados2027";
import { rDoTrade, reaisDoTrade, resumo, furiaDoDia, rotinaDoDia, diasUteis, tradesAoVivo, tomPrecisao, focoDaSemanaAtual } from "./calculos2027";
import { cores, MONO, fmtR, fmtReais, corDe, Card, Rotulo, Pilula } from "./ui2027";

const fimDoMes = (y, m) => `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}`;

export default function Dashboard2027({ th }) {
  const c = cores(th);
  const { dados } = useDados2027();
  const [per, setPer] = useState("mes");
  const [diaSel, setDiaSel] = useState(null);
  const [abertas, setAbertas] = useState({});
  const hoje = hojeISO();
  const d0 = dataDe(hoje), y = d0.getFullYear(), m = d0.getMonth() + 1;
  const q = Math.floor((m - 1) / 3);
  const iniTri = `${y}-${pad(q * 3 + 1)}-01`, fimTri = fimDoMes(y, q * 3 + 3);
  const [ini, fim] = per === "mes" ? [`${y}-${pad(m)}-01`, fimDoMes(y, m)] : [iniTri, fimTri];
  const mes = per === "mes";

  const trades = useMemo(() => (dados?.trades || []).filter((t) => t.onde !== "REPLAY" && t.data >= ini && t.data <= fim), [dados, ini, fim]);
  const r = resumo(trades);
  const uteisTotal = diasUteis(ini, fim);
  const uteisPassados = uteisTotal.filter((d) => d <= hoje);
  const ritmo = uteisPassados.length ? (r.r / uteisPassados.length) * uteisTotal.length : 0;
  const [metaMin, metaMax] = mes ? [3, 6] : [9, 18];
  const escala = Math.max(mes ? 8 : 24, Math.ceil(Math.max(r.r, ritmo) + 1));
  const pct = (v) => Math.max(0, Math.min(100, (v / escala) * 100));

  const usados = uteisPassados.filter((d) => (dados?.dias || []).some((x) => x.data === d));
  const rot = usados.map((d) => rotinaDoDia(dados, d));
  const completos = rot.filter((x) => x.completa).length;
  const rotPct = usados.length ? completos / usados.length : null;
  const esquecidos = ROTINA.map((it) => ({ nome: it.label, n: rot.filter((x) => x.itens.some((i) => i.id === it.id && !i.feito)).length }))
    .filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 2);
  const furias = uteisPassados.filter((d) => furiaDoDia(dados, d)).length;

  // sequência de trades limpos (do mais recente para trás) e recorde do trimestre
  const doTri = (dados?.trades || []).filter((t) => t.onde !== "REPLAY" && t.data >= iniTri && t.data <= fimTri).sort((a, b) => (a.data + a.hora > b.data + b.hora ? 1 : -1));
  let seq = 0; for (let i = doTri.length - 1; i >= 0 && doTri[i].precisao === 5; i--) seq++;
  let recorde = 0, corrente = 0; doTri.forEach((t) => { corrente = t.precisao === 5 ? corrente + 1 : 0; recorde = Math.max(recorde, corrente); });

  // trimestre em quadrados
  const meses = [0, 1, 2].map((k) => {
    const mm = q * 3 + 1 + k;
    const dias = diasUteis(`${y}-${pad(mm)}-01`, fimDoMes(y, mm)).map((d) => {
      const ts = tradesAoVivo(dados, d); const rr = resumo(ts);
      const futuro = d > hoje;
      const tom = futuro ? "futuro" : rr.n ? tomPrecisao(rr.precisao) : "vazio";
      const texto = `${fmtDataCurta(d)} · ${rr.n ? `${fmtR(rr.r)} · precisão ${Math.round(rr.precisao * 100)}% · ${rr.n} trade${rr.n > 1 ? "s" : ""}` : futuro ? "ainda não" : "sem trade"}`;
      return { d, tom, texto };
    });
    const rMes = resumo((dados?.trades || []).filter((t) => t.onde !== "REPLAY" && t.data.startsWith(`${y}-${pad(mm)}`)));
    return { nome: MESES[mm - 1].toUpperCase(), dias, r: rMes.n ? fmtR(rMes.r) : "—", rv: rMes.r, n: rMes.n };
  });
  const corTom = { pos: dark(th) ? "#2E7D57" : "#7BC79F", amb: dark(th) ? "#8A6B2A" : "#E2C27A", neg: dark(th) ? "#8A3B3B" : "#E39A92", vazio: th.resumeBg, futuro: "transparent" };

  // caminho do trimestre (R acumulado por dia útil)
  const uteisTri = diasUteis(iniTri, fimTri);
  let acc = 0;
  const pontos = uteisTri.filter((d) => d <= hoje).map((d) => { acc += tradesAoVivo(dados, d).reduce((s, t) => s + rDoTrade(t), 0); return acc; });
  const W = 520, H = 200, X0 = 36, X1 = 470, Y0 = 170, Y1 = 24;
  const topoY = Math.max(20, Math.ceil(Math.max(acc, ...pontos, 0) + 2));
  const yMax = Math.max(topoY, 20), yMin = Math.min(0, Math.floor(Math.min(0, ...pontos)));
  const sx = (i) => X0 + (i / Math.max(1, uteisTri.length - 1)) * (X1 - X0);
  const sy = (v) => Y0 - ((v - yMin) / (yMax - yMin)) * (Y0 - Y1);
  const linha = pontos.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
  const ritmoTri = pontos.length ? (acc / pontos.length) * uteisTri.length : 0;
  const marcas = [0, 1, 2].map((k) => uteisTri.findIndex((d) => d.startsWith(`${y}-${pad(q * 3 + 1 + k)}`)));

  // contas
  const contas = (dados?.contas || []).map((k) => {
    const ts = trades.filter((t) => (t.contas || []).some((x) => x.conta === k.conta));
    const rr = resumo(ts, k.conta);
    // progresso até a meta: tudo que já foi registrado na conta (todas as datas) + o que já tinha antes do app
    const acumulado = (k.saldoInicial || 0) + (dados?.trades || []).filter((t) => t.onde !== "REPLAY" && (t.contas || []).some((x) => x.conta === k.conta)).reduce((s2, t) => s2 + reaisDoTrade(t, k.conta), 0);
    return { ...k, ts, rr, rConta: k.r ? rr.reais / k.r : 0, acumulado };
  });

  const sextaDaSemana = somaDias(segundaDa(hoje), 4);
  const melhoriasAbertas = (dados?.melhorias || []).filter((x) => (x.status || "aberta") === "aberta").length;
  const foco = focoDaSemanaAtual(dados, hoje);
  const nomeMes = MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1);

  const hero = { padding: "26px 28px", borderRadius: 20, background: th.navActiveBg || th.resumeBg, border: `1px solid ${th.border2 || th.border}`, display: "flex", flexDirection: "column", gap: 18 };
  const numGrande = { fontSize: 72, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.02em" };
  const trilho = { position: "relative", height: 14, borderRadius: 999, background: th.bg, border: `1px solid ${th.border}` };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, color: th.text }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 14 }}>
        <div>
          <Rotulo th={th} style={{ color: th.accent }}>Dashboard</Rotulo>
          <h1 style={{ margin: "6px 0 0", fontSize: 34, fontWeight: 800 }}>{mes ? `${nomeMes} de ${y}` : `${q + 1}º trimestre de ${y}`}</h1>
          <p style={{ margin: "4px 0 0", fontSize: 15, color: th.textMuted }}>dia útil {uteisPassados.length} de {uteisTotal.length}{mes ? "" : " · avaliação no fim do trimestre"}</p>
        </div>
        <div style={{ display: "flex", gap: 6 }}>{[["mes", "Mês"], ["tri", "Trimestre"]].map(([id, l]) => <Pilula key={id} th={th} ativo={per === id} onClick={() => setPer(id)}>{l}</Pilula>)}</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(360px, 100%), 1fr))", gap: 16 }}>
        <div style={hero}>
          <Rotulo th={th}>{mes ? "R do mês" : "R do trimestre"}</Rotulo>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap" }}>
            <span style={{ ...numGrande, color: r.r >= metaMin ? c.pos : r.r < 0 ? c.neg : c.amb }}>{fmtR(r.r)}</span>
            {uteisPassados.length > 0 && <span style={{ fontSize: 16, color: th.textSub }}>no ritmo de fechar com {fmtR(Math.round(ritmo * 10) / 10)}</span>}
          </div>
          <div>
            <div style={trilho}>
              <div style={{ position: "absolute", top: 0, bottom: 0, left: `${pct(metaMin)}%`, width: `${pct(metaMax) - pct(metaMin)}%`, background: c.posBg, borderRadius: 999 }} />
              <div style={{ position: "absolute", top: 3, bottom: 3, left: 3, width: `calc(${pct(Math.max(0, r.r))}% - 6px)`, background: c.pos, borderRadius: 999 }} />
              <div style={{ position: "absolute", top: -5, width: 4, height: 24, borderRadius: 2, background: th.text, left: `calc(${pct(Math.max(0, r.r))}% - 2px)` }} />
            </div>
            <div style={{ position: "relative", height: 18, marginTop: 6, fontFamily: MONO, fontSize: 11, color: th.textMuted }}>
              <span style={{ position: "absolute", left: 0 }}>0R</span>
              <span style={{ position: "absolute", left: `${pct(metaMin)}%`, transform: "translateX(-50%)" }}>{metaMin}R</span>
              <span style={{ position: "absolute", left: `${pct(metaMax)}%`, transform: "translateX(-50%)" }}>{metaMax}R</span>
              <span style={{ position: "absolute", right: 0 }}>{escala}R</span>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 14, color: th.textMuted }}>Faixa verde = meta do plano. {r.n} trades · {r.ganhos} gains · {r.perdas} losses · {r.zeros} no 0x0.</p>
        </div>

        <div style={hero}>
          <Rotulo th={th}>Rotina cumprida</Rotulo>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap" }}>
            <span style={{ ...numGrande, color: rotPct === null ? th.textMuted : rotPct >= 0.9 ? c.pos : c.amb }}>{rotPct === null ? "—" : `${Math.round(rotPct * 100)}%`}</span>
            <span style={{ fontSize: 16, color: th.textSub }}>{completos} de {usados.length} dia{usados.length === 1 ? "" : "s"} com a rotina completa</span>
          </div>
          <div>
            <div style={trilho}>
              <div style={{ position: "absolute", top: 0, bottom: 0, left: "90%", right: 0, background: c.posBg, borderRadius: "0 999px 999px 0" }} />
              <div style={{ position: "absolute", top: 3, bottom: 3, left: 3, width: `calc(${(rotPct || 0) * 100}% - 6px)`, background: (rotPct || 0) >= 0.9 ? c.pos : c.amb, borderRadius: 999 }} />
              <div style={{ position: "absolute", top: -5, width: 4, height: 24, borderRadius: 2, background: th.text, left: "calc(90% - 2px)" }} />
            </div>
            <div style={{ position: "relative", height: 18, marginTop: 6, fontFamily: MONO, fontSize: 11, color: th.textMuted }}>
              <span style={{ position: "absolute", left: 0 }}>0%</span><span style={{ position: "absolute", right: "10%", marginRight: 8 }}>meta 90%</span>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            {esquecidos.length ? <>
              <span style={{ fontSize: 13, color: th.textMuted }}>Mais esquecidos:</span>
              {esquecidos.map((e) => <span key={e.nome} style={{ fontSize: 13, fontWeight: 700, padding: "5px 10px", borderRadius: 999, background: c.ambBg, color: c.amb }}>{e.nome} · {e.n} dia{e.n > 1 ? "s" : ""}</span>)}
            </> : <span style={{ fontSize: 13, color: th.textMuted }}>{usados.length ? "Nenhum item esquecido." : "Sem dias registrados ainda."}</span>}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))", gap: 12 }}>
        <Anel th={th} c={c} nome="Precisão" v={r.precisao ?? 0} valor={r.precisao === null ? "—" : `${Math.round(r.precisao * 100)}%`} meta="meta ≥ 90%" ok={r.precisao !== null && r.precisao >= 0.9} status={r.precisao === null ? "sem trades" : r.precisao >= 0.9 ? "na meta" : "abaixo da meta"} />
        <Anel th={th} c={c} nome="Trades limpos" v={r.n ? r.limpos / r.n : 0} valor={r.n ? `${Math.round((r.limpos / r.n) * 100)}%` : "—"} meta={`${r.limpos} de ${r.n}`} ok={r.n > 0 && r.limpos === r.n} status={r.n ? (r.limpos === r.n ? "todos limpos" : `${r.n - r.limpos} com algum item falho`) : "sem trades"} />
        <Anel th={th} c={c} nome="Dias de fúria" v={1} valor={String(furias)} meta="meta 0" ok={furias === 0} status={furias === 0 ? (mes ? "nenhum no mês" : "nenhum no trimestre") : `${furias} dia${furias > 1 ? "s" : ""}`} corForcada={furias ? c.neg : null} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(380px, 100%), 1fr))", gap: 16 }}>
        <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}><strong style={{ fontSize: 16 }}>O trimestre em um olhar</strong><span style={{ fontSize: 12, color: th.textMuted }}>cada quadrado = um dia útil · cor = precisão</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16 }}>
            {meses.map((mm) => (
              <div key={mm.nome} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <Rotulo th={th}>{mm.nome}</Rotulo>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 5 }}>
                  {mm.dias.map((d) => (
                    <button key={d.d} onClick={() => setDiaSel(d.texto)} aria-label={d.texto}
                      style={{ aspectRatio: "1 / 1", minHeight: 20, borderRadius: 5, padding: 0, cursor: "pointer", background: corTom[d.tom], border: d.tom === "futuro" ? `1px dashed ${th.border}` : `1px solid ${diaSel === d.texto ? th.text : "transparent"}` }} />
                  ))}
                </div>
                <span style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color: mm.n ? corDe(mm.rv, c, th) : th.textMuted }}>{mm.r}</span>
              </div>
            ))}
          </div>
          <p style={{ margin: 0, padding: "10px 12px", borderRadius: 10, background: th.resumeBg, fontSize: 13, color: th.textSub }}>{diaSel || "Clique num quadrado para ver o dia."}</p>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12, color: th.textMuted }}>
            {[["pos", "100%"], ["amb", "80–99%"], ["neg", "abaixo de 80%"], ["vazio", "sem trade"], ["futuro", "ainda não"]].map(([k, l]) => (
              <span key={k} style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: corTom[k], border: k === "futuro" ? `1px dashed ${th.border}` : 0 }} />{l}</span>
            ))}
          </div>
        </Card>

        <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}><strong style={{ fontSize: 16 }}>Caminho do trimestre</strong><span style={{ fontSize: 12, color: th.textMuted }}>R acumulado · faixa = meta de 9 a 18R</span></div>
          <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-label={`R acumulado do trimestre: ${fmtR(acc)}`} style={{ width: "100%", height: "auto" }}>
            <polygon points={`${X0},${sy(0)} ${X1},${sy(9)} ${X1},${sy(18)}`} fill={c.posBg} />
            <line x1={X0} y1={sy(0)} x2={X1} y2={sy(0)} stroke={th.border} />
            {marcas.slice(1).map((i, k) => i > 0 && <line key={k} x1={sx(i)} y1={Y1} x2={sx(i)} y2={Y0 + 4} stroke={th.border} strokeDasharray="3 4" />)}
            {linha && <polyline points={linha} fill="none" stroke={c.pos} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
            {pontos.length > 0 && <>
              <circle cx={sx(pontos.length - 1)} cy={sy(acc)} r="5" fill={c.pos} />
              <text x={sx(pontos.length - 1) + (sx(pontos.length - 1) > X1 - 90 ? -10 : 8)} y={sy(acc) - 10} textAnchor={sx(pontos.length - 1) > X1 - 90 ? "end" : "start"} fill={th.text} fontSize="13" fontWeight="700" fontFamily={MONO}>{fmtR(acc)} hoje</text>
            </>}
            <text x={X1 + 6} y={sy(9) + 4} fill={th.textMuted} fontSize="11" fontFamily={MONO}>9R</text>
            <text x={X1 + 6} y={sy(18) + 4} fill={th.textMuted} fontSize="11" fontFamily={MONO}>18R</text>
            {marcas.map((i, k) => i >= 0 && <text key={k} x={sx(i)} y={H + 14} fill={th.textMuted} fontSize="12">{MESES[q * 3 + k].slice(0, 3).toUpperCase()}</text>)}
          </svg>
          <p style={{ margin: 0, fontSize: 14, color: th.textSub }}>
            {pontos.length === 0 ? "O trimestre ainda não começou." : <>{acc >= (9 * pontos.length) / uteisTri.length ? "Dentro ou acima da faixa." : "Abaixo da faixa por enquanto."} No ritmo atual, o trimestre fecha perto de <b style={{ color: corDe(ritmoTri, c, th) }}>{fmtR(Math.round(ritmoTri))}</b>.</>}
          </p>
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: 12, alignItems: "start" }}>
        {contas.map((k) => {
          const ab = !!abertas[k.conta];
          return (
            <Card key={k.conta} th={th} style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}><strong style={{ fontSize: 16 }}>{k.conta}</strong><span style={{ fontSize: 11, fontWeight: 800, padding: "3px 9px", borderRadius: 999, background: th.resumeBg, color: th.textMuted }}>R: R$ {k.r}</span></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div><Rotulo th={th}>R</Rotulo><p style={{ margin: "2px 0 0", fontFamily: MONO, fontSize: 24, fontWeight: 700, color: k.rr.n ? corDe(k.rConta, c, th) : th.textMuted }}>{k.rr.n ? fmtR(Math.round(k.rConta * 10) / 10) : "—"}</p></div>
                <div><Rotulo th={th}>Precisão</Rotulo><p style={{ margin: "2px 0 0", fontFamily: MONO, fontSize: 24, fontWeight: 700, color: k.rr.precisao === null ? th.textMuted : k.rr.precisao >= 0.9 ? c.pos : c.amb }}>{k.rr.precisao === null ? "—" : `${Math.round(k.rr.precisao * 100)}%`}</p></div>
              </div>
              {k.meta > 0 && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: th.textMuted, marginBottom: 6 }}>
                    <span>meta {k.metaRotulo}</span>
                    <span style={{ fontFamily: MONO }}>{fmtReais(k.acumulado).replace("+", "")} de R$ {k.meta.toLocaleString("pt-BR")}</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: th.resumeBg }}><div style={{ height: "100%", borderRadius: 999, width: `${Math.max(0, Math.min(100, (k.acumulado / k.meta) * 100))}%`, background: k.acumulado >= k.meta ? c.amb : c.pos }} /></div>
                </div>
              )}
              {ab && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, paddingTop: 12, borderTop: `1px solid ${th.border}` }}>
                  {[["Trades", k.rr.n, th.text], ["Acerto", k.rr.n ? `${Math.round(k.rr.acerto * 100)}%` : "—", th.text], ["Gains", k.rr.ganhos, c.pos], ["Stops", k.rr.perdas, c.neg],
                    ["Breakeven (0x0)", k.rr.zeros, th.text], ["Erros", k.rr.honestos + k.rr.conscientes, k.rr.honestos + k.rr.conscientes ? c.neg : c.pos], ["Resultado", fmtReais(k.rr.reais), corDe(k.rr.reais, c, th)]].map(([l, v, cor]) => (
                    <div key={l} style={{ padding: "8px 10px", borderRadius: 8, background: th.resumeBg }}><p style={{ margin: 0, fontSize: 11, color: th.textMuted }}>{l}</p><p style={{ margin: "2px 0 0", fontFamily: MONO, fontSize: 15, fontWeight: 700, color: cor }}>{v}</p></div>
                  ))}
                </div>
              )}
              <button onClick={() => setAbertas({ ...abertas, [k.conta]: !ab })} aria-expanded={ab} style={{ minHeight: 40, borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.textSub, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{ab ? "Fechar" : "Ver detalhes"}</button>
            </Card>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))", gap: 12 }}>
        <div style={{ ...hero, padding: "20px 22px", gap: 8 }}>
          <Rotulo th={th} style={{ color: th.accent }}>Foco da semana</Rotulo>
          <p style={{ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.4, color: foco ? th.text : th.textMuted }}>{foco || "Definido na revisão da semana passada."}</p>
        </div>
        <Card th={th} style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: 8 }}>
          <Rotulo th={th}>Sequência atual</Rotulo>
          <p style={{ margin: 0, fontFamily: MONO, fontSize: 30, fontWeight: 700, color: c.pos }}>{seq} <span style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", fontSize: 15, fontWeight: 600, color: th.textSub }}>trade{seq === 1 ? "" : "s"} limpo{seq === 1 ? "" : "s"} seguido{seq === 1 ? "" : "s"}</span></p>
          <p style={{ margin: 0, fontSize: 12, color: th.textMuted }}>recorde do trimestre: {recorde}</p>
        </Card>
        <Card th={th} style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: 8 }}>
          <Rotulo th={th}>Próxima decisão</Rotulo>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.4 }}>{melhoriasAbertas ? `${melhoriasAbertas} melhoria${melhoriasAbertas > 1 ? "s" : ""} esperando o fim do mês` : "Nenhuma melhoria em aberto"}</p>
          <p style={{ margin: 0, fontSize: 12, color: th.textMuted }}>revisão da semana: sexta, {fmtDataCurta(sextaDaSemana)}</p>
        </Card>
      </div>
    </div>
  );
}

const dark = (th) => th.dark !== false;

function Anel({ th, c, nome, v, valor, meta, ok, status, corForcada }) {
  const C = 2 * Math.PI * 34;
  const cor = corForcada || (ok ? c.pos : c.amb);
  return (
    <Card th={th} style={{ padding: 18, display: "flex", alignItems: "center", gap: 16 }}>
      <svg width="84" height="84" viewBox="0 0 84 84" role="img" aria-label={`${nome} ${valor}`}>
        <circle cx="42" cy="42" r="34" fill="none" stroke={th.resumeBg} strokeWidth="9" />
        <circle cx="42" cy="42" r="34" fill="none" stroke={cor} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(C * Math.max(0, Math.min(1, v))).toFixed(1)} ${C.toFixed(1)}`} transform="rotate(-90 42 42)" />
        <text x="42" y="48" textAnchor="middle" fill={th.text} fontSize="17" fontWeight="700" fontFamily={MONO}>{valor}</text>
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
        <strong style={{ fontSize: 15 }}>{nome}</strong>
        <span style={{ fontSize: 13, color: th.textMuted }}>{meta}</span>
        <span style={{ fontSize: 12, fontWeight: 800, color: cor }}>{status}</span>
      </div>
    </Card>
  );
}
