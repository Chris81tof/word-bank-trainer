// Synonyme: Reihenfolge vom förmlichsten Ausdruck bis zum Slang, Anzeige nur mit Eintrag.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { synList, SCALE } from "../js/core/syn.js";

const card = (reg, syn) => ({ term: "main", reg, syn });

test("Skala: förmlich, neutral, informell, umgangssprachlich, Slang", () => {
  assert.deepEqual(SCALE, ["f", "n", "i", "c", "s"]);
});

test("ohne Synonyme keine Liste (eine einzelne Wendung ist keine Abstufung)", () => {
  assert.deepEqual(synList({ term: "x", reg: "n" }), []);
  assert.deepEqual(synList({ term: "x", reg: "n", syn: [] }), []);
});

test("sortiert von formal bis Slang, die Wendung der Karte ist dabei und markiert", () => {
  const list = synList(card("i", [{ t: "a", reg: "s" }, { t: "b", reg: "f" }, { t: "c", reg: "c" }, { t: "d", reg: "n" }]));
  assert.deepEqual(list.map((x) => x.t), ["b", "d", "main", "c", "a"]);
  assert.deepEqual(list.filter((x) => x.main).map((x) => x.t), ["main"]);
});

test("gleiche Stufe behält die Reihenfolge der Datei; dated steht am Ende; fehlendes Register gilt als neutral", () => {
  const list = synList(card("n", [{ t: "old", reg: "d" }, { t: "x", reg: "n" }, { t: "y" }]));
  assert.deepEqual(list.map((x) => x.t), ["main", "x", "y", "old"]);
});

test("Hinweis zur Nuance bleibt erhalten", () => {
  const [x] = synList(card("n", [{ t: "a", reg: "f", note: "nur Regeln" }]));
  assert.equal(x.note, "nur Regeln");
});

test("Anzeige: Feld syn wird in Auflösung, Karteikarte, Passiv und Sammlung benutzt", () => {
  const src = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.match(src("../js/exercises/common.js"), /refHtml[\s\S]*synHtml\(c\)/);
  assert.ok(src("../js/exercises/cards.js").includes("synHtml(c)"));
  assert.ok(src("../js/views/passive.js").includes("synHtml(c)"));
  assert.ok(src("../js/views/library.js").includes("synDetail(c)"));
  for (const f of ["gap", "translate", "produce", "rewrite", "choice", "meaning", "error", "explain"]) {
    assert.ok(src(`../js/exercises/${f}.js`).match(/synHtml|refHtml/), `${f}: Auflösung ohne Synonyme`);
  }
  assert.ok(!/synHtml|synList/.test(src("../js/exercises/choice.js").replace(/refHtml/g, "")), "nie in der Aufgabenstellung selbst");
});

// --- eigene Karten, Formular, Einspielen
import { cleanSyn, synToText, parseSynText, importSyn } from "../js/core/syn.js";
import { normalize, createState, allCards } from "../js/core/state.js";
import { exportData, parseBackup } from "../js/core/backup.js";
import { formValues, saveEdit, checkEdit } from "../js/core/edit.js";

const base = JSON.parse(readFileSync(new URL("../data/cards.json", import.meta.url), "utf8"));
const levels = JSON.parse(readFileSync(new URL("../data/levels.json", import.meta.url), "utf8"));
const own = (extra = {}) => ({ id: "u37", cat: "Sonstiges", term: "seminal", de: "bahnbrechend", prompt: "", sentence: "", answer: "", ...extra });

test("cleanSyn: leere, doppelte und unbekannte Register werden bereinigt, höchstens fünf", () => {
  const list = cleanSyn([{ t: " a ", reg: "f" }, { t: "A", reg: "n" }, { t: "", reg: "n" }, { t: "b", reg: "xx", note: " n " }, 5, null,
    { t: "c" }, { t: "d" }, { t: "e" }, { t: "f" }]);
  assert.deepEqual(list.map((x) => x.t), ["a", "b", "c", "d", "e"]);
  assert.deepEqual(list[1], { t: "b", reg: "n", note: "n" });
  assert.deepEqual(cleanSyn("nope"), []);
});

test("Formularfeld: Text und Liste ergeben einander, auch mit englischem Register", () => {
  const list = [{ t: "ground-breaking", reg: "n", note: "betont das Neue" }, { t: "landmark", reg: "f" }];
  assert.equal(synToText(list), "ground-breaking | n | betont das Neue\nlandmark | f");
  assert.deepEqual(parseSynText(synToText(list)).list, list);
  assert.deepEqual(parseSynText("x | Slang | a | b").list, [{ t: "x", reg: "s", note: "a | b" }]);
  assert.deepEqual(parseSynText("x").list, [{ t: "x", reg: "n" }], "ohne Register gilt neutral");
  assert.match(parseSynText("x | quatsch").errors.join(" "), /Register/);
  assert.deepEqual(parseSynText("").list, []);
});

