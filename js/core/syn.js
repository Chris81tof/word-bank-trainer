// Synonyme und Alternativen einer Karte (optionales Feld „syn“), nach Register geordnet.
// Skala vom förmlichsten Ausdruck bis zum Slang; „dated“ liegt außerhalb und steht am Ende.
export const SCALE = ["f", "n", "i", "c", "s"];

const rank = (reg) => {
  const i = SCALE.indexOf(reg);
  return i < 0 ? (reg === "d" ? SCALE.length : SCALE.indexOf("n")) : i;
};

// Liste für die Anzeige: die Wendung der Karte (main) und ihre Synonyme, nach Register sortiert.
// Ohne Synonyme bleibt die Liste leer, denn eine einzelne Wendung ist keine Abstufung.
export function synList(card) {
  const syn = Array.isArray(card.syn) ? card.syn : [];
  if (!syn.length) return [];
  const all = [{ t: card.term, reg: card.reg || "n", main: true }, ...syn.map((s) => ({ t: s.t, reg: s.reg || "n", note: s.note || "" }))];
  return all.map((x, i) => [x, i]).sort((a, b) => rank(a[0].reg) - rank(b[0].reg) || a[1] - b[1]).map((p) => p[0]);
}
