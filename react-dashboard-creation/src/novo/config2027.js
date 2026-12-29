// Plano de Trade — 1º trimestre de 2027.
// Tudo que o app precisa saber do plano fica aqui: mudou o plano, muda só este arquivo.

// meta = lucro que a conta precisa acumular (R$); saldoInicial = o que já tinha antes de 2027
export const CONTAS_PADRAO = [
  { conta: "Real",     r: 100, soMesas: false, maxCtts: 2, maxTrades: 3 },
  { conta: "MIDE 4",   r: 300, soMesas: false, maxTrades: 3, meta: 3000, metaRotulo: "para receber" },
  { conta: "MIDE 5",   r: 750, soMesas: true,  maxTrades: 5, meta: 5000, metaRotulo: "para aprovar" },
  { conta: "Teste 2k", r: 300, soMesas: true,  maxTrades: 5, meta: 2000, metaRotulo: "para aprovar" },
];

// Conta de replay: separada das metas, mas com financeiro (R de R$300, como sempre nos replays)
export const REPLAY_CONTA = { conta: "Replay", r: 300, soMesas: true, replay: true };

// Onde o trade entrou
export const ONDE = [
  { id: "TODAS",  label: "Todas",     tag: "TODAS" },
  { id: "MESAS",  label: "Só mesas",  tag: "SÓ MESAS" },
  { id: "REPLAY", label: "Replay",    tag: "REPLAY" },
];

export const STOP_MAX = 500;

// Contratos para usar o R cheio: R ÷ (stop ÷ 5), arredondado pra baixo, mínimo 1.
// fator 0.5 = 2º trade do dia na real/MIDE 4 depois de gain no 1º (plano: "Limites do dia").
export function cttsPadrao(conta, stopPts, fator = 1) {
  const st = Number(stopPts) || 0;
  if (st <= 0) return 1;
  let c = Math.max(1, Math.floor((conta.r * fator * 5) / st));
  if (conta.maxCtts) c = Math.min(c, conta.maxCtts);
  return c;
}
export const riscoReais = (stopPts, ctts) => (Number(stopPts) * Number(ctts)) / 5;
export const resultadoReais = (pts, ctts) => (Number(pts) * Number(ctts)) / 5;