test("eigene Karte behält syn beim Laden, in der Sicherung und beim Import", () => {
  const s = normalize({ custom: [own({ syn: [{ t: "pioneering", reg: "n" }, { t: "", reg: "n" }] }), own({ id: "u38", term: "x", syn: [] })] });
  assert.deepEqual(s.custom[0].syn, [{ t: "pioneering", reg: "n" }]);
  assert.ok(!("syn" in s.custom[1]), "leere Liste: kein Feld");
  const back = parseBackup(JSON.stringify(exportData(s)), base);
  assert.deepEqual(back, s);
});

test("Einspielen: eigene Karte direkt, Startkarte als Korrektur, unbekannte Karten werden gemeldet", () => {
  const s = createState();
  s.custom.push(own());
  s.progress.u37 = { box: 3, due: 5, seen: 3, right: 3, wrong: 0, hinted: 0, first: 1, last: 2, ms: {} };
  const before = JSON.stringify(s.progress);
  const r = importSyn(s, base, JSON.stringify({
    u37: [{ t: "ground-breaking", reg: "n", note: "betont das Neue" }],
    s02: [{ t: "tally up", reg: "i" }], u99: [{ t: "x", reg: "n" }], s01: [], u37x: 1
  }));
  assert.deepEqual(r.applied, ["u37", "s02"]);
  assert.deepEqual(r.unknown, ["u99"]);
  assert.equal(r.errors.length, 2, "s01 und u37x: keine gültigen Synonyme");
  assert.equal(s.custom[0].syn[0].t, "ground-breaking");
  assert.deepEqual(s.fixes.s02.syn, [{ t: "tally up", reg: "i" }]);
  assert.equal(JSON.stringify(s.progress), before, "Lernstand unverändert");
  assert.equal(allCards(base, s).find((c) => c.id === "s02").syn[0].t, "tally up");
  assert.equal(allCards(base, s).find((c) => c.id === "s02").term, "chalk up", "andere Felder bleiben");
});

test("Einspielen: kaputte Eingabe und Synonym gleich Ausdruck", () => {
  const s = createState();
  s.custom.push(own());
  assert.match(importSyn(s, base, "kein json").errors[0], /JSON/);
  const r = importSyn(s, base, JSON.stringify({ u37: [{ t: "Seminal", reg: "f" }] }));
  assert.deepEqual(r.applied, []);
  assert.ok(!s.custom[0].syn);
});

test("Editor: Synonyme einer Startkarte ändern gibt eine Korrektur, Original wiederherstellen entfernt sie", () => {
  const s = createState();
  const card = base.find((c) => c.id === "s02");
  const save = (syn) => saveEdit(s, base, levels, allCards(base, s), card.id, { ...formValues(levels, s, card), syn });
  assert.ok(save(formValues(levels, s, card).syn).ok);
  assert.deepEqual(s.fixes, {}, "unverändert: keine Korrektur");
  assert.ok(save("notch up | n").ok);
  assert.deepEqual(s.fixes.s02, { syn: [{ t: "notch up", reg: "n" }] });
  assert.ok(save("").ok);
  assert.deepEqual(s.fixes.s02, { syn: [] }, "leer: Synonyme der Karte ausblenden");
  assert.ok(!("syn" in allCards(base, s).find((c) => c.id === "s02")));
});

test("Editor: eigene Karte speichert und löscht Synonyme; Fehler werden gemeldet", () => {
  const s = createState();
  s.custom.push(own());
  const card = s.custom[0];
  const form = (syn) => ({ ...formValues(levels, s, card), syn });
  assert.ok(saveEdit(s, base, levels, allCards(base, s), "u37", form("ground-breaking | n | betont das Neue")).ok);
  assert.equal(s.custom[0].syn[0].note, "betont das Neue");
  assert.ok(saveEdit(s, base, levels, allCards(base, s), "u37", form("")).ok);
  assert.ok(!("syn" in s.custom[0]));
  assert.match(checkEdit(card, form("x | quatsch"), []).errors.join(" "), /Register/);
  assert.match(checkEdit(card, form("seminal | f"), []).errors.join(" "), /nicht der Ausdruck selbst/);
});

test("Ansicht und Editor kennen das Einspielen und das Formularfeld", () => {
  const src = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.ok(src("../js/views/editor.js").includes('name="syn"'));
  assert.ok(src("../js/views/library.js").includes("importSyn(state, app.base, raw)"));
});

test("eigene-synonyme.json: gültiges Format, höchstens fünf Einträge, Register bekannt", () => {
  const data = JSON.parse(readFileSync(new URL("../eigene-synonyme.json", import.meta.url), "utf8"));
  for (const [id, list] of Object.entries(data)) {
    assert.match(id, /^u\d+$/);
    assert.deepEqual(cleanSyn(list), list, `${id}: wird beim Einspielen verändert`);
  }
});
