// Revisões: calendário do mês → revisão do dia (gaveta) → revisão da semana.
import { useMemo, useState } from "react";
import { CHECKLIST } from "./config2027";
import { useDados2027, salvarDia, salvarSemana, salvarMelhoria, hojeISO, somaDias, segundaDa, dataDe, fmtDataCurta, MESES, pad } from "./dados2027";
import { linhaDia } from "./Rotina2027";
import { rDoTrade, reaisDoTrade, resumo, contasDoDia, furiaDoDia, rotinaDoDia, falhasChecklist, semanaDe, tomPrecisao, tradesAoVivo } from "./calculos2027";
import { PainelTrade } from "./Diario";
import RegistroTrade from "./RegistroTrade";
import { cores, MONO, fmtR, fmtReais, corDe, Card, Rotulo, Pilula, Selo, corDaTag, inputStyle, useMobile } from "./ui2027";

const DIAS_CURTOS = ["SEG", "TER", "QUA", "QUI", "SEX"];
const PERGUNTAS = [
  ["q1", "1) Como foram meus resultados essa semana?"],
  ["q2", "2) O que poderia ter feito meu resultado ser melhor?"],
  ["q3", "3) O que fiz bem?"],
  ["q4", "4) Cabe alguma regra ou filtro extra?"],
];

function linhaSemana(dados, inicio) {
  return (dados?.semanas || []).find((s) => s.inicio === inicio) || { inicio, q1: "", q2: "", q3: "", q4: "", foco: "", focoCumpriu: "", revisada: "" };
}

