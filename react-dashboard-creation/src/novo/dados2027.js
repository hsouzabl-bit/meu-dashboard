// Dados do app 2027: uma carga única (init) + gravações pontuais.
// Sem URL configurada, roda em "modo local" (salva só neste navegador) pra dar pra testar antes do script existir.
import { useEffect, useState } from "react";
import { CONTAS_PADRAO } from "./config2027";

export const API_2027 = "https://script.google.com/macros/s/AKfycbwPOVCVjFcXEoLqfvdzIOIxWUEhC6QhLQPDSEJsosaFrqqkLM05myO80OSMxJYKtIJm/exec"; // URL do App da Web da planilha 2027 (termina em /exec)

const CHAVE_CACHE = "cache_2027_init_v1";
const CHAVE_LOCAL = "local_2027_v1";
export const MODO_LOCAL = !API_2027;

/* ───────── leitura/gravação ───────── */

function fetchComRetry(url, tentativas = 3, delayMs = 1200) {
  return fetch(url)
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .catch((err) => {
      if (tentativas <= 1) throw err;
      return new Promise((res) => setTimeout(res, delayMs)).then(() => fetchComRetry(url, tentativas - 1, delayMs));
    });
}

async function post(action, payload) {
  if (MODO_LOCAL) return postLocal(action, payload);
  let ultimoErro;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(API_2027, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ action, ...payload }) });
      const j = await r.json();
      if (!j.ok) throw new Error(j.erro || "erro no servidor");
      return j;
    } catch (e) { ultimoErro = e; await new Promise((res) => setTimeout(res, 1200)); }
  }
  throw ultimoErro;
}

/* ───────── modo local ───────── */

function lerLocal() {
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE_LOCAL));
    if (d) return d;
  } catch { /* vazio */ }
  return { contas: CONTAS_PADRAO.map((c, i) => ({ conta: c.conta, r: String(c.r), soMesas: c.soMesas ? "sim" : "nao", ativa: "sim", ordem: String(i + 1) })), trades: [], dias: [], semanas: [], melhorias: [], prints: {} };
}
function gravarLocal(d) { try { localStorage.setItem(CHAVE_LOCAL, JSON.stringify(d)); } catch { throw new Error("Sem espaço no navegador para o modo local"); } }
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

async function postLocal(action, p) {
  const d = lerLocal();
  const up = (lista, chave, obj) => { const i = d[lista].findIndex((x) => x[chave] === obj[chave]); if (i >= 0) d[lista][i] = obj; else d[lista].push(obj); };
  if (action === "saveTrade") { const t = { ...p.trade }; if (!t.id) t.id = uuid(); up("trades", "id", t); gravarLocal(d); return { ok: true, id: t.id, trade: t }; }
  if (action === "deleteTrade") { const t = d.trades.find((x) => x.id === p.id); if (t?.printId) delete d.prints[t.printId]; d.trades = d.trades.filter((x) => x.id !== p.id); gravarLocal(d); return { ok: true }; }
  if (action === "savePrint") { const id = "local-" + uuid(); d.prints[id] = { mime: p.mime, base64: p.base64 }; gravarLocal(d); return { ok: true, id }; }
  if (action === "saveDia") { up("dias", "data", p.dia); gravarLocal(d); return { ok: true }; }
  if (action === "saveSemana") { up("semanas", "inicio", p.semana); gravarLocal(d); return { ok: true }; }
  if (action === "saveMelhoria") { const m = { ...p.melhoria }; if (!m.id) m.id = uuid(); up("melhorias", "id", m); gravarLocal(d); return { ok: true, id: m.id, melhoria: m }; }
  throw new Error("ação desconhecida: " + action);
}

/* ───────── normalização (planilha guarda tudo como texto) ───────── */

const num = (v) => (v === "" || v === null || v === undefined ? null : Number(String(v).replace(",", ".")));
const js = (v, padrao) => { if (v && typeof v === "object") return v; try { return v ? JSON.parse(v) : padrao; } catch { return padrao; } };

