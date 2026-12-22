import assert from "node:assert/strict";
import { test } from "node:test";
import { addCase, completeQualification, initialCases, NO_ANSWER, parseCases, saveDraftAnswer, serializeCases } from "../lib/cases/cases.ts";
import { needCategories, qualifyRequest } from "../lib/qualification/engine.ts";

test("chaque domaine propose trois questions distinctes", () => {
  const ids = new Set<string>();
  for (const category of needCategories) {
    const { questions } = qualifyRequest({ category, title: "Sujet" });
    assert.equal(questions.length, 3, category);
    questions.forEach((q) => ids.add(q.id));
  }
  assert.equal(ids.size, needCategories.length * 3);
});

test("un dossier et ses réponses survivent à l'enregistrement", () => {
  const { questions } = qualifyRequest({ category: "Achats et marge", title: "Marge" });
  let cases = addCase(initialCases, { id: 10, title: " Marge ", detail: "", category: "Achats et marge", date: "Créé" });
  cases = saveDraftAnswer(cases, 10, questions[0].id, "Trois fournisseurs");
  assert.deepEqual(parseCases(serializeCases(cases)), cases);

  const done = completeQualification(cases, 10, questions).find((c) => c.id === 10)!;
  assert.equal(done.title, "Marge");
  assert.equal(done.status, "Préqualifié");
  assert.equal(done.draftAnswers, undefined);
  assert.deepEqual(done.qualification!.map((q) => q.answer), ["Trois fournisseurs", NO_ANSWER, NO_ANSWER]);
});

test("un contenu absent ou abîmé est ignoré", () => {
  for (const raw of [null, "", "{", "[]", '{"version":2,"cases":[]}', '{"version":1,"cases":[{"id":"1"}]}']) {
    assert.equal(parseCases(raw), null);
  }
});