export default function Revisoes2027({ th }) {
  const c = cores(th);
  const mobile = useMobile();
  const { dados } = useDados2027();
  const [mesRef, setMesRef] = useState(() => hojeISO().slice(0, 7));
  const [dia, setDia] = useState(null);
  const [semana, setSemana] = useState(null);

  const [y, m] = mesRef.split("-").map(Number);
  const tint = (tom) => ({ pos: [c.posBg, c.pos + "55"], amb: [c.ambBg, c.amb + "55"], neg: [c.negBg, c.neg + "55"], vazio: [th.resumeBg, th.border] }[tom]);

  // semanas (seg) que tocam o mês
  const semanas = useMemo(() => {
    const out = []; let s = segundaDa(`${mesRef}-01`);
    const fimMes = `${mesRef}-${pad(new Date(y, m, 0).getDate())}`;
    while (s <= fimMes) { out.push(s); s = somaDias(s, 7); }
    return out;
  }, [mesRef, y, m]);

  const hoje = hojeISO();
  const infoDia = (d) => {
    const ts = tradesAoVivo(dados, d);
    const r = resumo(ts);
    const linha = linhaDia(dados, d);
    return { d, ts, r, revisado: !!(linha.revisaoGeral || "").trim(), futuro: d > hoje, foraDoMes: d.slice(0, 7) !== mesRef };
  };
  const infoSemana = (inicio) => {
    const dias = semanaDe(inicio).dias;
    const ts = dias.flatMap((d) => tradesAoVivo(dados, d));
    const r = resumo(ts);
    const linha = linhaSemana(dados, inicio);
    const usou = ts.length > 0 || dias.some((d) => (dados?.dias || []).some((x) => x.data === d));
    // semana sem nenhum uso do app (antes de começar, férias) não pede revisão
    const terminou = semanaDe(inicio).fim < hoje && usou;
    return { inicio, dias, ts, r, revisada: linha.revisada === "sim", terminou, comecou: inicio <= hoje && (usou || semanaDe(inicio).fim >= hoje) };
  };

  const doMes = (dados?.trades || []).filter((t) => t.data.startsWith(mesRef) && t.onde !== "REPLAY");
  const rMes = resumo(doMes);
  const semInfo = semanas.map(infoSemana);
  const semFechadas = semInfo.filter((s) => s.terminou);
  const melhorias = (dados?.melhorias || []).slice().sort((a, b) => (a.semana < b.semana ? 1 : -1));

  if (semana) return <RevisaoSemana th={th} c={c} dados={dados} inicio={semana} onVoltar={() => setSemana(null)} onAbrirDia={setDia} diaAberto={dia} fecharDia={() => setDia(null)} />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, color: th.text }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 14 }}>
        <div>
          <Rotulo th={th} style={{ color: th.accent }}>Revisões</Rotulo>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
            <button aria-label="Mês anterior" onClick={() => { const d = new Date(y, m - 2, 1); setMesRef(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); }} style={seta(th)}>‹</button>
            <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800 }}>{MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1)} de {y}</h1>
            <button aria-label="Próximo mês" onClick={() => { const d = new Date(y, m, 1); setMesRef(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); }} style={seta(th)}>›</button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Mini th={th} rot="R do mês" v={fmtR(rMes.r)} cor={corDe(rMes.r, c, th)} />
          <Mini th={th} rot="Precisão" v={rMes.precisao === null ? "—" : Math.round(rMes.precisao * 100) + "%"} />
          <Mini th={th} rot="Semanas revisadas" v={`${semFechadas.filter((s) => s.revisada).length} de ${semFechadas.length}`} />
        </div>
      </div>

      <Card th={th} style={{ padding: mobile ? 8 : 16, overflowX: "auto" }}>
        <div style={{ minWidth: mobile ? 0 : 820, display: "grid", gridTemplateColumns: mobile ? "repeat(5, minmax(0,1fr)) minmax(0,1.15fr)" : "repeat(5, minmax(0,1fr)) 10px minmax(0,1.3fr)", gap: mobile ? 4 : 8 }}>
          {DIAS_CURTOS.map((d) => <Rotulo key={d} th={th} style={{ padding: "4px 6px" }}>{d}</Rotulo>)}{!mobile && <span />}
          <Rotulo th={th} style={{ padding: "4px 6px", color: th.accent }}>{mobile ? "Sem." : "Semana"}</Rotulo>
          {semInfo.map((s) => (
            <SemanaLinha key={s.inicio} th={th} c={c} s={s} infoDia={infoDia} tint={tint} onDia={setDia} onSemana={() => setSemana(s.inicio)} mobile={mobile} />
          ))}
        </div>
      </Card>
      <p style={{ margin: 0, fontSize: 12, color: th.textMuted }}>Fundo = precisão do dia (verde 100% · âmbar 80–99% · vermelho abaixo de 80%) · número = R · ✎ = revisão escrita. Clique num dia ou na semana.</p>

      <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <strong style={{ fontSize: 16 }}>Melhorias e possíveis ajustes</strong>
          <span style={{ fontSize: 12, color: th.textMuted }}>vêm da pergunta 4 das revisões semanais · decididas no fim do mês ou do trimestre</span>
        </div>
        {melhorias.length === 0 && <p style={{ margin: 0, fontSize: 14, color: th.textMuted }}>Nada ainda.</p>}
        {melhorias.map((mm) => (
          <div key={mm.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10, background: th.resumeBg, fontSize: 14 }}>
            <span style={{ flex: 1, minWidth: 220, whiteSpace: "pre-wrap" }}>{mm.texto}</span>
            <span style={{ fontSize: 12, color: th.textMuted }}>semana {fmtDataCurta(mm.semana)}</span>
            {["aberta", "aprovada", "descartada"].map((st) => (
              <Pilula key={st} th={th} ativo={(mm.status || "aberta") === st} cor={st === "aprovada" ? c.pos : st === "descartada" ? c.neg : undefined}
                onClick={() => salvarMelhoria({ ...mm, status: st }).catch(() => {})} style={{ minHeight: 32, fontSize: 12, padding: "0 10px" }}>{st}</Pilula>
            ))}
          </div>
        ))}
      </Card>

      {dia && <GavetaDia th={th} c={c} dados={dados} data={dia} onFechar={() => setDia(null)} />}
    </div>
  );
}

const seta = (th) => ({ width: 38, height: 38, borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.textSub, fontSize: 18, cursor: "pointer" });
const Mini = ({ th, rot, v, cor }) => (
  <div style={{ padding: "10px 16px", borderRadius: 12, background: th.cardBg || th.surface, border: `1px solid ${th.border}` }}>
    <Rotulo th={th}>{rot}</Rotulo><p style={{ margin: "2px 0 0", fontFamily: MONO, fontSize: 20, fontWeight: 700, color: cor || th.text }}>{v}</p>
  </div>
);

