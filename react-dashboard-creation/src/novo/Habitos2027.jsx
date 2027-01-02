// Hábitos: o histórico acumulado da "Rotina do dia" (o mesmo checklist do Hoje).
import { useMemo, useState } from "react";
import { ROTINA } from "./config2027";
import { useDados2027, salvarDia, hojeISO, somaDias, segundaDa, MESES, pad, fmtDataLonga } from "./dados2027";
import { linhaDia } from "./Rotina2027";
import { rotinaDoDia, diasUteis } from "./calculos2027";
import { feriadoDe } from "./calendario2027";
import { cores, MONO, Card, Rotulo } from "./ui2027";

const DIAS_CURTOS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];

export default function Habitos2027({ th }) {
  const c = cores(th);
  const { dados } = useDados2027();
  const [mesRef, setMesRef] = useState(() => hojeISO().slice(0, 7));
  const [sel, setSel] = useState(null);
  const [y, m] = mesRef.split("-").map(Number);
  const hoje = hojeISO();
  const fimMes = `${mesRef}-${pad(new Date(y, m, 0).getDate())}`;

  // só dias úteis já vividos em que o app foi aberto (tem linha em Dias) ou que já passaram
  const dias = useMemo(() => diasUteis(`${mesRef}-01`, fimMes < hoje ? fimMes : hoje), [mesRef, fimMes, hoje]);
  const usados = dias.filter((d) => (dados?.dias || []).some((x) => x.data === d));
  // fim de semana e feriado com algo salvo (só Estudos): aparecem no calendário e no "por item", mas não na rotina completa
  const livres = useMemo(() => { const out = []; let d = `${mesRef}-01`; const ate = fimMes < hoje ? fimMes : hoje; while (d <= ate) { if (!dias.includes(d) && (dados?.dias || []).some((x) => x.data === d)) out.push(d); d = somaDias(d, 1); } return out; }, [mesRef, fimMes, hoje, dias, dados]);
  const porDia = Object.fromEntries([...usados, ...livres].map((d) => [d, rotinaDoDia(dados, d)]));
  const completos = usados.filter((d) => porDia[d].completa).length;
  const pctMes = usados.length ? completos / usados.length : null;

  const porItem = ROTINA.map((it) => {
    const aplicaveis = [...usados, ...livres].filter((d) => porDia[d].itens.some((i) => i.id === it.id));
    const feitos = aplicaveis.filter((d) => porDia[d].itens.find((i) => i.id === it.id)?.feito).length;
    return { ...it, feitos, total: aplicaveis.length };
  }).filter((i) => i.total > 0);

  const semanas = []; { let s = segundaDa(`${mesRef}-01`); while (s <= fimMes) { semanas.push(s); s = somaDias(s, 7); } }
  const corPct = (p) => (p >= 1 ? [c.posBg, c.pos] : p >= 0.75 ? [c.ambBg, c.amb] : [c.negBg, c.neg]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, color: th.text }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 14 }}>
        <div>
          <Rotulo th={th} style={{ color: th.accent }}>Hábitos · rotina do dia</Rotulo>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
            <button aria-label="Mês anterior" onClick={() => { const d = new Date(y, m - 2, 1); setMesRef(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); }} style={seta(th)}>‹</button>
            <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800 }}>{MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1)} de {y}</h1>
            <button aria-label="Próximo mês" onClick={() => { const d = new Date(y, m, 1); setMesRef(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); }} style={seta(th)}>›</button>
          </div>
        </div>
        <div style={{ padding: "10px 16px", borderRadius: 12, background: th.cardBg || th.surface, border: `1px solid ${th.border}` }}>
          <Rotulo th={th}>Rotina completa</Rotulo>
          <p style={{ margin: "2px 0 0", fontFamily: MONO, fontSize: 20, fontWeight: 700, color: pctMes === null ? th.text : pctMes >= 0.9 ? c.pos : c.amb }}>
            {pctMes === null ? "—" : `${Math.round(pctMes * 100)}%`} <span style={{ fontSize: 13, color: th.textMuted }}>{completos}/{usados.length} dias · meta ≥ 90%</span>
          </p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))", gap: 16, alignItems: "start" }}>
        <Card th={th} style={{ padding: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0,1fr))", gap: 8 }}>
            {DIAS_CURTOS.map((d) => <Rotulo key={d} th={th} style={{ padding: "2px 4px" }}>{d}</Rotulo>)}
            {semanas.flatMap((s) => [0, 1, 2, 3, 4, 5, 6].map((i) => {
              const d = somaDias(s, i);
              const fora = !d.startsWith(mesRef) || d > hoje;
              const info = porDia[d];
              if (fora || !info) return <div key={d} style={{ minHeight: 58, borderRadius: 10, border: `1px dashed ${th.border}`, padding: 8, fontSize: 13, color: th.textMuted }}>{fora && !d.startsWith(mesRef) ? "" : <>{Number(d.slice(8))}{feriadoDe(d) && <span style={{ display: "block", fontSize: 11 }}>feriado</span>}</>}</div>;
              const [bg, cor] = corPct(info.feitos / info.total);
              return (
                <button key={d} onClick={() => setSel(d)} style={{ minHeight: 58, borderRadius: 10, border: `1px solid ${sel === d ? th.accent : cor + "55"}`, background: bg, padding: 8, textAlign: "left", color: th.text, cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{Number(d.slice(8))}{feriadoDe(d) && <span style={{ display: "block", fontSize: 11, fontWeight: 600, color: th.textMuted }}>feriado</span>}</span>
                  <span style={{ fontFamily: MONO, fontSize: 14, fontWeight: 700, color: cor }}>{info.feitos}/{info.total}</span>
                </button>
              );
            }))}
          </div>
        </Card>

        <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {sel ? (
            <DiaHabitos th={th} c={c} dados={dados} data={sel} onFechar={() => setSel(null)} />
          ) : (
            <>
              <Rotulo th={th}>Por item no mês</Rotulo>
              {porItem.length === 0 && <p style={{ margin: 0, fontSize: 14, color: th.textMuted }}>Sem dias registrados neste mês.</p>}
              {porItem.map((it) => {
                const p = it.feitos / it.total; const [, cor] = corPct(p);
                return (
                  <div key={it.id} style={{ display: "grid", gridTemplateColumns: "1fr 120px 56px", gap: 10, alignItems: "center", fontSize: 14 }}>
                    <span>{it.label}</span>
                    <div style={{ height: 8, borderRadius: 999, background: th.resumeBg }}><div style={{ height: "100%", width: `${p * 100}%`, borderRadius: 999, background: cor }} /></div>
                    <span style={{ fontFamily: MONO, textAlign: "right", color: cor }}>{it.feitos}/{it.total}</span>
                  </div>
                );
              })}
              <p style={{ margin: "6px 0 0", fontSize: 12, color: th.textMuted }}>Clique num dia para ver e corrigir os itens. Conta só os dias em que o app foi aberto. Fim de semana e feriado entram só com os estudos, fora da rotina completa.</p>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

const seta = (th) => ({ width: 38, height: 38, borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.textSub, fontSize: 18, cursor: "pointer" });

function DiaHabitos({ th, c, dados, data, onFechar }) {
  const info = rotinaDoDia(dados, data);
  const linha = linhaDia(dados, data);
  const alternar = (it) => {
    if (it.auto && it.feito && linha.rotina[it.id] !== true) return;
    salvarDia({ ...linha, rotina: { ...linha.rotina, [it.id]: !(linha.rotina[it.id] === true) } }).catch(() => {});
  };
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>{fmtDataLonga(data)}</strong>
        <button onClick={onFechar} style={{ background: "none", border: 0, color: th.textMuted, cursor: "pointer", fontWeight: 700 }}>voltar ao resumo</button>
      </div>
      <span style={{ fontFamily: MONO, color: info.completa ? c.pos : c.amb }}>{info.feitos}/{info.total}{info.completa ? " · completa" : ""}</span>
      {info.itens.map((it) => (
        <label key={it.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 12px", borderRadius: 10, background: th.resumeBg, fontSize: 14, cursor: "pointer" }}>
          <input type="checkbox" checked={it.feito} onChange={() => alternar(it)} style={{ width: 18, height: 18, accentColor: th.accent }} />
          <span style={{ flex: 1, color: it.feito ? th.textMuted : th.text }}>{it.label}</span>
          <span style={{ fontSize: 11, color: linha.rotina[it.id] === "nao" ? c.neg : th.textMuted }}>{linha.rotina[it.id] === "nao" ? "não fiz" : it.grupo}</span>
        </label>
      ))}
    </>
  );
}
