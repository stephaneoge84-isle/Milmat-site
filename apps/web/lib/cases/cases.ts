/**
 * MILMAT OS — dossiers de démonstration
 *
 * Fonctions pures : création, brouillon de réponses, fin de qualification,
 * lecture et écriture au format texte. Aucun accès au navigateur ni au réseau.
 */
import type { NeedCategory, QualificationQuestion } from "../qualification/engine";

export type QualificationEntry = { question: string; answer: string; reason: string };

export type CaseItem = {
  id: number;
  title: string;
  detail: string;
  category: NeedCategory;
  status: string;
  date: string;
  /** Réponses en cours de saisie, par identifiant de question. */
  draftAnswers?: Record<string, string>;
  qualification?: QualificationEntry[];
};

export const NO_ANSWER = "Aucune réponse renseignée.";
export const NO_DETAIL = "Besoin à préciser lors du premier échange.";

export const initialCases: CaseItem[] = [
  { id: 1, title: "Organisation de la trésorerie", detail: "Faire le point sur les entrées et sorties de trésorerie.", category: "Trésorerie et gestion", status: "En cours", date: "Mis à jour récemment" },
  { id: 2, title: "Développement commercial", detail: "Structurer le suivi des devis et des relances clients.", category: "Développement commercial", status: "À préparer", date: "À planifier" },
];

const FORMAT_VERSION = 1;

export function addCase(
  cases: CaseItem[],
  input: { id: number; title: string; detail: string; category: NeedCategory; date: string },
): CaseItem[] {
  return [
    { ...input, title: input.title.trim(), detail: input.detail.trim() || NO_DETAIL, status: "À qualifier" },
    ...cases,
  ];
}

export function saveDraftAnswer(cases: CaseItem[], caseId: number, questionId: string, answer: string): CaseItem[] {
  return cases.map((item) =>
    item.id === caseId ? { ...item, draftAnswers: { ...item.draftAnswers, [questionId]: answer } } : item,
  );
}

export function completeQualification(cases: CaseItem[], caseId: number, questions: QualificationQuestion[]): CaseItem[] {
  return cases.map((item) => {
    if (item.id !== caseId) return item;
    const { draftAnswers = {}, ...rest } = item;
    return {
      ...rest,
      status: "Préqualifié",
      qualification: questions.map((q) => ({
        question: q.prompt,
        answer: draftAnswers[q.id]?.trim() || NO_ANSWER,
        reason: q.reason,
      })),
    };
  });
}

export function serializeCases(cases: CaseItem[]): string {
  return JSON.stringify({ version: FORMAT_VERSION, cases });
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function isCaseItem(value: unknown): value is CaseItem {
  if (!isRecord(value) || typeof value.id !== "number") return false;
  if (!["title", "detail", "category", "status", "date"].every((key) => typeof value[key] === "string")) return false;
  if (value.draftAnswers !== undefined) {
    if (!isRecord(value.draftAnswers) || !Object.values(value.draftAnswers).every((a) => typeof a === "string")) return false;
  }
  if (value.qualification !== undefined) {
    if (!Array.isArray(value.qualification)) return false;
    return value.qualification.every(
      (entry) => isRecord(entry) && ["question", "answer", "reason"].every((key) => typeof entry[key] === "string"),
    );
  }
  return true;
}

/** Renvoie null si le contenu est absent, abîmé ou d'un autre format. */
export function parseCases(raw: string | null): CaseItem[] | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || data.version !== FORMAT_VERSION || !Array.isArray(data.cases)) return null;
    return data.cases.every(isCaseItem) ? data.cases : null;
  } catch {
    return null;
  }
}