function SemanaLinha({ th, c, s, infoDia, tint, onDia, onSemana, mobile }) {
  const base = { textAlign: "left", minHeight: mobile ? 58 : 74, padding: mobile ? "6px 5px" : "10px 12px", borderRadius: mobile ? 8 : 12, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 8, color: th.text, fontFamily: "inherit" };
  const status = s.revisada ? ["revisada", c.posBg, c.pos] : s.terminou ? ["revisar", c.ambBg, c.amb] : s.comecou ? ["aberta", th.resumeBg, th.textMuted] : ["", "transparent", th.textMuted];
  return (
    <>
      {s.dias.map((d) => {
        const i = infoDia(d);
        if (i.foraDoMes || i.futuro) return <div key={d} style={{ ...base, background: "transparent", border: `1px dashed ${th.border}` }}><span style={{ fontSize: 14, fontWeight: 700, color: th.textMuted }}>{Number(d.slice(8))}</span><span style={{ fontSize: 12, color: th.textMuted }}>{d === hojeISO() ? "hoje" : ""}</span></div>;
        const [bg, bd] = tint(i.r.n ? tomPrecisao(i.r.precisao) : "vazio");
        return (
          <button key={d} onClick={() => onDia(d)} style={{ ...base, background: bg, border: `1px solid ${bd}`, cursor: "pointer" }}>
            <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{Number(d.slice(8))}</span>
              <span style={{ fontFamily: MONO, fontSize: mobile ? 12 : 17, fontWeight: 700, color: i.r.n ? corDe(i.r.r, c, th) : th.textMuted }}>{i.r.n ? fmtR(i.r.r) : "—"}</span>
            </span>
            <span style={{ display: "flex", justifyContent: "space-between", fontSize: mobile ? 10 : 12, color: th.textMuted }}>
              <span>{i.r.n ? `${i.ts.reduce((a, t) => a + (t.precisao || 0), 0)}/${5 * i.r.n}` : mobile ? "" : "sem trade"}</span>
              <span style={{ color: c.pos, fontWeight: 800 }}>{i.revisado ? "✎" : ""}</span>
            </span>
          </button>
        );
      })}
      {!mobile && <span />}
      <button onClick={onSemana} disabled={!s.comecou} style={{ ...base, background: th.navActiveBg || th.resumeBg, border: `1px solid ${s.terminou && !s.revisada ? c.amb + "77" : th.border2 || th.border}`, cursor: s.comecou ? "pointer" : "default", opacity: s.comecou ? 1 : 0.5 }}>
        <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          {!mobile && <span style={{ fontSize: 13, fontWeight: 800 }}>{fmtDataCurta(s.inicio)}–{fmtDataCurta(somaDias(s.inicio, 4))}</span>}
          <span style={{ fontFamily: MONO, fontSize: mobile ? 12 : 17, fontWeight: 700, color: corDe(s.r.r, c, th) }}>{s.r.n ? fmtR(s.r.r) : "—"}</span>
        </span>
        <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, color: th.textMuted, flexWrap: "wrap", gap: 2 }}>
          {!mobile && <span>{s.r.precisao === null ? "sem trades" : `prec. ${Math.round(s.r.precisao * 100)}%`}</span>}
          {status[0] && <Selo texto={mobile ? (status[0] === "revisada" ? "✓" : status[0] === "revisar" ? "!" : "…") : status[0]} cor={status[2]} fundo={status[1]} />}
        </span>
      </button>
    </>
  );
}

