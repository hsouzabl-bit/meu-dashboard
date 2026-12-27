// Plano de Trade — 1º trimestre de 2027.
// Tudo que o app precisa saber do plano fica aqui: mudou o plano, muda só este arquivo.

export const CONTAS_PADRAO = [
  { conta: "Real",     r: 100, soMesas: false, maxCtts: 2 },
  { conta: "MIDE 4",   r: 300, soMesas: false },
  { conta: "MIDE 5",   r: 750, soMesas: true },
  { conta: "Teste 2k", r: 300, soMesas: true },
];

// Onde o trade entrou
export const ONDE = [
  { id: "TODAS",  label: "Todas",     tag: "TODAS" },
  { id: "MESAS",  label: "Só mesas",  tag: "SÓ MESAS" },
  { id: "REPLAY", label: "Replay",    tag: "REPLAY" },
];

export const STOP_MAX = 500;

// Contratos para usar o R cheio: R ÷ (stop ÷ 5), arredondado pra baixo, mínimo 1.
export function cttsPadrao(conta, stopPts) {
  const st = Number(stopPts) || 0;
  if (st <= 0) return 1;
  let c = Math.max(1, Math.floor((conta.r * 5) / st));
  if (conta.maxCtts) c = Math.min(c, conta.maxCtts);
  return c;
}
export const riscoReais = (stopPts, ctts) => (Number(stopPts) * Number(ctts)) / 5;
export const resultadoReais = (pts, ctts) => (Number(pts) * Number(ctts)) / 5;

export const SETUPS = [
  {
    nome: "Abertura B1 M2",
    regras: ["Só a b1 do M2.", "Entrada no fechamento ou na violação.", "Se fechar rápido, entra além do fechamento da b1. Nunca no recuo."],
    filtros: ["A favor de ideias do M15 ou do M60.", "B1 revertendo 20+ fechamentos do M2.", "Confluência na região: DB/DT, fibo, média de TF maior ou LC.", "Acionando setup do diário."],
    saida: "Momentum: sem continuidade, zera; barra de indefinição, zera na hora.",
  },
  {
    nome: "TRM",
    regras: ["Afastamento: 3 barras do M5 sem tocar a MME9 (gap ou clímax substitui).", "Região de trava: DB/DT, fibo, média de TF maior ou MM200 inclinada contra.", "Gatilho: inside, outside, martelo, shooting star ou 2BR. Doji nunca."],
    filtros: ["Clímax logo antes da barra de sinal.", "Alvo de fibo na região.", "Cluster ou confluência de travas.", "Esticado até da MME9 do M2."],
  },
  {
    nome: "PB MME9",
    regras: ["Estrutura de tendência: no mínimo 2 T/F direcionais.", "PB até a MME9, a favor da estrutura.", "Espaço até o T/F prévio, ou alvo de alta probabilidade em aberto.", "Gatilho favorável: IB, OB, rejeição ou 2BR."],
    filtros: ["Primeiro teste da 9 no dia.", "Médias alinhadas, abertas e direcionais.", "A favor de movimento prévio realmente forte.", "Alvo de alta probabilidade em aberto."],
  },
  {
    nome: "PB MME20",
    regras: ["Estrutura de tendência: no mínimo 2 T/F direcionais.", "PB até a MME20, a favor da estrutura.", "Espaço até o T/F prévio, ou alvo de alta probabilidade em aberto.", "Gatilho favorável: IB, OB, rejeição ou 2BR."],
    filtros: ["Ser H/L 2 ou 3.", "Médias alinhadas, abertas e direcionais.", "Tendência jovem, de até 30 barras.", "Confluência no PB: VWAP, fibo 50/61,8% ou T/F prévio."],
  },
  {
    nome: "Gap de média",
    regras: ["Tendência estabelecida: 20+ barras de um lado da MM20.", "Gap de média: barra inteira do outro lado da MM20, já fechada.", "Correção fora de micro canal, ou entrada H2/L2.", "Gatilho favorável na volta, a favor da tendência original."],
    filtros: ["Barra de sinal excelente.", "DB/DT com o T/F prévio.", "PB na MM50.", "A favor da tendência do M60."],
  },
  {
    nome: "TC de pós",
    regras: ["S/R horizontal rompido.", "Força mínima: barra fechando com folga além do nível, e outra além dela.", "Entrada por cima/baixo do ponto rompido, nunca dentro.", "Gatilho favorável: IB, OB, rejeição ou 2BR. Doji nunca."],
    filtros: ["Médias abertas, alinhadas e direcionais.", "T/F relevante.", "Correção comportada até o rompimento, tocando a MME9.", "Alvo de alta probabilidade em aberto."],
  },
  {
    nome: "DMF",
    regras: ["Vem de um equilíbrio (TTR só com 10+ barras).", "Rompimento com separação de 20%+ do range.", "Gatilho: barra de continuidade, entrada até 2 barras depois. Doji nunca.", "Barra de sinal no máximo a 4ª consecutiva a favor."],
    filtros: ["Espaço livre até a projeção 1x1.", "Volume da barra de rompimento acima da média.", "Rompimento partindo da MME9 ou perto dela.", "A favor da tendência do M60."],
    saida: "Pá-pum: a barra de entrada tem que fechar de continuidade.",
  },
  {
    nome: "EQL na falha",
    regras: ["Range formado: 2 topos e 2 fundos, ou volta em V/A.", "Preço numa extremidade, com a tentativa de rompimento falhando.", "Gatilho de falha: indefinição ou doji na extremidade.", "Stop 20%+ fora do range e 1x1 cabendo até os 50%."],
    filtros: ["Entrada a favor da direção do M60.", "Extremo com referência relevante.", "Mais de uma barra de indefinição na região.", "B1 do M5 ou do M15 foi doji."],
  },
  {
    nome: "Reversão s/ SB",
    regras: ["Esticado: 3 barras do M5 sem tocar a MME9.", "DB/DT obrigatório.", "Projeção de fibo em confluência.", "A favor do M60.", "Primeiro teste da região."],
    filtros: ["Movimentação climática até o ponto.", "Confluência de travas.", "Premissa direcional ativa no M15 ou M60.", "Esticado até da MME9 do M2."],
  },
];

