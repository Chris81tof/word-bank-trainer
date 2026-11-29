// Synonyme und Alternativen einer Karte (optionales Feld „syn“), nach Register geordnet.
// Skala vom förmlichsten Ausdruck bis zum Slang; „dated“ liegt außerhalb und steht am Ende.
import { REG } from "./cards.js";

export const SCALE = ["f", "n", "i", "c", "s"];
export const MAX_SYN = 5;
const str = (v) => (typeof v === "string" ? v.trim() : "");
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// Bereinigt eine Liste von { t, reg, note }: leere und doppelte Einträge fallen weg, ein unbekanntes Register gilt als neutral.
export function cleanSyn(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const s of list) {
    const t = isObj(s) ? str(s.t) : "";
    if (!t || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    const e = { t, reg: s.reg in REG ? s.reg : "n" };
    if (str(s.note)) e.note = str(s.note);
    out.push(e);
  }
  return out.slice(0, MAX_SYN);
}

// Für das Formular: eine Zeile je Eintrag, „Ausdruck | Register | Hinweis“ (Hinweis nur, wenn vorhanden).
export const synToText = (list) => cleanSyn(list).map((s) => `${s.t} | ${s.reg}${s.note ? " | " + s.note : ""}`).join("\n");

// Liest das Formularfeld zurück: { list, errors }. Das Register darf als Kürzel (f, n, i, c, s, d) oder englisch (formal …) stehen.
export function parseSynText(text) {
  const errors = [];
  const rows = [];
  for (const line of String(text || "").split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [t, r = "n", ...rest] = line.split("|").map((x) => x.trim());
    const reg = r.toLowerCase();
    const code = reg in REG ? reg : Object.keys(REG).find((k) => REG[k] === reg);
    if (!t) errors.push(`Zeile „${line}“ hat keinen Ausdruck.`);
    else if (!code) errors.push(`„${t}“: Register „${r}“ gibt es nicht (f, n, i, c, s oder d).`);
    else rows.push({ t, reg: code, note: rest.join(" | ") });
  }
  const list = cleanSyn(rows);
  if (!errors.length && rows.length > MAX_SYN) errors.push(`Höchstens ${MAX_SYN} Synonyme, nur echte.`);
  return { list, errors };
}

// Spielt Synonyme aus { "kartenId": [{ t, reg, note }] } ein: bei eigenen Karten direkt, bei Startkarten als Korrektur.
// Gibt { applied, unknown, errors } zurück. Lernstand und alle anderen Felder bleiben unberührt.
export function importSyn(state, base, raw) {
  let data;
  try {
    const s = String(raw);
    data = JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1));
  } catch {
    return { applied: [], unknown: [], errors: ["Die Eingabe ist kein gültiges JSON. Kopiere die ganze Datei."] };
  }
  if (!isObj(data)) return { applied: [], unknown: [], errors: ["Erwartet wird ein Objekt { \"u37\": [ … ] }."] };
  const applied = [];
  const unknown = [];
  const errors = [];
  for (const [id, v] of Object.entries(data)) {
    const list = cleanSyn(v);
    if (!list.length) { errors.push(`${id}: keine gültigen Synonyme.`); continue; }
    const own = /^u\d+$/.test(id) ? state.custom.find((c) => c.id === id) : null;
    if (own) {
      if (list.some((x) => x.t.toLowerCase() === own.term.toLowerCase())) { errors.push(`${id}: Synonym gleicht dem Ausdruck.`); continue; }
      own.syn = list;
      applied.push(id);
    } else if (base.some((c) => c.id === id) && !state.deleted.includes(id)) {
      state.fixes[id] = { ...(state.fixes[id] || {}), syn: list };
      applied.push(id);
    } else unknown.push(id);
  }
  return { applied, unknown, errors };
}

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