// As tags do trade (ex.: tendência 20+ barras, entrada no M2) viajam junto com os filtros na mesma coluna,
// para não precisar mudar a planilha: [..] (antigo) ou {"lista":[..],"tags":{..}}.
function filtrosETags(v) {
  const x = js(v, []);
  if (Array.isArray(x)) return { filtros: x, tags: {} };
  return { filtros: x.lista || [], tags: x.tags || {} };
}

export function normalizarTrade(t) {
  return {
    ...t,
    stopPts: num(t.stopPts), alvoPts: num(t.alvoPts), resultadoPts: num(t.resultadoPts), men: num(t.men), mep: num(t.mep),
    contas: js(t.contas, []), regras: js(t.regras, []), ...filtrosETags(t.filtros), emocional: js(t.emocional, []), checklist: js(t.checklist, []),
    precisao: num(t.precisao) ?? 0,
  };
}
function normalizarConta(c) { return { conta: c.conta, r: num(c.r) || 0, soMesas: c.soMesas === "sim" || c.soMesas === true, ativa: c.ativa !== "nao", ordem: num(c.ordem) || 99 }; }
function normalizarDia(d) { return { ...d, rotina: js(d.rotina, {}), links: js(d.links, []) }; }

function normalizar(j) {
  const contas = (j.contas || []).map(normalizarConta).filter((c) => c.ativa).sort((a, b) => a.ordem - b.ordem);
  const cfg = (nome) => CONTAS_PADRAO.find((c) => c.conta === nome) || {};
  return {
    contas: contas.map((c) => ({ ...cfg(c.conta), ...c })),
    trades: (j.trades || []).map(normalizarTrade),
    dias: (j.dias || []).map(normalizarDia),
    semanas: j.semanas || [],
    melhorias: j.melhorias || [],
  };
}

/* ───────── store compartilhado entre as abas ───────── */

let estado = { carregando: true, erro: null, dados: null };
try { const c = JSON.parse(localStorage.getItem(CHAVE_CACHE)); if (c) estado = { carregando: true, erro: null, dados: normalizar(c) }; } catch { /* sem cache */ }
const ouvintes = new Set();
let iniciado = false;
function setEstado(p) { estado = { ...estado, ...p }; ouvintes.forEach((f) => f(estado)); }

export async function recarregar2027() {
  setEstado({ carregando: true, erro: null });
  try {
    let bruto;
    if (MODO_LOCAL) { const d = lerLocal(); bruto = { contas: d.contas, trades: d.trades, dias: d.dias, semanas: d.semanas, melhorias: d.melhorias }; }
    else {
      bruto = await fetchComRetry(`${API_2027}?action=init`);
      if (!bruto.ok) throw new Error(bruto.erro || "erro ao carregar");
      try { localStorage.setItem(CHAVE_CACHE, JSON.stringify(bruto)); } catch { /* cache cheio: segue sem cache */ }
    }
    setEstado({ carregando: false, dados: normalizar(bruto) });
  } catch (e) {
    setEstado({ carregando: false, erro: "Não carregou a planilha: " + String(e.message || e) });
  }
}

export function useDados2027() {
  const [s, setS] = useState(estado);
  useEffect(() => {
    ouvintes.add(setS);
    setS(estado); // pega o que mudou entre o primeiro render e a inscrição
    if (!iniciado) { iniciado = true; recarregar2027(); }
    return () => ouvintes.delete(setS);
  }, []);
  return s;
}

function serializarTrade(t) {
  const tags = t.tags && Object.keys(t.tags).length ? t.tags : null;
  const { tags: _fora, ...resto } = t;
  return { ...resto, contas: t.contas || [], regras: t.regras || [], filtros: tags ? { lista: t.filtros || [], tags } : (t.filtros || []), emocional: t.emocional || [], checklist: t.checklist || [] };
}

