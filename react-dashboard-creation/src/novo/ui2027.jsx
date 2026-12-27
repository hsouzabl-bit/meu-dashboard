// Peças visuais compartilhadas pelas abas 2027. As cores vêm do tema (th) do app.

export function cores(th) {
  const dark = th.dark !== false;
  return {
    pos: dark ? "#4ECB8D" : "#1E8E5A",
    neg: dark ? "#F2A3A3" : "#C2413B",
    amb: dark ? "#E7B95A" : "#A66A00",
    azul: dark ? "#7FC6F0" : "#2367A6",
    posBg: dark ? "rgba(78,203,141,0.12)" : "rgba(30,142,90,0.10)",
    negBg: dark ? "rgba(242,163,163,0.12)" : "rgba(194,65,59,0.08)",
    ambBg: dark ? "rgba(231,185,90,0.12)" : "rgba(166,106,0,0.08)",
    azulBg: dark ? "rgba(127,198,240,0.12)" : "rgba(35,103,166,0.08)",
  };
}

export const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

export const fmtR = (r) => {
  if (r === null || r === undefined || Number.isNaN(r)) return "—";
  const v = Math.round(r * 100) / 100;
  if (v === 0) return "0R";
  const s = Math.abs(v).toFixed(Math.abs(v) % 1 === 0 ? 0 : (Math.abs(v * 10) % 1 === 0 ? 1 : 2)).replace(".", ",");
  return (v > 0 ? "+" : "−") + s + "R";
};
export const fmtReais = (v) => {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  const r = Math.round(v);
  return (r < 0 ? "−R$ " : r > 0 ? "+R$ " : "R$ ") + Math.abs(r).toLocaleString("pt-BR");
};
export const corDe = (v, c, th) => (v > 0 ? c.pos : v < 0 ? c.neg : th.textSub);

export function Card({ th, children, style }) {
  return (
    <div style={{ background: th.cardBg || th.surface, border: `1px solid ${th.border}`, borderRadius: 16, padding: 20, boxShadow: th.cardShadow, ...style }}>
      {children}
    </div>
  );
}

export function Rotulo({ th, children, style }) {
  return <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: "0.1em", color: th.textMuted, textTransform: "uppercase", ...style }}>{children}</p>;
}

export function Pilula({ th, ativo, cor, onClick, children, style, title }) {
  const c = cor || th.accent;
  return (
    <button type="button" onClick={onClick} title={title} aria-pressed={!!ativo}
      style={{ minHeight: 40, padding: "0 14px", borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit",
        background: ativo ? th.navActiveBg || th.resumeBg : th.resumeBg || th.surface, color: ativo ? c : th.textSub,
        border: `1px solid ${ativo ? c : th.border}`, ...style }}>
      {children}
    </button>
  );
}

export function Selo({ texto, cor, fundo, style }) {
  return <span style={{ display: "inline-block", padding: "3px 9px", borderRadius: 999, fontSize: 11, fontWeight: 800, letterSpacing: "0.04em", color: cor, background: fundo, whiteSpace: "nowrap", ...style }}>{texto}</span>;
}

export function corDaTag(tag, c) {
  if (tag === "IMPECÁVEL") return [c.amb, c.ambBg];
  if (tag === "MUITO BOM") return [c.pos, c.posBg];
  if (tag === "BOM") return [c.azul, c.azulBg];
  return [c.neg, c.negBg];
}

export const inputStyle = (th) => ({
  minHeight: 42, padding: "0 12px", borderRadius: 10, border: `1px solid ${th.border2 || th.border}`, background: th.bg, color: th.text,
  fontSize: 15, fontFamily: "inherit", boxSizing: "border-box", width: "100%",
});

// Tela de celular (até 760px de largura)
import { useEffect as _useEffect, useState as _useState } from "react";
export function useMobile() {
  const q = "(max-width: 760px)";
  const [m, setM] = _useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  _useEffect(() => {
    const mq = window.matchMedia(q); const f = (e) => setM(e.matches);
    mq.addEventListener ? mq.addEventListener("change", f) : mq.addListener(f);
    return () => { mq.removeEventListener ? mq.removeEventListener("change", f) : mq.removeListener(f); };
  }, []);
  return m;
}