export const SETUPS = [
  {
    nome: "Abertura B1 M2",
    nota: "Stop atrás da b1, até 500. Sem espaço, não tem trade.",
    regras: [
      "Barra 1 do M2.",
      "Barra notoriamente GRANDE, que indique dominância de um dos lados.",
      "Engolfa muitas barras anteriores (20+) OU rompe região relevante partindo das médias OU SB excelente contra gap relevante.",
      "Espaço gráfico: o 1x1 da barra tem espaço até a próxima trava relevante.",
    ],
    filtros: ["Engolfando mais de 20 barras.", "Ativando setup do diário.", "A favor da tendência do M60.", "Alvo de alta probabilidade em aberto."],
    saida: "Momentum: sem continuidade, zera; barra de indefinição, zera na hora.",
  },
  {
    nome: "TRM",
    contextoRuim: ["Contra tendência de 20+ barras sem clímax claro.", "Tendência persistente.", "Canal estreito, ou canal amplo com pouco afastamento."],
    regras: ["Afastamento: 3 barras do M5 sem tocar a MME9 (gap ou clímax substitui).", "Região de trava: DB/DT, fibo, média de TF maior ou MM200 inclinada contra.", "Gatilho: inside, outside, martelo, shooting star ou 2BR. Doji nunca."],
    filtros: ["Clímax logo antes da barra de sinal.", "Alvo de fibo na região.", "Cluster ou confluência de travas.", "Esticado até da MME9 do M2."],
  },
  {
    nome: "PB MME9",
    nota: "Sem estrutura, um PB na 9 por baixo de um fundo rompido (ou por cima de um topo rompido) é TC de pós, não PB MME9.",
    contextoRuim: ["Correção muito vertical até a MME9: muita força contra sugere 2 pernas.", "Trapzone entre a 20 e a 200.", "Depois de 3 puxadas: evitar novos movimentos a favor até o TBTL."],
    regras: ["Estrutura de tendência: no mínimo 2 T/F direcionais.", "PB até a MME9, a favor da estrutura.", "Espaço até o T/F prévio, ou alvo de alta probabilidade em aberto.", "Gatilho favorável: IB, OB, rejeição ou 2BR."],
    filtros: ["Primeiro teste da 9 no dia.", "Médias alinhadas, abertas e direcionais.", "A favor de movimento prévio realmente forte.", "Alvo de alta probabilidade em aberto."],
  },
  {
    nome: "PB MME20",
    nota: "Tags no diário: 20+ barras do lado da 20? · H/L 1, 2 ou 3.",
    contextoRuim: ["Correção muito forte ou vertical até a MME20.", "Trapzone entre a 20 e a 200.", "Depois de 3 puxadas.", "H1/L1, de forma geral: sugere que a correção não foi tão comportada."],
    regras: ["Estrutura de tendência: no mínimo 2 T/F direcionais.", "PB até a MME20, a favor da estrutura.", "Espaço até o T/F prévio, ou alvo de alta probabilidade em aberto.", "Gatilho favorável: IB, OB, rejeição ou 2BR."],
    filtros: ["Ser H/L 2 ou 3.", "Médias alinhadas, abertas e direcionais.", "Tendência jovem, de até 30 barras.", "Confluência no PB: VWAP, fibo 50/61,8% ou T/F prévio."],
  },
  {
    nome: "Gap de média",
    nota: "Gap de média = uma barra inteira do outro lado da MM20, depois de mais de 20 barras acima ou abaixo dela.",
    contextoRuim: ["Correção em micro canal, ou em canal estreito muito vertical.", "Trapzone.", "Contra o contexto dos timeframes maiores."],
    regras: ["Tendência estabelecida: 20+ barras de um lado da MM20.", "Gap de média: barra inteira do outro lado da MM20, já fechada.", "Correção fora de micro canal, ou entrada H2/L2.", "Gatilho favorável na volta, a favor da tendência original."],
    filtros: ["Barra de sinal excelente.", "DB/DT com o T/F prévio.", "PB na MM50.", "A favor da tendência do M60."],
  },
  {
    nome: "TC de pós",
    contextoRuim: ["Contra a tendência do M60.", "Rompimento do S/R depois de uma tendência já prolongada.", "Trapzone.", "Pouco afastamento do ponto de rompimento, ou rompimento sem clareza."],
    regras: ["S/R horizontal rompido.", "Força mínima: barra fechando com folga além do nível, e outra além dela.", "Entrada por cima/baixo do ponto rompido, nunca dentro.", "Gatilho favorável: IB, OB, rejeição ou 2BR. Doji nunca."],
    filtros: ["Médias abertas, alinhadas e direcionais.", "T/F relevante.", "Correção comportada até o rompimento, tocando a MME9.", "Alvo de alta probabilidade em aberto."],
  },
  {
    nome: "DMF",
    nota: "Alvo: 1x1 do stop, projetando a barra de rompimento ou as 2 barras de rompimento. O teto é 100% do range. Stop dentro da regra geral (até 500).",
    contextoRuim: ["Muito distante das médias.", "Pouco espaço até a próxima região de S/R."],
    regras: ["Vem de um equilíbrio (TTR só com 10+ barras).", "Rompimento com separação de 20%+ do range.", "Gatilho: barra de continuidade, entrada até 2 barras depois. Doji nunca.", "Barra de sinal no máximo a 4ª consecutiva a favor."],
    filtros: ["Espaço livre até a projeção 1x1.", "Volume da barra de rompimento acima da média.", "Rompimento partindo da MME9 ou perto dela.", "A favor da tendência do M60."],
    saida: "Pá-pum: a barra de entrada tem que fechar de continuidade.",
  },
  {
    nome: "EQL na falha",
    contextoRuim: ["Momentum contra.", "Equilíbrio dentro do equilíbrio.", "Equilíbrio prolongado."],
    regras: ["Range formado: 2 topos e 2 fundos, ou volta em V/A.", "Preço numa extremidade, com a tentativa de rompimento falhando.", "Gatilho de falha: indefinição ou doji na extremidade.", "Stop 20%+ fora do range e 1x1 cabendo até os 50%."],
    filtros: ["Entrada a favor da direção do M60.", "Extremo com referência relevante.", "Mais de uma barra de indefinição na região.", "B1 do M5 ou do M15 foi doji."],
  },
  {
    nome: "Reversão s/ SB",
    nota: "Entrada: ordem limitada no teste do ponto.",
    contextoRuim: ["Movimento estruturado e em canal estreito até a região."],
    regras: ["Esticado: 3 barras do M5 sem tocar a MME9.", "DB/DT obrigatório.", "Projeção de fibo em confluência.", "A favor do M60.", "Primeiro teste da região."],
    filtros: ["Movimentação climática até o ponto.", "Confluência de travas.", "Premissa direcional ativa no M15 ou M60.", "Esticado até da MME9 do M2."],
  },
];