function GavetaDia({ th, c, dados, data, onFechar }) {
  const linha = linhaDia(dados, data);
  const ts = tradesAoVivo(dados, data).sort((a, b) => (a.hora > b.hora ? 1 : -1));
  const r = resumo(ts);
  const porConta = contasDoDia(dados, data).filter((k) => k.n > 0);
  const erros = ts.filter((t) => t.precisao < 5);
  const [texto, setTexto] = useState(linha.revisaoGeral || "");
  const [links, setLinks] = useState(linha.links || []);
  const [salvando, setSalvando] = useState(false);
  const [aberto, setAberto] = useState(null);
  const [editando, setEditando] = useState(null);
  const alterado = texto !== (linha.revisaoGeral || "") || JSON.stringify(links) !== JSON.stringify(linha.links || []);
  const [tomBg, tomBd] = { pos: [c.posBg, c.pos], amb: [c.ambBg, c.amb], neg: [c.negBg, c.neg], vazio: [th.resumeBg, th.border] }[r.n ? tomPrecisao(r.precisao) : "vazio"];

  const [falhou, setFalhou] = useState(false);
  async function salvar() { setSalvando(true); setFalhou(false); try { await salvarDia({ ...linha, revisaoGeral: texto, links: links.filter((l) => l.url) }); onFechar(); } catch { setFalhou(true); } finally { setSalvando(false); } }

  return (
    <div onClick={onFechar} style={{ position: "fixed", inset: 0, zIndex: 220, background: "rgba(0,0,0,0.6)", display: "flex", justifyContent: "flex-end" }}>
      <div role="dialog" aria-modal="true" aria-label="Revisão diária" onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 560, height: "100%", overflowY: "auto", background: th.surface, borderLeft: `1px solid ${th.border2 || th.border}`, padding: 26, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 16, color: th.text }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div><Rotulo th={th} style={{ color: th.accent }}>Revisão diária</Rotulo><p style={{ margin: "4px 0 0", fontSize: 24, fontWeight: 800 }}>{Number(data.slice(8))} de {MESES[Number(data.slice(5, 7)) - 1]}</p></div>
          <button onClick={onFechar} aria-label="Fechar" style={{ width: 42, height: 42, borderRadius: 12, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.textSub, fontSize: 20, cursor: "pointer" }}>×</button>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1, padding: 14, borderRadius: 12, background: th.resumeBg }}><Rotulo th={th}>Resultado</Rotulo><p style={{ margin: "4px 0 0", fontFamily: MONO, fontSize: 24, fontWeight: 700, color: corDe(r.r, c, th) }}>{r.n ? fmtR(r.r) : "—"}</p></div>
          <div style={{ flex: 1, padding: 14, borderRadius: 12, background: tomBg, border: `1px solid ${tomBd}55` }}><Rotulo th={th}>Precisão</Rotulo><p style={{ margin: "4px 0 0", fontFamily: MONO, fontSize: 24, fontWeight: 700 }}>{r.n ? `${ts.reduce((a, t) => a + (t.precisao || 0), 0)}/${5 * r.n}` : "—"}</p></div>
          <div style={{ flex: 1, padding: 14, borderRadius: 12, background: th.resumeBg }}><Rotulo th={th}>Fúria</Rotulo><p style={{ margin: "4px 0 0", fontSize: 20, fontWeight: 800, color: furiaDoDia(dados, data) ? c.neg : c.pos }}>{furiaDoDia(dados, data) ? "Sim" : "Não"}</p></div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Rotulo th={th}>Trades · do diário</Rotulo>
          {ts.length === 0 && <p style={{ margin: 0, fontSize: 14, color: th.textMuted }}>Nenhum trade neste dia.</p>}
          {ts.map((t) => { const [ct, cf] = corDaTag(t.tag, c); const ab = aberto === t.id; return (
            <div key={t.id} style={{ borderRadius: 10, background: th.resumeBg, overflow: "hidden" }}>
              <button onClick={() => setAberto(ab ? null : t.id)} aria-expanded={ab} style={{ width: "100%", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: 12, border: 0, background: "transparent", color: th.text, fontSize: 13, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                <span style={{ fontFamily: MONO, color: th.textMuted }}>{t.hora}</span><strong>{t.setup}</strong>
                <span style={{ color: t.direcao === "compra" ? c.pos : c.neg }}>{t.direcao === "compra" ? "▲" : "▼"}</span>
                <Selo texto={t.tag} cor={ct} fundo={cf} />
                <span style={{ marginLeft: "auto", fontFamily: MONO, color: corDe(rDoTrade(t), c, th) }}>{fmtR(rDoTrade(t))}</span>
                <span style={{ color: th.textMuted }}>{ab ? "▴" : "▾"}</span>
              </button>
              {ab && <PainelTrade th={th} c={c} t={t} onEditar={() => setEditando(t)} />}
            </div>); })}
          {porConta.length > 0 && <p style={{ margin: 0, fontSize: 12, color: th.textMuted }}>{porConta.map((k) => `${k.conta} ${fmtReais(k.reais)}`).join(" · ")}</p>}
        </div>

        {erros.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Rotulo th={th}>Erros do dia · do diário</Rotulo>
            {erros.map((t) => (
              <div key={t.id} style={{ padding: 12, borderRadius: 10, background: c.negBg, border: `1px solid ${c.neg}44`, fontSize: 14, lineHeight: 1.5 }}>
                <b style={{ color: c.neg }}>{t.erroTipo || "Erro"} · {CHECKLIST.filter((_, i) => t.checklist && !t.checklist[i]).join(", ").toLowerCase()}</b>
                {t.erroDesc && <><br />{t.erroDesc}</>}
              </div>
            ))}
          </div>
        )}

        <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Rotulo th={th}>Revisão geral e pontos para lembrar</Rotulo>
          <textarea rows={6} value={texto} onChange={(e) => setTexto(e.target.value)} style={{ ...inputStyle(th), padding: 12, lineHeight: 1.5, resize: "vertical" }} />
        </label>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Rotulo th={th}>Links</Rotulo>
          {linha.pptLink && <a href={linha.pptLink} target="_blank" rel="noreferrer" style={{ padding: "10px 12px", borderRadius: 10, background: th.resumeBg, fontSize: 14, color: th.accent, fontWeight: 700 }}>PPT do dia</a>}
          {links.map((l, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr 36px", gap: 6 }}>
              <input placeholder="Descrição" value={l.descricao || ""} onChange={(e) => setLinks(links.map((x, j) => (j === i ? { ...x, descricao: e.target.value } : x)))} style={inputStyle(th)} />
              <input placeholder="https://…" value={l.url || ""} onChange={(e) => setLinks(links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} style={inputStyle(th)} />
              <button aria-label="Remover link" onClick={() => setLinks(links.filter((_, j) => j !== i))} style={{ borderRadius: 10, border: `1px solid ${th.border}`, background: "none", color: c.neg, cursor: "pointer" }}>×</button>
            </div>
          ))}
          <button onClick={() => setLinks([...links, { descricao: "", url: "" }])} style={{ minHeight: 42, borderRadius: 10, border: `1px dashed ${th.border2 || th.border}`, background: "none", color: th.textSub, fontWeight: 700, cursor: "pointer" }}>+ Adicionar link</button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button disabled={!alterado || salvando} onClick={salvar} style={{ flex: 1, minHeight: 48, borderRadius: 12, border: 0, background: th.accent, color: "#fff", fontSize: 15, fontWeight: 800, cursor: "pointer", opacity: alterado ? 1 : 0.5 }}>{salvando ? "Salvando…" : "Salvar revisão do dia"}</button>
          {falhou ? <span style={{ fontSize: 13, fontWeight: 700, color: c.neg }}>Não salvou. Tenta de novo.</span>
            : alterado && <span style={{ fontSize: 13, fontWeight: 700, color: c.amb }}>alterações não salvas</span>}
        </div>
      </div>
      {editando && (
        <div onClick={(e) => e.stopPropagation()}>
          <RegistroTrade th={th} contas={dados?.contas || []} todosTrades={dados?.trades || []} trade={editando} dataPadrao={data} onFechar={() => setEditando(null)} onSalvo={() => setEditando(null)} />
        </div>
      )}
    </div>
  );
}

