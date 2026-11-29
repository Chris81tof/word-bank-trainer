// Rundenverlauf: Zurückblättern (nur ansehen) und Überspringen.
// Beides verändert nie den Lernstand: gewertet wird nur in s.answer (practice.js).
export const HISTORY_MAX = 30;

// Merkt sich eine verbuchte Antwort für das Zurückblättern.
export function remember(s, id, ok) {
  if (!s.history) s.history = [];
  s.history.push({ id, ok });
  if (s.history.length > HISTORY_MAX) s.history.shift();
}

// Bisherige Karten dieser Runde, älteste zuerst; entfernte Karten fallen weg (has: gibt es die Karte noch?).
export const pastOf = (s, has) => (s.history || []).filter((h) => has(h.id));

// Öffnet die Ansicht auf der zuletzt beantworteten Karte. false, wenn es noch keine gibt.
export function openReview(s, has) {
  const n = pastOf(s, has).length;
  if (!n) return false;
  s.review = n - 1;
  return true;
}

// dir −1: eine Karte weiter zurück, +1: eine vor. Nach der neuesten geht es zurück zur aktuellen Karte (s.review = null).
export function stepReview(s, dir, has) {
  if (s.review == null) return;
  const i = s.review + dir;
  if (i < 0) return;
  s.review = i >= pastOf(s, has).length ? null : i;
}

// Überspringen gibt es nur bei der ungestellten Frage: nicht nach der Antwort, nicht beim umgedrehten oder zu bewertenden Eintrag.
export const canSkip = (s) => s.queue.length > 1 && !s.result && !s.flipped && !(s.ui && s.ui.stage === "judge");

// Die aktuelle Karte kommt ans Ende der Runde und wird dort noch gefragt.
export function skipCurrent(s) {
  if (!canSkip(s)) return false;
  s.queue.push(s.queue.shift());
  return true;
}