export const SAIDA_GERAL = "As três regras gerais.";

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

export function fatorR(conta, t, tradesDoDia = []) {
  if (conta.soMesas) return 1;
  const antes = tradesDoDia
    .filter((x) => x.id !== t.id && (x.contas || []).some((k) => k.conta === conta.conta) && (x.hora || "") < (t.hora || "99:99"))
    .sort((a, b) => ((a.hora || "") > (b.hora || "") ? 1 : -1));
  return antes.length === 1 && (antes[0].resultadoPts || 0) > 0 ? 0.5 : 1;
}

export function calcularChecklist(t, contas, tradesDoDia = []) {
  const s = SETUPS.find((x) => x.nome === t.setup);
  const tag = calcularTag(t.setup, t.regras, t.filtros);
  const stops = [Number(t.stopPts), ...(t.contas || []).map((c) => Number(c.stop))].filter((x) => x > 0);
  const cheio = (t.contas || []).every((c) => {
    const cfg = contas.find((x) => x.conta === c.conta);
    return !cfg || Number(c.ctts) === cttsPadrao(cfg, c.stop || t.stopPts, fatorR(cfg, t, tradesDoDia));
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

/* ───────── Rotina do dia (Hoje) ───────── */

export const ROTINA = [
  { id: "checkin", grupo: "Pré-mercado", label: "Check-in", nota: "automático", auto: true },
  { id: "ontem", grupo: "Pré-mercado", label: "Diário de ontem completo", nota: "automático", auto: true },
  { id: "marc", grupo: "Pré-mercado", label: "Marcações: S/R, T/F e alvos" },
  { id: "ctx", grupo: "Pré-mercado", label: "Melhores contextos do dia" },
  { id: "vix", grupo: "Pré-mercado", label: "VIX e notícias" },
  { id: "impl", grupo: "Pós-mercado", label: "Li a implementação da rotina de estudos", nota: "antes do almoço" },
  { id: "diario", grupo: "Pós-mercado", label: "Diário de trades", nota: "14h30" },
  { id: "video", grupo: "Pós-mercado", label: "Vídeo de fechamento", nota: "18h" },
  { id: "ppt", grupo: "Pós-mercado", label: "PPT do dia", nota: "18h · pelo link", auto: true },
  { id: "replay", grupo: "Estudos", label: "Replay" },
  { id: "leit", grupo: "Estudos", label: "Leitura ou vídeo, 1h" },
  { id: "swing", grupo: "Estudos", label: "Swing trade" },
  { id: "rev", grupo: "Semanal", label: "Revisão da semana", nota: "último dia útil", auto: true, soSexta: true },
];
export const ITENS_PRE = ["ontem", "marc", "ctx", "vix"];
export const ITENS_POS = ["impl", "diario", "video", "ppt"];

// Horários dos avisos (HH:MM)
export const AVISOS = { diario: "14:30", fechamento: "18:00", checklist: "18:30" };
export const PAUSA_STOP_MIN = 15;
export const CARTA_TRAVA_SEG = 60;
export const LEMBRETE_TRAVA_SEG = 20;

export const LEMBRETES = [
  ["Lembre-se: você é um FUNCIONÁRIO.", " Seu dever não é GANHAR, seu dever é SEGUIR AS REGRAS definidas pelo seu chefe, que já pensou em TUDO e fez isso em condições muito melhores às suas agora."],
  ["Mantenha a leitura sempre baseada em PA ABT", ", seguindo a lógica de tendência em todos os TFs. Não invente moda."],
  ["Busque se expor mais em dias onde os TFs conversam bem entre si", " e se proteger naqueles que sabe que são mais difíceis para você (canal estreito contra o M60, canais amplos CT, etc). Você não é obrigado a operar num dia que considere excessivamente difícil ou em que só veja trades de baixa probabilidade. 2R na semana em 2 trades é muito melhor que 2R em 8 trades."],
  ["Tenha paciência.", " Para entrar, para segurar o trade, para sair dentro das regras, para não chutar o balde. Paciência é a maior virtude do trader vencedor e você já é um."],
  ["Suporta o processo que você vai viver o sucesso.", ""],
];

export const CARTA_STOP = {
  abertura: "Tomou stop? Beleza. Faz parte. Agora, calma. Dê 15min para digerir isso.",
  paragrafos: [
    "Lembra de out/26: mesmo um mês horrível, levaria 5R; com erros emocionais, virou -10R. Sempre que a mentalidade saiu de \"execução 100%\" e passou pra \"tanto faz, é tudo ou nada\", o resultado foi \"nada\".",
    "Se bater o \"cansei de perder\", o dia acabou. Fecha a plataforma.",
    "Você sabe operar: 7–8R por mês nos replays e três meses positivos seguidos. O que sustenta isso é paciência, um trade de cada vez.",
    "Dia sem trade é resultado. Dia ruim com disciplina também é.",
    "Se voltar, só no trade que, se stopar, você nem liga.",
    "Levanta, faz o 3-2-6 e lê de novo.",
  ],
  assinatura: "— Você mesmo, num domingo de cabeça fria.",
  fecho: "Pare. Respire. Escolha.",
};

export const PARE_RESPIRE = "Pare. Respire. Escolha.";
export const PERGUNTA_DO_ZERO = "\"Se o dia estivesse no zero, eu faria essa operação, com essa mão e esse stop?\"";
// Lembrete fixo da aba Pregão
export const LEMBRETE_PREGAO = ["Funcionário:", " está no plano, com todas as regras e pelo menos 2 filtros? Tá difícil? É só ESPERAR! O trade BOM vai aparecer."];
export const STOPS_POR_CONTA = 2;

// Implementação da rotina de estudos (lida todo dia antes do almoço). Mesmo texto do plano.
export const IMPLEMENTACAO = {
  porque: "Eu saí de uma carreira em que eu sabia entregar, e escolhi o trading porque sei que meu propósito de vida é ter AUTONOMIA e LIBERDADE. Março de 2027 é quando eu defino se continuo dando uma chance para mim nesta atividade, e quero chegar lá sabendo que fiz tudo o que estava ao meu alcance, não com a dúvida de \"e se eu tivesse estudado de verdade?\". Minha leitura já é forte. O que separa o trader que eu sou do que eu quero ser é a execução consistente, e isso não vem de talento, vem de repetição deliberada todo dia. Estudar não é tarefa extra: é o trabalho. Um funcionário não escolhe ir trabalhar só nos dias bons.",
  obstaculos: ["Um dia ruim.", "Preguiça ou cansaço mental."],
  seAcontecer: "O mínimo: escolher 1 das atividades e começar. Me dar 10 minutos nela, mesmo que seja à força. Lembrar que todo trabalho tem partes negativas e que, no meu caso, EU defini essa rotina porque ela FAZ SENTIDO para eu VENCER nesta atividade.",
};

// Tags extras por setup, para medir depois (não mudam a classificação)
export const TAGS_SETUP = {
  "PB MME9": [{ id: "t20", label: "Tendência com 20+ barras?" }, { id: "m2", label: "Entrada pelo M2?" }],
  "PB MME20": [{ id: "t20", label: "Tendência com 20+ barras?" }],
};
