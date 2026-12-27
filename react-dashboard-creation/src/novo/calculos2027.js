// Contas do dia/semana/mês usadas por Hoje, Revisões, Hábitos e Painel.
import { resultadoReais, CHECKLIST, STOPS_POR_CONTA } from "./config2027";
import { itensDoDia } from "./Rotina2027";
import { segundaDa, somaDias, dataDe, hojeISO } from "./dados2027";

export const rDoTrade = (t) => (t.stopPts ? (Number(t.resultadoPts) || 0) / t.stopPts : 0);
export function reaisDoTrade(t, conta) {
  return (t.contas || []).filter((c) => !conta || c.conta === conta).reduce((s, c) => s + resultadoReais(t.resultadoPts || 0, c.ctts || 0), 0);
}

export const emAberto = (t) => t.resultadoPts === null || t.resultadoPts === undefined || t.resultadoPts === "";

// Trades em aberto (só a entrada registrada) ficam fora das contas até terem resultado.
export function resumo(todos, conta) {
  const trades = todos.filter((t) => !emAberto(t));
  const n = trades.length;
  const r = trades.reduce((s, t) => s + rDoTrade(t), 0);
  const reais = trades.reduce((s, t) => s + reaisDoTrade(t, conta), 0);
  const ganhos = trades.filter((t) => (t.resultadoPts || 0) > 0).length;
  const perdas = trades.filter((t) => (t.resultadoPts || 0) < 0).length;
  const itens = trades.reduce((s, t) => s + (t.precisao || 0), 0);
  const limpos = trades.filter((t) => t.precisao === 5).length;
  const honestos = trades.filter((t) => t.erroTipo === "Honesto").length;
  const conscientes = trades.filter((t) => t.erroTipo === "Consciente").length;
  return { n, r, reais, ganhos, perdas, zeros: n - ganhos - perdas, acerto: n ? ganhos / n : 0, precisao: n ? itens / (5 * n) : null, limpos, honestos, conscientes };
}

export const tradesAoVivo = (dados, data) => (dados?.trades || []).filter((t) => t.data === data && t.onde !== "REPLAY");

// Por conta no dia: trades, stops, R$ e se passou dos limites (dia de fúria)
export function contasDoDia(dados, data) {
  const ts = tradesAoVivo(dados, data);
  return (dados?.contas || []).map((k) => {
    const doK = ts.filter((t) => (t.contas || []).some((x) => x.conta === k.conta));
    const reais = doK.reduce((s, t) => s + reaisDoTrade(t, k.conta), 0);
    const stops = doK.filter((t) => (t.resultadoPts || 0) < 0).length;
    const max = k.maxTrades || 99;
    return { ...k, n: doK.length, max, stops, reais, furia: doK.length > max || reais < -2 * k.r || stops > STOPS_POR_CONTA };
  });
}
export const furiaDoDia = (dados, data) => contasDoDia(dados, data).some((k) => k.furia);

export function rotinaDoDia(dados, data) {
  const itens = itensDoDia(dados, data);
  const feitos = itens.filter((i) => i.feito).length;
  return { itens, feitos, total: itens.length, completa: feitos === itens.length };
}

// Itens do checklist que falharam num conjunto de trades: [{nome, n}]
export function falhasChecklist(todos) {
  const trades = todos.filter((t) => !emAberto(t));
  return CHECKLIST.map((nome, i) => ({ nome, n: trades.filter((t) => t.checklist && t.checklist.length && !t.checklist[i]).length }));
}

export const diasUteis = (ini, fim) => { const out = []; let d = ini; while (d <= fim) { const w = dataDe(d).getDay(); if (w >= 1 && w <= 5) out.push(d); d = somaDias(d, 1); } return out; };
export const semanaDe = (data) => { const s = segundaDa(data); return { inicio: s, fim: somaDias(s, 4), dias: [0, 1, 2, 3, 4].map((i) => somaDias(s, i)) }; };

// Faixas de cor por precisão (1 = 100%)
export function tomPrecisao(p) { if (p === null || p === undefined) return "vazio"; if (p >= 1) return "pos"; if (p >= 0.8) return "amb"; return "neg"; }

// O foco que vale nesta semana foi definido na revisão da semana anterior.
export function focoDaSemanaAtual(dados, data = hojeISO()) {
  const ini = somaDias(segundaDa(data), -7);
  return ((dados?.semanas || []).find((s) => s.inicio === ini) || {}).foco || "";
}
