// Aba Plano: leitura do Plano de Trade do 1º trimestre de 2027.
// Os setups (regras, filtros, contexto ruim) vêm do config2027 — o mesmo que o registro de trade usa.
import { useState } from "react";
import { SETUPS, SAIDA_GERAL, CONTAS_PADRAO, CHECKLIST, LEMBRETES } from "./config2027";
import { cores, Card, Rotulo, Pilula } from "./ui2027";

const DOC_URL = "https://claude.ai/artifact/VhgxrNLpeA7gb753mFPo74";

// texto com **negrito**
function T({ children }) {
  const partes = String(children).split(/\*\*(.+?)\*\*/g);
  return partes.map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p));
}

function Lista({ th, itens, numerada = true }) {
  const Tag = numerada ? "ol" : "ul";
  return (
    <Tag style={{ margin: 0, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 8, fontSize: 15, lineHeight: 1.55, color: th.textSub }}>
      {itens.map((x, i) => <li key={i}><T>{x}</T></li>)}
    </Tag>
  );
}

function Tabela({ th, cab, linhas }) {
  return (
    <div style={{ overflowX: "auto", border: `1px solid ${th.border}`, borderRadius: 12 }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
        <thead><tr>{cab.map((h) => <th key={h} style={{ textAlign: "left", padding: "10px 14px", fontSize: 11, letterSpacing: "0.08em", color: th.textMuted, fontWeight: 800, background: th.resumeBg }}>{h.toUpperCase()}</th>)}</tr></thead>
        <tbody>{linhas.map((l, i) => <tr key={i} style={{ borderTop: `1px solid ${th.border}` }}>{l.map((c, j) => <td key={j} style={{ padding: "10px 14px", color: j ? th.textSub : th.text, fontWeight: j ? 400 : 700 }}><T>{c}</T></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const Bloco = ({ th, titulo, children }) => (
  <Card th={th} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    {titulo && <Rotulo th={th} style={{ color: th.accent }}>{titulo}</Rotulo>}
    {children}
  </Card>
);
const P = ({ th, children }) => <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: th.textSub }}><T>{children}</T></p>;

const ABAS = ["Objetivos", "Contas e risco", "Rotina", "Entrada e saída", "Setups", "Estudos", "Comportamentos"];

export default function Plano2027({ th }) {
  const c = cores(th);
  const [aba, setAba] = useState("Objetivos");
  const [setup, setSetup] = useState(null);
  const grade = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))", gap: 16 };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, color: th.text }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
        <div>
          <Rotulo th={th} style={{ color: th.accent }}>Plano de trade · 1º trimestre de 2027</Rotulo>
          <h1 style={{ margin: "6px 0 0", fontSize: 32, fontWeight: 800 }}>Eu executo. O plano decide.</h1>
        </div>
        <a href={DOC_URL} target="_blank" rel="noreferrer" style={{ fontSize: 14, fontWeight: 700, color: th.accent }}>abrir o documento do plano</a>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {ABAS.map((a) => <Pilula key={a} th={th} ativo={aba === a} onClick={() => setAba(a)}>{a}</Pilula>)}
      </div>

      {aba === "Objetivos" && (
        <div style={grade}>
          <Bloco th={th} titulo="Avaliação em 31/03/2027">
            <P th={th}>O trimestre é julgado pela qualidade da execução, como um funcionário: o plano dá as regras, eu executo.</P>
            <Rotulo th={th}>Para abrir mais um trimestre</Rotulo>
            <Lista th={th} itens={["Média entre **3 e 6R por mês**.", "Receber pagamento de pelo menos **2 contas**.", "**ROI das mesas** acompanhado a partir da 1ª aprovação: investido em testes vs. recebido."]} />
          </Bloco>
          <Bloco th={th} titulo="Todo mês">
            <Lista th={th} itens={["**Zero** dia de fúria.", "Precisão geral **≥ 90%**.", "Rotina completa em **≥ 90%** dos dias."]} />
            <P th={th}>**Dia de fúria** = fazer mais trades que o máximo permitido, ou perder além dos 2R previstos em qualquer conta, em qualquer dia.</P>
          </Bloco>
          <Bloco th={th} titulo="Como se mede">
            <P th={th}>**R do trade** = resultado em pontos ÷ stop em pontos. Cada trade conta uma vez, mesmo replicado em várias contas. Se a saída foi diferente entre contas, vale a da conta mais alta na ordem: real, MIDE 4, MIDE 5, teste 2k.</P>
            <P th={th}>**Checklist de precisão** (automático no diário):</P>
            <Lista th={th} itens={CHECKLIST} />
            <P th={th}>**Precisão geral** = itens cumpridos ÷ (5 × trades). Trade limpo = 5/5.</P>
          </Bloco>
          <Bloco th={th} titulo="Indicadores">
            <Tabela th={th} cab={["Indicador", "Mensal"]} linhas={[
              ["Rotina completa", "% dos dias (meta ≥ 90%)"], ["Dia de fúria", "contagem (meta 0)"], ["Trades limpos", "%"],
              ["Precisão geral", "média (meta ≥ 90%)"], ["Erro honesto / consciente", "contagem"], ["R do mês", "meta 3 a 6R"],
              ["Resultado por conta", "R$"], ["Contas aprovadas / reprovadas", "situação"], ["ROI das mesas", "acumulado"],
            ]} />
            <P th={th}>A conta de replay tem os próprios indicadores, sem entrar nas metas.</P>
          </Bloco>
        </div>
      )}

      {aba === "Contas e risco" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Bloco th={th} titulo="Contas">
            <P th={th}>Uma leitura e um arsenal só, iguais em todas as contas. O que muda entre elas é o risco e quais notas entram.</P>
            <Tabela th={th} cab={["Conta", "Fase", "R", "Risco diário", "Trades no dia", "Meta", "Notas"]} linhas={[
              ["Real", "dinheiro real", "R$100 (1 ctt; stop de 250 pode 2)", "2 stops (R$200)", `até ${CONTAS_PADRAO[0].maxTrades}`, "—", "9–10 · TODAS"],
              ["MIDE 4", "simulador remunerado", "R$300", "R$600", `até ${CONTAS_PADRAO[1].maxTrades}`, "R$3.000 para receber", "9–10 · TODAS"],
              ["MIDE 5 (5k)", "teste, fase 1", "15% (R$750 no início)", "R$1.500", `até ${CONTAS_PADRAO[2].maxTrades}`, "R$5.000 para aprovar", "7–10 · SÓ MESAS"],
              ["Teste MIDE 2k", "teste, fase 1", "15% (R$300)", "R$600", `até ${CONTAS_PADRAO[3].maxTrades}`, "R$2.000 para aprovar", "7–10 · SÓ MESAS"],
            ]} />
          </Bloco>
          <div style={grade}>
            <Bloco th={th} titulo="Tamanho e alvo">
              <Lista th={th} itens={["O R é o mais importante, sempre. **Contratos = R ÷ (stop ÷ 5).**", "Stop máximo de **500 pontos** em todas as contas, sem exceção. Se a estrutura pede mais, pendura a ordem num ponto em que o stop estrutural fique em até 500.", "Alvo **1x1** do stop em todas as contas.", "O 1x1 é revisado no **fim do trimestre**, com o campo RxR do diário."]} />
            </Bloco>
            <Bloco th={th} titulo="Limites do dia">
              <Lista th={th} itens={["Máximo de trades por dia: **3** na real e na MIDE 4; **5** nas contas de teste.", "Máximo de **2 losses (−2R)** por conta.", "Gain no 1º trade: o 2º trade na real e na MIDE 4 é com **0,5R**. Nas contas de teste, R cheio.", "Meta do dia: **1,5R** na real e **2R** nas mesas. Bateu, para o dia naquela conta.", "Abertura de posições até **12h45**. Tudo zerado às **14h**.", "Depois de um stop, pausa de **15 minutos**.", "Dólar proibido em qualquer conta."]} />
            </Bloco>
            <Bloco th={th} titulo="R adaptativo · recalculado toda semana">
              <Lista th={th} numerada={false} itens={["Fase de teste: **15%** de (perda máxima + lucro acumulado).", "Simulador remunerado: começa em **10%** da mesma base."]} />
            </Bloco>
            <Bloco th={th} titulo="Sequência das contas de teste">
              <Lista th={th} itens={["Ativas agora: teste 2k e MIDE 5.", "Plano de 5k aprovado na fase 1: vai para o simulador remunerado, opera como a real e a MIDE 4 (só nota 9–10), e abre mais um plano de 5k.", "O de 18k só abre quando todos os de 5k tiverem quebrado, ou um deles for aprovado no simulador remunerado."]} />
            </Bloco>
          </div>
        </div>
      )}

      {aba === "Rotina" && (
        <div style={grade}>
          <Bloco th={th} titulo="Fase 1 · Pré-mercado">
            <Lista th={th} itens={["Lembrete do dia no app, com OK travado por 20 segundos. Vem antes de tudo.", "Check-in: disposição, sono e emocional.", "Diário de ontem completo.", "Marcações: S/R, T/F e alvos.", "Melhores contextos do dia.", "VIX e notícias."]} />
          </Bloco>
          <Bloco th={th} titulo="Fase 2 · Pregão">
            <Lista th={th} itens={["Antes de cada clique: **\"Funcionário: está no plano, com todas as regras e pelo menos 2 filtros? Se stopar aqui, eu nem ligo?\"**", "Depois de um stop, o app dispara a pausa de 15 minutos.", "Abertura de posições até 12h45; tudo zerado às 14h."]} />
          </Bloco>
          <Bloco th={th} titulo="Fase 3 · Pós-mercado">
            <Lista th={th} itens={["Ao encerrar o pregão, antes do almoço: ler a implementação da rotina de estudos.", "**14h30:** diário de trades preenchido, com as contas em que cada trade entrou.", "Tarde: rotina de estudos.", "**18h:** vídeo de fechamento e PPT do dia (entradas feitas, não feitas, melhorias para amanhã), teto de 20 minutos. O link do PPT vai no app."]} />
          </Bloco>
          <Bloco th={th} titulo="Lembrete do dia">
            <Lista th={th} itens={LEMBRETES.map(([b, r]) => `**${b}**${r}`)} />
          </Bloco>
        </div>
      )}

      {aba === "Entrada e saída" && (
        <div style={grade}>
          <Bloco th={th} titulo="Crivo · 2 de 4 filtros">
            <P th={th}>Um trade é válido quando cumpre **todas as regras** do setup e tem **pelo menos 2 dos 4 filtros**.</P>
            <Tabela th={th} cab={["Filtros", "Classificação"]} linhas={[["4 de 4", "IMPECÁVEL (10/10, raro)"], ["3 de 4", "MUITO BOM"], ["2 de 4", "BOM"], ["Menos de 2", "Não entra"]]} />
          </Bloco>
          <Bloco th={th} titulo="Entrada">
            <Lista th={th} itens={["**Contexto ruim é peso contra, não veto.** Fica no plano; no diário entram só regras e filtros. Pode não quer dizer que vou.", "**Virada de outside** (só no PB nas médias e na B1 do M2): só com as médias alinhadas e a favor da MM20 do M60. Se a outside fechar doji, aborta na hora.", "**Entrada simultânea no M2 e no M5:** qualquer um dos dois que não feche a favor é saída.", "**Canal estreito no M5** define o lado do dia. Não se opera contra canal estreito, nem a favor do macro."]} />
          </Bloco>
          <Bloco th={th} titulo="Saída antecipada · sempre no 0x0">
            <Lista th={th} itens={["**Proteção:** andou 80% do alvo a favor, stop no 0x0.", "**MEN:** foi 70% do stop contra e voltou à entrada: sair no 0x0 é **opcional, mas recomendável**. Antes de 70% contra, não mexe. Só 1 em 10 trades que passam de 70% contra vira gain.", "**Tempo:** 10 barras do M5 sem progredir (nem 70% do stop contra, nem metade do alvo a favor), sai no 0x0. Nunca uma pequena perda."]} />
          </Bloco>
          <Bloco th={th} titulo="Saída de momentum">
            <P th={th}>Na abertura B1 do M2 e no DMF, a barra de entrada tem que fechar de continuidade. Barra de indefinição ou doji, sai na hora.</P>
          </Bloco>
        </div>
      )}

      {aba === "Setups" && (
        <>
          <P th={th}>Todo setup segue o mesmo formato: regras (obrigatórias), contexto ruim (peso contra), saída antecipada e 4 filtros, com crivo de 2 de 4. Clique num setup para abrir.</P>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(240px, 100%), 1fr))", gap: 12 }}>
            {SETUPS.map((s, i) => (
              <button key={s.nome} onClick={() => setSetup(s)} style={{ textAlign: "left", padding: 18, borderRadius: 14, border: `1px solid ${th.border}`, background: th.cardBg || th.surface, color: th.text, cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: th.accent }}>{String(i + 1).padStart(2, "0")}</span>
                <span style={{ fontSize: 17, fontWeight: 800 }}>{s.nome}</span>
                <span style={{ fontSize: 13, color: th.textMuted }}>{s.regras.length} regras · {s.filtros.length} filtros</span>
              </button>
            ))}
          </div>
        </>
      )}

      {aba === "Estudos" && (
        <div style={grade}>
          <Bloco th={th} titulo="Rotina de estudos 2027 · depois do almoço">
            <Lista th={th} itens={["**Swing trade em simulador, 1h:** avaliação e posicionamento. Janeiro inteiro no simulador; em fevereiro, conforme o resultado, posições mínimas e escalando.", "**1 replay deliberado:** de um dia com review do Luciano, que serve de gabarito. Vira o PPT do replay. Toda semana o PPT vai para o Claude. Os replays entram no diário como conta separada.", "**Leitura ou vídeo sobre trade, 1h:** playlist e livros já comprados."]} />
          </Bloco>
          <Bloco th={th} titulo="Implementação · ler todo dia antes do almoço">
            <Rotulo th={th}>1. Por que eu quero fazer isso</Rotulo>
            <P th={th}>Eu saí de uma carreira em que eu sabia entregar, e escolhi o trading porque sei que meu propósito de vida é ter AUTONOMIA e LIBERDADE. Março de 2027 é quando eu defino se continuo dando uma chance para mim nesta atividade, e quero chegar lá sabendo que fiz tudo o que estava ao meu alcance, não com a dúvida de "e se eu tivesse estudado de verdade?". Minha leitura já é forte. O que separa o trader que eu sou do que eu quero ser é a execução consistente, e isso não vem de talento, vem de repetição deliberada todo dia. Estudar não é tarefa extra: é o trabalho. Um funcionário não escolhe ir trabalhar só nos dias bons.</P>
            <Rotulo th={th}>2. O obstáculo mais provável</Rotulo>
            <Lista th={th} itens={["Um dia ruim.", "Preguiça ou cansaço mental."]} />
            <Rotulo th={th}>3. Se acontecer, vou fazer</Rotulo>
            <P th={th}>O mínimo: escolher 1 das atividades e começar. Me dar 10 minutos nela, mesmo que seja à força. Lembrar que todo trabalho tem partes negativas e que, no meu caso, EU defini essa rotina porque ela FAZ SENTIDO para eu VENCER nesta atividade.</P>
          </Bloco>
        </div>
      )}

      {aba === "Comportamentos" && (
        <div style={grade}>
          <Bloco th={th} titulo="Conceitos">
            <P th={th}>Conhecimento sozinho não grava caminho. O que grava caminho no cérebro é a experiência repetida: pavimentar, associar, consolidar.</P>
            <Lista th={th} numerada={false} itens={["**Condicionamento fantasma:** uma associação que dispara uma resposta automática, como o incômodo ao ver o trade indo contra. A emoção vem antes do raciocínio.", "**Reforço oculto negativo:** quando eu elimino o desconforto fazendo o que não devo, reforço que o errado é bom, e o automático fica mais forte.", "**Estímulo vs. resposta:** observar os dois até entender a irracionalidade do comportamento automático."]} />
          </Bloco>
          <Bloco th={th} titulo="Método">
            <Lista th={th} itens={["**Diagnóstico:** o que acontece antes do comportamento. Horário, ambiente, estado emocional: quais antecedentes disparam o automático.", "**Reprogramação por associação:** invocar de propósito o gatilho já identificado e colocar o comportamento desejado no lugar do automático.", "**Consolidação:** repetir o comportamento desejado no gatilho real até ele virar o automático. O replay pavimenta, mas só consolida ao vivo. Cada ocorrência vai para o diário em uma linha (gatilho → o que eu fiz → o que aconteceu depois) e é revisada no fim do mês."]} />
          </Bloco>
          <Bloco th={th} titulo="Exemplo · hesitar na saída antecipada">
            <Lista th={th} itens={["**Diagnóstico:** aparece quando o trade volta contra logo depois da entrada, com esperança de que retome.", "**Associação:** no replay, provocar essa situação de propósito e executar a saída na hora.", "**Consolidação:** ao vivo, registrar cada saída antecipada (na hora ou com hesitação) e revisar no fim do mês."]} />
          </Bloco>
          <Bloco th={th} titulo="Regra de mudança do plano">
            <P th={th}>Mudanças neste plano serão realizadas apenas no final do TRIMESTRE. Ajustes podem ser realizados ao final de cada MÊS caso as circunstâncias EXIJAM (ex.: conta quebrou ou aprovou, mercado mudou muito de tamanho o mês todo etc., situações bem CLARAS).</P>
          </Bloco>
        </div>
      )}

      {setup && (
        <div role="dialog" aria-modal="true" aria-label={setup.nome} onClick={() => setSetup(null)}
          style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.62)", display: "flex", justifyContent: "center", alignItems: "flex-start", overflowY: "auto", padding: "40px 16px" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 820, padding: 26, boxSizing: "border-box", borderRadius: 20, background: th.surface, border: `1px solid ${th.border2 || th.border}`, display: "flex", flexDirection: "column", gap: 16, color: th.text }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>{setup.nome}</h2>
              <button onClick={() => setSetup(null)} aria-label="Fechar" style={{ width: 40, height: 40, borderRadius: 10, border: `1px solid ${th.border}`, background: th.resumeBg, color: th.textSub, fontSize: 20, cursor: "pointer" }}>×</button>
            </div>
            {setup.nota && <P th={th}>{setup.nota}</P>}
            <div style={grade}>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}><Rotulo th={th} style={{ color: c.pos }}>Regras · obrigatórias</Rotulo><Lista th={th} itens={setup.regras} /></div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}><Rotulo th={th} style={{ color: c.azul }}>Filtros · mínimo 2 de 4</Rotulo><Lista th={th} itens={setup.filtros} /></div>
              {setup.contextoRuim?.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 10 }}><Rotulo th={th} style={{ color: c.amb }}>Contexto ruim · peso contra</Rotulo><Lista th={th} itens={setup.contextoRuim} /></div>}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}><Rotulo th={th} style={{ color: c.neg }}>Saída antecipada</Rotulo><P th={th}>{setup.saida || SAIDA_GERAL}</P></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
