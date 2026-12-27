// Painel: os indicadores do plano acumulados por período e por conta.
import { useMemo, useState } from "react";
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, Cell } from "recharts";
import { useDados2027, hojeISO, somaDias, segundaDa, dataDe, fmtDataCurta, MESES, pad, DIAS_SEM } from "./dados2027";
import { rDoTrade, resumo, furiaDoDia, rotinaDoDia, diasUteis } from "./calculos2027";
import { cores, MONO, fmtR, fmtReais, corDe, Card, Rotulo, Pilula } from "./ui2027";

const PERIODOS = [["semana", "Semana"], ["mes", "Mês"], ["tri", "Trimestre"], ["ano", "Ano"]];

function intervalo(p, ref) {
  const d = dataDe(ref), y = d.getFullYear(), mm = d.getMonth();
  if (p === "semana") { const s = segundaDa(ref); return [s, somaDias(s, 4), `${fmtDataCurta(s)} a ${fmtDataCurta(somaDias(s, 4))}`]; }
  if (p === "mes") return [`${y}-${pad(mm + 1)}-01`, `${y}-${pad(mm + 1)}-${pad(new Date(y, mm + 1, 0).getDate())}`, `${MESES[mm][0].toUpperCase()}${MESES[mm].slice(1)} de ${y}`];
  if (p === "tri") { const q = Math.floor(mm / 3); const f = q * 3 + 3; return [`${y}-${pad(q * 3 + 1)}-01`, `${y}-${pad(f)}-${pad(new Date(y, f, 0).getDate())}`, `${q + 1}º trimestre de ${y}`]; }
  return [`${y}-01-01`, `${y}-12-31`, String(y)];
}
function andar(p, ref, dir) {
  const d = dataDe(ref);
  if (p === "semana") return somaDias(ref, 7 * dir);
  if (p === "mes") { d.setDate(1); d.setMonth(d.getMonth() + dir); }
  if (p === "tri") { d.setDate(1); d.setMonth(d.getMonth() + 3 * dir); }
  if (p === "ano") { d.setDate(1); d.setFullYear(d.getFullYear() + dir); }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function Painel2027({ th }) {
  const c = cores(th);
  const { dados } = useDados2027();
  const [periodo, setPeriodo] = useState("mes");
  const [ref, setRef] = useState(hojeISO());
  const [conta, setConta] = useState("Total");
  const [ini, fim, titulo] = intervalo(periodo, ref);
  const hoje = hojeISO();

  const trades = useMemo(() => (dados?.trades || [])
    .filter((t) => t.data >= ini && t.data <= fim)
    .filter((t) => (conta === "Replay" ? t.onde === "REPLAY" : t.onde !== "REPLAY"))
    .filter((t) => conta === "Total" || conta === "Replay" || (t.contas || []).some((k) => k.conta === conta))
    .sort((a, b) => (a.data + a.hora > b.data + b.hora ? 1 : -1)), [dados, ini, fim, conta]);
  const contaFin = conta === "Total" ? null : conta;
  const r = resumo(trades, contaFin);

  const dias = diasUteis(ini, fim < hoje ? fim : hoje);
  const diasUsados = dias.filter((d) => (dados?.dias || []).some((x) => x.data === d));
  const rotinaPct = diasUsados.length ? diasUsados.filter((d) => rotinaDoDia(dados, d).completa).length / diasUsados.length : null;
  const furias = dias.filter((d) => furiaDoDia(dados, d)).length;

  // R por dia e acumulado
  const serie = useMemo(() => {
    const porDia = new Map();
    trades.forEach((t) => porDia.set(t.data, (porDia.get(t.data) || 0) + rDoTrade(t)));
    let acc = 0;
    return [...porDia.entries()].sort().map(([d, v]) => { acc += v; return { d: fmtDataCurta(d), dia: Math.round(v * 100) / 100, acum: Math.round(acc * 100) / 100 }; });
  }, [trades]);

  const agrupar = (chave) => {
    const m = new Map();
    trades.forEach((t) => [].concat(chave(t)).filter(Boolean).forEach((k) => { if (!m.has(k)) m.set(k, []); m.get(k).push(t); }));
    return [...m.entries()].map(([k, ts]) => ({ k, ...resumo(ts, contaFin) }));
  };
  const porSetup = agrupar((t) => t.setup).sort((a, b) => b.r - a.r);
  const rotTag = { sim: "sim", nao: "não" };
  const porTagPB = agrupar((t) => {
    const g = t.tags || {};
    if (t.setup === "PB MME9") return [g.t20 && `PB MME9 · 20+ barras: ${rotTag[g.t20]}`, g.m2 && `PB MME9 · entrada M2: ${rotTag[g.m2]}`];
    if (t.setup === "PB MME20") return [g.t20 && `PB MME20 · 20+ barras: ${rotTag[g.t20]}`];
    return [];
  }).sort((a, b) => (a.k > b.k ? 1 : -1));
  const porEmo = agrupar((t) => t.emocional || []).sort((a, b) => b.n - a.n);
  // seg–sex sempre; sábado e domingo só se houver trade (replay no fim de semana)
  const porSemana = [1, 2, 3, 4, 5, 6, 0].map((w) => ({ k: DIAS_SEM[w], ...resumo(trades.filter((t) => dataDe(t.data).getDay() === w), contaFin) }));

  const metaMes = periodo === "mes" ? (r.r >= 3 ? c.pos : r.r < 0 ? c.neg : c.amb) : corDe(r.r, c, th);
  const eixo = { fill: th.textMuted, fontSize: 11 };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, color: th.text }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 14 }}>
        <div>
          <Rotulo th={th} style={{ color: th.accent }}>Painel</Rotulo>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
            <button aria-label="Anterior" onClick={() => setRef(andar(periodo, ref, -1))} style={seta(th)}>‹</button>
            <h1 style={{ margin: 0, fontSize: 30, fontWeight: 800 }}>{titulo}</h1>
            <button aria-label="Próximo" onClick={() => setRef(andar(periodo, ref, 1))} style={seta(th)}>›</button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{PERIODOS.map(([id, l]) => <Pilula key={id} th={th} ativo={periodo === id} onClick={() => setPeriodo(id)}>{l}</Pilula>)}</div>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {["Total", ...(dados?.contas || []).map((k) => k.conta), "Replay"].map((k) => <Pilula key={k} th={th} ativo={conta === k} onClick={() => setConta(k)}>{k}</Pilula>)}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(160px, 100%), 1fr))", gap: 10 }}>
        <Kpi th={th} rot="R" v={fmtR(r.r)} cor={metaMes} sub={periodo === "mes" ? "meta 3 a 6R" : `${r.n} trades`} grande />
        <Kpi th={th} rot="Precisão" v={r.precisao === null ? "—" : Math.round(r.precisao * 100) + "%"} cor={r.precisao === null ? th.text : r.precisao >= 0.9 ? c.pos : c.amb} sub="meta ≥ 90%" grande />
        <Kpi th={th} rot="Trades limpos" v={r.n ? Math.round((r.limpos / r.n) * 100) + "%" : "—"} sub={`${r.limpos} de ${r.n}`} grande />
        <Kpi th={th} rot="Rotina completa" v={rotinaPct === null ? "—" : Math.round(rotinaPct * 100) + "%"} cor={rotinaPct === null ? th.text : rotinaPct >= 0.9 ? c.pos : c.amb} sub="meta ≥ 90%" grande />
        <Kpi th={th} rot="Dias de fúria" v={String(furias)} cor={furias ? c.neg : c.pos} sub="meta 0" grande />
        <Kpi th={th} rot="Erros" v={`${r.honestos} · ${r.conscientes}`} cor={r.honestos + r.conscientes ? c.neg : th.text} sub="honestos · conscientes" grande />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(160px, 100%), 1fr))", gap: 10 }}>
        <Kpi th={th} rot="Trades" v={String(r.n)} sub={`${r.ganhos}G · ${r.perdas}L · ${r.zeros} 0x0`} />
        <Kpi th={th} rot="Acerto" v={r.n ? Math.round(r.acerto * 100) + "%" : "—"} />
        {<Kpi th={th} rot={contaFin ? `Resultado ${contaFin}` : "Resultado total"} v={fmtReais(r.reais)} cor={corDe(r.reais, c, th)} />}
        <Kpi th={th} rot="R médio por trade" v={r.n ? fmtR(r.r / r.n) : "—"} cor={corDe(r.r, c, th)} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", gap: 16 }}>
        <Card th={th}>
          <Rotulo th={th} style={{ marginBottom: 10 }}>R acumulado</Rotulo>
          {serie.length === 0 ? <Vazio th={th} /> : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={serie} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={th.border} vertical={false} />
                <XAxis dataKey="d" tick={eixo} axisLine={false} tickLine={false} />
                <YAxis tick={eixo} axisLine={false} tickLine={false} />
                <ReferenceLine y={0} stroke={th.border2 || th.border} />
                <Tooltip contentStyle={{ background: th.surface, border: `1px solid ${th.border}`, borderRadius: 10, color: th.text }} formatter={(v) => [fmtR(v), "acumulado"]} />
                <Line type="monotone" dataKey="acum" stroke={th.accent} strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>
        <Card th={th}>
          <Rotulo th={th} style={{ marginBottom: 10 }}>R por dia</Rotulo>
          {serie.length === 0 ? <Vazio th={th} /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={serie} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={th.border} vertical={false} />
                <XAxis dataKey="d" tick={eixo} axisLine={false} tickLine={false} />
                <YAxis tick={eixo} axisLine={false} tickLine={false} />
                <ReferenceLine y={0} stroke={th.border2 || th.border} />
                <Tooltip contentStyle={{ background: th.surface, border: `1px solid ${th.border}`, borderRadius: 10, color: th.text }} formatter={(v) => [fmtR(v), "no dia"]} />
                <Bar dataKey="dia" radius={[4, 4, 0, 0]}>{serie.map((s, i) => <Cell key={i} fill={s.dia >= 0 ? c.pos : c.neg} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(400px, 100%), 1fr))", gap: 16 }}>
        <Tabela th={th} c={c} titulo="Por setup" linhas={porSetup} />
        <Tabela th={th} c={c} titulo="Pullbacks por tag" linhas={porTagPB} vazio="Aparece quando houver PB MME9 ou PB MME20 com as tags marcadas no registro (20+ barras, entrada pelo M2)." />
        <Tabela th={th} c={c} titulo="Por estado emocional" linhas={porEmo} />
        <Tabela th={th} c={c} titulo="Por dia da semana" linhas={porSemana} />
      </div>
    </div>
  );
}