export const FORA_DO_PLANO = "Fora do plano";

export const TAGS = {
  2: "BOM",
  3: "MUITO BOM",
  4: "IMPECÁVEL",
};

export function calcularTag(setupNome, regras, filtros) {
  const s = SETUPS.find((x) => x.nome === setupNome);
  if (!s) return "FORA DO PLANO";
  const rOk = s.regras.every((_, i) => regras?.[i]);
  const nF = (filtros || []).filter(Boolean).length;
  if (!rOk || nF < 2) return "FORA DO PLANO";
  return TAGS[Math.min(nF, 4)];
}

export const EMOCIONAL = [
  { nome: "Calmo", tom: "bom" }, { nome: "Focado", tom: "bom" }, { nome: "Paciente", tom: "bom" }, { nome: "Confiante", tom: "bom" },
  { nome: "Cauteloso", tom: "medio" }, { nome: "Cansado", tom: "medio" }, { nome: "Entediado", tom: "medio" }, { nome: "Distraído", tom: "medio" },
  { nome: "Ansioso", tom: "ruim" }, { nome: "Com medo", tom: "ruim" }, { nome: "Impulsivo", tom: "ruim" }, { nome: "Vingativo", tom: "ruim" },
];

export const SAIDA_PASSIVA = ["Alvo", "Stop"];
export const SAIDA_ATIVA = [
  "Proteção (80% do alvo)",
  "MEN (70% contra, voltou)",
  "Tempo (10 barras sem progredir)",
  "Momentum do setup",
  "Saída fora do plano",
];
export const RXR = ["Pagou só 1x1", "Pagaria 1,5x1", "Pagaria 2x1"];

export const CHECKLIST = [
  "Setup do plano",
  "Regras + 2 filtros",
  "Stop até 500",
  "R cheio",
  "Saída conforme as regras",
];

export function calcularChecklist(t, contas) {
  const s = SETUPS.find((x) => x.nome === t.setup);
  const tag = calcularTag(t.setup, t.regras, t.filtros);
  const stops = [Number(t.stopPts), ...(t.contas || []).map((c) => Number(c.stop))].filter((x) => x > 0);
  const cheio = t.onde === "REPLAY" || (t.contas || []).every((c) => {
    const cfg = contas.find((x) => x.conta === c.conta);
    return !cfg || Number(c.ctts) === cttsPadrao(cfg, c.stop || t.stopPts);
  });
  return [
    !!s,
    tag !== "FORA DO PLANO",
    stops.length > 0 && stops.every((x) => x <= STOP_MAX),
    cheio,
    t.saidaDetalhe !== "Saída fora do plano",
  ];
}

export const ERRO_TIPOS = ["Honesto", "Consciente"];
