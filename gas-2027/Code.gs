/**
 * App Trader 2027 — backend
 * Script ligado à planilha "Diário 2027".
 *
 * Instalação (uma vez):
 *   1. Na planilha: Extensões → Apps Script → apagar o conteúdo e colar este arquivo.
 *   2. Selecionar a função "setup" no topo e clicar em Executar (autorizar quando pedir).
 *   3. Implantar → Nova implantação → Tipo: App da Web
 *        Executar como: Eu · Quem pode acessar: Qualquer pessoa
 *   4. Copiar a URL que termina em /exec.
 * Toda alteração neste código exige Implantar → Gerenciar implantações → editar → "Nova versão".
 */

const VERSAO = '2027.1';

const ABAS = {
  Trades: ['id', 'data', 'hora', 'setup', 'direcao', 'stopPts', 'alvoPts', 'resultadoPts', 'men', 'mep',
    'onde', 'contas', 'regras', 'filtros', 'tag', 'emocional', 'descricao', 'saida', 'saidaDetalhe', 'rxr',
    'checklist', 'precisao', 'erroTipo', 'erroDesc', 'printId', 'criadoEm', 'atualizadoEm'],
  Contas: ['conta', 'r', 'soMesas', 'ativa', 'ordem'],
  Dias: ['data', 'disposicao', 'sono', 'emocional', 'frase', 'intencao', 'rotina', 'pptLink', 'revisaoGeral',
    'links', 'atualizadoEm'],
  Semanas: ['inicio', 'q1', 'q2', 'q3', 'q4', 'foco', 'focoCumpriu', 'revisada', 'atualizadoEm'],
  Melhorias: ['id', 'semana', 'texto', 'ocorrencias', 'status', 'criadoEm', 'atualizadoEm'],
};

// conta · R em reais · entra em "Só mesas"? · ativa · ordem
const CONTAS_INICIAIS = [
  ['Real', '100', 'nao', 'sim', '1'],
  ['MIDE 4', '300', 'nao', 'sim', '2'],
  ['MIDE 5', '750', 'sim', 'sim', '3'],
  ['Teste 2k', '300', 'sim', 'sim', '4'],
];

const CHAVE_PASTA = 'PASTA_PRINTS_ID';
const TZ = 'America/Sao_Paulo';

