// Zurückblättern und Überspringen in einer Runde: nur ansehen, nie werten.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { remember, pastOf, openReview, stepReview, canSkip, skipCurrent, HISTORY_MAX } from "../js/core/session.js";

const all = () => true;
const sess = (queue, extra = {}) => ({ queue, result: null, flipped: false, ui: null, ...extra });

test("Verlauf: Antworten werden gemerkt, höchstens 30", () => {
  const s = sess(["a"]);
  for (let i = 0; i < HISTORY_MAX + 5; i++) remember(s, "c" + i, i % 2 === 0);
  assert.equal(s.history.length, HISTORY_MAX);
  assert.equal(s.history[0].id, "c5", "die ältesten fallen weg");
  assert.deepEqual(s.history.at(-1), { id: "c" + (HISTORY_MAX + 4), ok: (HISTORY_MAX + 4) % 2 === 0 });
});

test("Zurück ohne bisherige Karte tut nichts", () => {
  const s = sess(["a"]);
  assert.equal(openReview(s, all), false);
  assert.equal(s.review, undefined);
});

test("Zurückblättern: von der neuesten zur ältesten und wieder vor zur aktuellen Karte", () => {
  const s = sess(["d"]);
  ["a", "b", "c"].forEach((id) => remember(s, id, true));
  assert.ok(openReview(s, all));
  assert.equal(s.review, 2);
  stepReview(s, -1, all);
  assert.equal(s.review, 1);
  stepReview(s, -1, all); stepReview(s, -1, all); stepReview(s, -1, all);
  assert.equal(s.review, 0, "vor der ältesten ist Schluss");
  stepReview(s, 1, all); stepReview(s, 1, all);
  assert.equal(s.review, 2);
  stepReview(s, 1, all);
  assert.equal(s.review, null, "nach der neuesten geht es zurück zur aktuellen Karte");
  stepReview(s, -1, all);
  assert.equal(s.review, null, "ohne offene Ansicht passiert nichts");
});

test("entfernte Karten fallen aus dem Zurückblättern", () => {
  const s = sess(["x"]);
  ["a", "b", "c"].forEach((id) => remember(s, id, false));
  const has = (id) => id !== "b";
  assert.deepEqual(pastOf(s, has).map((h) => h.id), ["a", "c"]);
  openReview(s, has);
  assert.equal(s.review, 1);
  assert.equal(openReview(sess(["x"], { history: [{ id: "b", ok: true }] }), has), false);
});

test("Überspringen: nur bei der ungestellten Frage und mit mindestens zwei Karten in der Runde", () => {
  assert.equal(canSkip(sess(["a", "b"])), true);
  assert.equal(canSkip(sess(["a"])), false, "letzte Karte");
  assert.equal(canSkip(sess(["a", "b"], { result: { ok: true } })), false, "nach der Antwort");
  assert.equal(canSkip(sess(["a", "b"], { flipped: true })), false, "Karte umgedreht");
  assert.equal(canSkip(sess(["a", "b"], { ui: { stage: "judge" } })), false, "eigene Antwort wird bewertet");
  assert.equal(canSkip(sess(["a", "b"], { ui: { stage: "write" } })), true);
});

test("Überspringen: Karte kommt ans Ende, Rest bleibt in Reihenfolge, nichts wird gemerkt", () => {
  const s = sess(["a", "b", "c"]);
  assert.ok(skipCurrent(s));
  assert.deepEqual(s.queue, ["b", "c", "a"]);
  assert.equal(s.history, undefined, "kein Verlaufseintrag, keine Wertung");
  assert.equal(skipCurrent(sess(["a"])), false);
});

test("Ansicht: gewertet wird nur in s.answer, Zurück und Überspringen rufen record nie auf", () => {
  const src = readFileSync(new URL("../js/views/practice.js", import.meta.url), "utf8");
  assert.equal(src.match(/\brecord\(/g).length, 1, "genau eine Stelle, die wertet");
  assert.match(src, /remember\(s, id, ok\);\s*record\(/);
  const review = src.slice(src.indexOf("function renderReview"), src.indexOf("function renderSummary"));
  assert.ok(!/record\(|app\.save|progressOf/.test(review), "die Ansicht der früheren Karte speichert nichts");
  assert.ok(review.includes("refHtml(c)"), "mit Lösung, Notiz, Register und Synonymen");
  assert.ok(src.includes('id="navBack"') && src.includes('id="navSkip"'));
});

test("Stil: Tippflächen der Zeile sind mindestens --tap hoch", () => {
  const css = readFileSync(new URL("../css/components.css", import.meta.url), "utf8");
  assert.match(css, /\.navrow button \{[^}]*min-height: var\(--tap\)/);
});