function RevisaoSemana({ th, c, dados, inicio, onVoltar, onAbrirDia, diaAberto, fecharDia }) {
  const linha = linhaSemana(dados, inicio);
  const anterior = linhaSemana(dados, somaDias(inicio, -7));
  const { dias } = semanaDe(inicio);
  const ts = dias.flatMap((d) => tradesAoVivo(dados, d));
  const r = resumo(ts);
  const furias = dias.filter((d) => furiaDoDia(dados, d)).length;
  const diasPassados = dias.filter((d) => d <= hojeISO() && (dados?.dias || []).some((x) => x.data === d));
  const rotinas = diasPassados.filter((d) => rotinaDoDia(dados, d).completa).length;
  const falhas = falhasChecklist(ts);
  const maxFalha = Math.max(1, ...falhas.map((f) => f.n));
  const pior = falhas.slice().sort((a, b) => b.n - a.n)[0];
  const [f, setF] = useState(null);
  const form = f || { q1: linha.q1, q2: linha.q2, q3: linha.q3, q4: linha.q4, foco: linha.foco, focoCumpriu: linha.focoCumpriu };
  const alterado = !!f;
  const [salvando, setSalvando] = useState(false);
  const revisada = linha.revisada === "sim";

  const [retorno, setRetorno] = useState(null);
  async function salvar() {
    setSalvando(true); setRetorno(null);
    try {
      await salvarSemana({ ...linha, ...form, revisada: "sim" });
      const q4 = (form.q4 || "").trim();
      if (q4) {
        const existente = (dados?.melhorias || []).find((mm) => mm.semana === inicio);
        await salvarMelhoria({ ...(existente || {}), semana: inicio, texto: q4, status: existente?.status || "aberta" });
      }
      setF(null);
      setRetorno({ ok: true, txt: `Salvo na planilha às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} ✓` });
    } catch { setRetorno({ ok: false, txt: "Não salvou. Tenta de novo." }); } finally { setSalvando(false); }
  }

  const tint = (tom) => ({ pos: [c.posBg, c.pos + "55"], amb: [c.ambBg, c.amb + "55"], neg: [c.negBg, c.neg + "55"], vazio: [th.resumeBg, th.border] }[tom]);
  const fimSemana = somaDias(inicio, 4);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, color: th.text }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={onVoltar} style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.textSub, fontSize: 14, fontWeight: 700, cursor: "pointer" }}>‹ {MESES[Number(inicio.slice(5, 7)) - 1]}</button>
          <div><Rotulo th={th} style={{ color: th.accent }}>Revisão semanal</Rotulo><h1 style={{ margin: "2px 0 0", fontSize: 28, fontWeight: 800 }}>{Number(inicio.slice(8))} a {Number(fimSemana.slice(8))} de {MESES[Number(fimSemana.slice(5, 7)) - 1]}</h1></div>
        </div>
        <Selo texto={revisada ? "Revisada" : "Revisão pendente"} cor={revisada ? c.pos : c.amb} fundo={revisada ? c.posBg : c.ambBg} style={{ fontSize: 13, padding: "8px 14px" }} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(150px, 100%), 1fr))", gap: 10 }}>
        {[
          ["R da semana", fmtR(r.r), `${r.n} trades · ${r.ganhos}G ${r.perdas}L ${r.zeros} 0x0`, corDe(r.r, c, th)],
          ["Precisão", r.precisao === null ? "—" : Math.round(r.precisao * 100) + "%", "meta ≥ 90%", r.precisao === null ? th.text : r.precisao >= 0.9 ? c.pos : c.amb],
          ["Trades limpos", `${r.limpos} de ${r.n}`, r.n ? Math.round((r.limpos / r.n) * 100) + "%" : "—", th.text],
          ["Dias de fúria", String(furias), "meta 0", furias ? c.neg : c.pos],
          ["Rotina completa", `${rotinas} de ${diasPassados.length}`, "dias", th.text],
          ["Erros", `${r.honestos} · ${r.conscientes}`, "honestos · conscientes", r.honestos + r.conscientes ? c.neg : th.text],
        ].map(([rot, v, sub, cor]) => (
          <div key={rot} style={{ padding: "14px 16px", borderRadius: 14, background: th.cardBg || th.surface, border: `1px solid ${th.border}` }}>
            <Rotulo th={th}>{rot}</Rotulo><p style={{ margin: "4px 0 0", fontFamily: MONO, fontSize: 22, fontWeight: 700, color: cor }}>{v}</p><p style={{ margin: "2px 0 0", fontSize: 12, color: th.textMuted }}>{sub}</p>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 8 }}>
        {dias.map((d, i) => {
          const tsd = tradesAoVivo(dados, d); const rd = resumo(tsd);
          const [bg, bd] = tint(rd.n ? tomPrecisao(rd.precisao) : "vazio");
          return (
            <button key={d} onClick={() => onAbrirDia(d)} style={{ textAlign: "left", minHeight: 66, padding: 12, borderRadius: 12, background: bg, border: `1px solid ${bd}`, color: th.text, cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 6 }}>
              <span style={{ display: "flex", justifyContent: "space-between" }}><b>{DIAS_CURTOS[i]}</b><span style={{ fontFamily: MONO, fontWeight: 700, color: rd.n ? corDe(rd.r, c, th) : th.textMuted }}>{rd.n ? fmtR(rd.r) : "—"}</span></span>
              <span style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: th.textMuted }}><span>{fmtDataCurta(d)}</span><span>{rd.n ? `${tsd.reduce((a, t) => a + (t.precisao || 0), 0)}/${5 * rd.n}` : "sem trade"}</span></span>
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))", gap: 16 }}>
        <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <strong style={{ fontSize: 16 }}>Onde a execução falhou</strong>
          <span style={{ fontSize: 13, color: th.textMuted }}>Itens do checklist que falharam nos {r.n} trades da semana</span>
          {falhas.map((fl) => (
            <div key={fl.nome} style={{ display: "grid", gridTemplateColumns: "170px 1fr 28px", gap: 10, alignItems: "center", fontSize: 14 }}>
              <span style={{ fontWeight: fl === pior && fl.n ? 800 : 600 }}>{fl.nome}</span>
              <div style={{ height: 10, borderRadius: 999, background: th.resumeBg }}><div style={{ height: "100%", borderRadius: 999, width: `${(fl.n / maxFalha) * 100}%`, background: fl === pior && fl.n ? c.amb : c.azul }} /></div>
              <span style={{ fontFamily: MONO, textAlign: "right" }}>{fl.n}</span>
            </div>
          ))}
          {pior && pior.n > 0
            ? <p style={{ margin: "4px 0 0", padding: "12px 14px", borderRadius: 10, background: c.ambBg, border: `1px solid ${c.amb}55`, fontSize: 14 }}><b>Ponto mais fraco: {pior.nome.toLowerCase()}.</b> {pior.n === 1 ? "1 trade falhou" : `${pior.n} trades falharam`} nesse item.</p>
            : r.n > 0 && <p style={{ margin: "4px 0 0", padding: "12px 14px", borderRadius: 10, background: c.posBg, fontSize: 14, fontWeight: 700, color: c.pos }}>Nenhuma falha no checklist nesta semana.</p>}
        </Card>
        <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <strong style={{ fontSize: 16 }}>Foco da semana passada</strong>
          <p style={{ margin: 0, padding: 14, borderRadius: 10, background: th.resumeBg, fontSize: 15, lineHeight: 1.5, color: anterior.foco ? th.text : th.textMuted }}>{anterior.foco ? `"${anterior.foco}"` : "Nenhum foco definido na semana anterior."}</p>
          {anterior.foco && <>
            <Rotulo th={th}>Cumpriu?</Rotulo>
            <div style={{ display: "flex", gap: 8 }}>{["Sim", "Parcial", "Não"].map((o) => <Pilula key={o} th={th} ativo={form.focoCumpriu === o} onClick={() => setF({ ...form, focoCumpriu: o })}>{o}</Pilula>)}</div>
          </>}
          <span style={{ fontSize: 12, color: th.textMuted }}>O foco que você define no fim desta revisão aparece todo dia no Hoje da próxima semana.</span>
        </Card>
      </div>

      <Card th={th} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))", gap: 16 }}>
        {PERGUNTAS.map(([k, p]) => (
          <label key={k} style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, fontWeight: 700 }}>{p}
            <textarea rows={4} value={form[k] || ""} placeholder={k === "q4" ? "Vai para Melhorias e possíveis ajustes, decididas no fim do mês ou do trimestre" : "Escreva aqui…"} onChange={(e) => setF({ ...form, [k]: e.target.value })} style={{ ...inputStyle(th), padding: 12, lineHeight: 1.5, resize: "vertical", fontWeight: 400 }} />
          </label>
        ))}
      </Card>

      <Card th={th} style={{ background: th.navActiveBg || th.resumeBg, display: "flex", flexWrap: "wrap", gap: 14, alignItems: "flex-end" }}>
        <label style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", gap: 8 }}>
          <Rotulo th={th} style={{ color: th.accent }}>Foco da próxima semana (uma coisa só)</Rotulo>
          <input value={form.foco || ""} onChange={(e) => setF({ ...form, foco: e.target.value })} style={{ ...inputStyle(th), minHeight: 48 }} />
        </label>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {alterado ? <span style={{ fontSize: 13, fontWeight: 700, color: c.amb }}>alterações não salvas</span>
            : retorno && <span style={{ fontSize: 13, fontWeight: 700, color: retorno.ok ? c.pos : c.neg }}>{retorno.txt}</span>}
          <button disabled={salvando} onClick={salvar} style={{ minHeight: 48, padding: "0 22px", borderRadius: 12, border: 0, background: th.accent, color: "#fff", fontSize: 15, fontWeight: 800, cursor: "pointer" }}>{salvando ? "Salvando…" : "Salvar revisão da semana"}</button>
        </div>
      </Card>

      {diaAberto && <GavetaDia th={th} c={c} dados={dados} data={diaAberto} onFechar={fecharDia} />}
    </div>
  );
}
