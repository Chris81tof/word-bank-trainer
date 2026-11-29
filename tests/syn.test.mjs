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