function atualizarLista(lista, chave, obj) {
  const d = estado.dados || { contas: [], trades: [], dias: [], semanas: [], melhorias: [] };
  const arr = d[lista].slice();
  const i = arr.findIndex((x) => x[chave] === obj[chave]);
  if (i >= 0) arr[i] = obj; else arr.push(obj);
  setEstado({ dados: { ...d, [lista]: arr } });
}

export async function salvarTrade(t) {
  const j = await post("saveTrade", { trade: serializarTrade(t) });
  const salvo = normalizarTrade({ ...t, ...j.trade, id: j.id });
  atualizarLista("trades", "id", salvo);
  return salvo;
}

export async function excluirTrade(id) {
  await post("deleteTrade", { id });
  const d = estado.dados;
  setEstado({ dados: { ...d, trades: d.trades.filter((x) => x.id !== id) } });
}

// Gravação otimista: a tela muda na hora e a planilha é atualizada em segundo plano.
// Se a planilha recusar, a tela volta ao que era.
async function otimista(lista, chave, obj, acao, payload) {
  const antes = estado.dados ? estado.dados[lista] : null;
  atualizarLista(lista, chave, obj);
  try { return await post(acao, payload); }
  catch (e) {
    if (antes) setEstado({ dados: { ...estado.dados, [lista]: antes }, erro: "Não salvou na planilha: " + (e.message || e) });
    throw e;
  }
}
export async function salvarDia(dia) { await otimista("dias", "data", normalizarDia(dia), "saveDia", { dia }); }
export async function salvarSemana(semana) { await otimista("semanas", "inicio", semana, "saveSemana", { semana }); }
export async function salvarMelhoria(m) {
  if (m.id) { await otimista("melhorias", "id", m, "saveMelhoria", { melhoria: m }); return m.id; }
  const j = await post("saveMelhoria", { melhoria: m }); atualizarLista("melhorias", "id", { ...m, id: j.id }); return j.id;
}

/* ───────── prints ───────── */

const cachePrints = new Map();
export async function carregarPrint(id) {
  if (!id) return null;
  if (cachePrints.has(id)) return cachePrints.get(id);
  let j;
  if (MODO_LOCAL) { const p = lerLocal().prints[id]; if (!p) return null; j = p; }
  else { j = await fetchComRetry(`${API_2027}?action=getPrint&id=${encodeURIComponent(id)}`); if (!j.ok) throw new Error(j.erro); }
  const url = `data:${j.mime || "image/jpeg"};base64,${j.base64}`;
  cachePrints.set(id, url);
  return url;
}

export async function enviarPrint(arquivo, data) {
  const { base64, mime } = await comprimirImagem(arquivo);
  const j = await post("savePrint", { base64, mime, data });
  cachePrints.set(j.id, `data:${mime};base64,${base64}`);
  return j.id;
}

// Reduz o print pra ~200KB: lado maior até 1600px, JPEG com qualidade decrescente.
export function comprimirImagem(arquivo, maxLado = 1600, alvo = 200 * 1024) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(arquivo);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const esc = Math.min(1, maxLado / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * esc); cv.height = Math.round(img.height * esc);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      let q = 0.85, dataUrl = cv.toDataURL("image/jpeg", q);
      while (dataUrl.length * 0.75 > alvo && q > 0.45) { q -= 0.1; dataUrl = cv.toDataURL("image/jpeg", q); }
      resolve({ base64: dataUrl.split(",")[1], mime: "image/jpeg", previa: dataUrl });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Não consegui ler a imagem")); };
    img.src = url;
  });
}

/* ───────── datas (sempre strings AAAA-MM-DD, sem fuso) ───────── */

export const pad = (n) => String(n).padStart(2, "0");
export const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const isoDe = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dataDe = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
export const somaDias = (iso, n) => { const d = dataDe(iso); d.setDate(d.getDate() + n); return isoDe(d); };
export const segundaDa = (iso) => { const d = dataDe(iso); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return isoDe(d); };
export const DIAS_SEM = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const fmtDataLonga = (iso) => { const d = dataDe(iso); return `${DIAS_SEM[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const fmtDataCurta = (iso) => { const d = dataDe(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