const seta = (th) => ({ width: 38, height: 38, borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.textSub, fontSize: 18, cursor: "pointer" });
const Vazio = ({ th }) => <p style={{ margin: 0, padding: "40px 0", textAlign: "center", color: th.textMuted, fontSize: 14 }}>Sem trades no período.</p>;

function Kpi({ th, rot, v, cor, sub, grande }) {
  return (
    <div style={{ padding: grande ? "16px 18px" : "12px 16px", borderRadius: 14, background: th.cardBg || th.surface, border: `1px solid ${th.border}` }}>
      <Rotulo th={th}>{rot}</Rotulo>
      <p style={{ margin: "4px 0 0", fontFamily: MONO, fontSize: grande ? 26 : 19, fontWeight: 700, color: cor || th.text }}>{v}</p>
      {sub && <p style={{ margin: "2px 0 0", fontSize: 12, color: th.textMuted }}>{sub}</p>}
    </div>
  );
}

function Tabela({ th, c, titulo, linhas, vazio }) {
  return (
    <Card th={th} style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ padding: "14px 18px", borderBottom: `1px solid ${th.border}` }}><Rotulo th={th}>{titulo}</Rotulo></div>
      {linhas.filter((l) => l.n).length === 0 ? <p style={{ margin: 0, padding: 18, color: th.textMuted, fontSize: 14 }}>{vazio || "Sem trades."}</p> : (
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead><tr style={{ color: th.textMuted, fontSize: 11, letterSpacing: "0.08em" }}>{["", "TRADES", "R", "ACERTO", "PRECISÃO"].map((h, i) => <th key={i} style={{ textAlign: i ? "right" : "left", padding: "8px 14px", fontWeight: 800 }}>{h}</th>)}</tr></thead>
          <tbody>{linhas.filter((l) => l.n).map((l) => (
            <tr key={l.k} style={{ borderTop: `1px solid ${th.border}` }}>
              <td style={{ padding: "9px 14px", fontWeight: 700, whiteSpace: "nowrap" }}>{l.k}</td>
              <td style={{ padding: "9px 14px", textAlign: "right", fontFamily: MONO }}>{l.n}</td>
              <td style={{ padding: "9px 14px", textAlign: "right", fontFamily: MONO, color: corDe(l.r, c, th) }}>{fmtR(l.r)}</td>
              <td style={{ padding: "9px 14px", textAlign: "right", fontFamily: MONO }}>{Math.round(l.acerto * 100)}%</td>
              <td style={{ padding: "9px 14px", textAlign: "right", fontFamily: MONO }}>{l.precisao === null ? "—" : Math.round(l.precisao * 100) + "%"}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </Card>
  );
}
