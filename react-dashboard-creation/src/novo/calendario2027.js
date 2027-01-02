// Feriados nacionais e dias sem pregão na B3. Os móveis (Carnaval, Sexta-feira Santa, Corpus Christi) saem da Páscoa, então vale para qualquer ano.
import { somaDias } from "./dados2027";

const FIXOS = {
  "01-01": "Confraternização Universal", "04-21": "Tiradentes", "05-01": "Dia do Trabalho",
  "09-07": "Independência", "10-12": "Nossa Senhora Aparecida", "11-02": "Finados",
  "11-15": "Proclamação da República", "11-20": "Consciência Negra", "12-25": "Natal",
  "12-24": "Véspera de Natal", "12-31": "Véspera de Ano Novo", // não são feriado nacional, mas a B3 não abre
};

function pascoa(y) { // algoritmo de Meeus/Jones/Butcher
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

const cache = {};
function moveis(y) {
  if (!cache[y]) { const p = pascoa(y); cache[y] = { [somaDias(p, -48)]: "Carnaval", [somaDias(p, -47)]: "Carnaval", [somaDias(p, -2)]: "Sexta-feira Santa", [somaDias(p, 60)]: "Corpus Christi" }; }
  return cache[y];
}

// Nome do feriado ou null
export const feriadoDe = (iso) => FIXOS[iso.slice(5)] || moveis(Number(iso.slice(0, 4)))[iso] || null;