/* ───────────────────────── instalação ───────────────────────── */

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(ABAS).forEach(function (nome) {
    let sh = ss.getSheetByName(nome);
    if (!sh) sh = ss.insertSheet(nome);
    const cab = ABAS[nome];
    // tudo como texto: evita a planilha converter datas e horários sozinha
    sh.getRange(1, 1, Math.max(sh.getMaxRows(), 1000), cab.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  const contas = ss.getSheetByName('Contas');
  if (contas.getLastRow() < 2) {
    contas.getRange(2, 1, CONTAS_INICIAIS.length, CONTAS_INICIAIS[0].length).setValues(CONTAS_INICIAIS);
  }
  const padrao = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (padrao && ss.getSheets().length > 1 && padrao.getLastRow() === 0) ss.deleteSheet(padrao);
  pastaRaiz_();
  return 'ok';
}

/* ───────────────────────── entrada HTTP ───────────────────────── */

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'init') return json_(init_());
    if (p.action === 'getPrint') return json_(getPrint_(p.id));
    if (p.action === 'ping') return json_({ ok: true, versao: VERSAO });
    return json_({ ok: false, erro: 'ação desconhecida: ' + p.action });
  } catch (err) {
    return json_({ ok: false, erro: String(err && err.message || err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    switch (body.action) {
      case 'saveTrade': return json_(saveTrade_(body.trade));
      case 'deleteTrade': return json_(deleteTrade_(body.id));
      case 'savePrint': return json_(savePrint_(body));
      case 'saveDia': return json_(upsert_('Dias', 'data', carimbo_(body.dia)));
      case 'saveSemana': return json_(upsert_('Semanas', 'inicio', carimbo_(body.semana)));
      case 'saveMelhoria': return json_(saveMelhoria_(body.melhoria));
      case 'saveConta': return json_(upsert_('Contas', 'conta', body.conta));
      default: return json_({ ok: false, erro: 'ação desconhecida: ' + body.action });
    }
  } catch (err) {
    return json_({ ok: false, erro: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* ───────────────────────── leitura ───────────────────────── */

function init_() {
  return {
    ok: true,
    versao: VERSAO,
    contas: ler_('Contas'),
    trades: ler_('Trades'),
    dias: ler_('Dias'),
    semanas: ler_('Semanas'),
    melhorias: ler_('Melhorias'),
  };
}

function ler_(nome) {
  const sh = aba_(nome);
  const cab = ABAS[nome];
  const ultima = sh.getLastRow();
  if (ultima < 2) return [];
  // +3 de folga: a planilha às vezes informa a última linha errado
  const vals = sh.getRange(2, 1, ultima - 1 + 3, cab.length).getDisplayValues();
  const out = [];
  vals.forEach(function (row) {
    if (!String(row[0]).trim()) return;
    const o = {};
    cab.forEach(function (c, i) { o[c] = row[i]; });
    out.push(o);
  });
  return out;
}

/* ───────────────────────── escrita ───────────────────────── */

function saveTrade_(t) {
  if (!t) throw new Error('trade vazio');
  if (!t.id) { t.id = Utilities.getUuid(); t.criadoEm = agora_(); }
  carimbo_(t);
  if (t.printId) renomearPrint_(t);
  upsert_('Trades', 'id', t);
  return { ok: true, id: t.id, trade: t };
}

function deleteTrade_(id) {
  const sh = aba_('Trades');
  const linha = acharLinha_(sh, 'Trades', 'id', id);
  if (!linha) return { ok: true, removido: false };
  const printId = sh.getRange(linha, ABAS.Trades.indexOf('printId') + 1).getDisplayValue();
  if (printId) { try { DriveApp.getFileById(printId).setTrashed(true); } catch (x) {} }
  sh.deleteRow(linha);
  return { ok: true, removido: true };
}

function saveMelhoria_(m) {
  if (!m) throw new Error('melhoria vazia');
  if (!m.id) { m.id = Utilities.getUuid(); m.criadoEm = agora_(); }
  carimbo_(m);
  upsert_('Melhorias', 'id', m);
  return { ok: true, id: m.id, melhoria: m };
}

function upsert_(nome, chave, obj) {
  if (!obj || !obj[chave]) throw new Error('falta ' + chave + ' em ' + nome);
  const sh = aba_(nome);
  const cab = ABAS[nome];
  const linhaVals = cab.map(function (c) {
    const v = obj[c];
    if (v === undefined || v === null) return '';
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  });
  const linha = acharLinha_(sh, nome, chave, obj[chave]);
  if (linha) {
    sh.getRange(linha, 1, 1, cab.length).setNumberFormat('@').setValues([linhaVals]);
  } else {
    const nova = sh.getLastRow() + 1;
    sh.getRange(nova, 1, 1, cab.length).setNumberFormat('@').setValues([linhaVals]);
  }
  return { ok: true };
}

function acharLinha_(sh, nome, chave, valor) {
  const col = ABAS[nome].indexOf(chave) + 1;
  const ultima = sh.getLastRow();
  if (ultima < 2) return 0;
  const vals = sh.getRange(2, col, ultima - 1 + 3, 1).getDisplayValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) === String(valor)) return i + 2;
  }
  return 0;
}

/* ───────────────────────── prints no Drive ───────────────────────── */

function savePrint_(b) {
  if (!b.base64) throw new Error('imagem vazia');
  const mes = String(b.data || hoje_()).slice(0, 7); // 2027-01
  const pasta = pastaMes_(mes);
  const nome = b.nome || ('print_' + agora_().replace(/[^0-9]/g, '') + '.jpg');
  const blob = Utilities.newBlob(Utilities.base64Decode(b.base64), b.mime || 'image/jpeg', nome);
  const file = pasta.createFile(blob);
  return { ok: true, id: file.getId() };
}

function getPrint_(id) {
  if (!id) throw new Error('sem id');
  const blob = DriveApp.getFileById(id).getBlob();
  return { ok: true, mime: blob.getContentType(), base64: Utilities.base64Encode(blob.getBytes()) };
}

// 2027-01-02_0912_PB-MME20_venda.jpg
function renomearPrint_(t) {
  try {
    const setup = String(t.setup || 'trade').replace(/\s+/g, '-').replace(/[^\w\-]/g, '');
    const hora = String(t.hora || '').replace(':', '');
    const nome = [t.data, hora, setup, t.direcao].filter(String).join('_') + '.jpg';
    const f = DriveApp.getFileById(t.printId);
    if (f.getName() !== nome) f.setName(nome);
    const mes = String(t.data || '').slice(0, 7);
    if (mes) {
      const destino = pastaMes_(mes);
      const pais = f.getParents();
      const atual = pais.hasNext() ? pais.next() : null;
      if (!atual || atual.getId() !== destino.getId()) f.moveTo(destino);
    }
  } catch (x) { /* print não pode travar o salvamento do trade */ }
}

function pastaRaiz_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(CHAVE_PASTA);
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) {} }
  const pasta = DriveApp.createFolder('App Trader 2027 — Prints');
  props.setProperty(CHAVE_PASTA, pasta.getId());
  return pasta;
}

function pastaMes_(mes) {
  const raiz = pastaRaiz_();
  const it = raiz.getFoldersByName(mes);
  return it.hasNext() ? it.next() : raiz.createFolder(mes);
}

/* ───────────────────────── utilidades ───────────────────────── */

function aba_(nome) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nome);
  if (!sh) throw new Error('aba ' + nome + ' não existe — rode setup()');
  return sh;
}

function carimbo_(o) { if (o) o.atualizadoEm = agora_(); return o; }
function agora_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss"); }
function hoje_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
