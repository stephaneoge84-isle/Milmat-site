"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createCase, saveAnswers } from "@/lib/cases/repository";
import { needCategories } from "@/lib/qualification/engine";

const MAX_TITLE = 200;
const MAX_TEXT = 5000;

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};

export async function createCaseAction(organizationId: string, data: FormData) {
  const title = text(data, "title");
  const description = text(data, "description");
  const category = needCategories.find((item) => item === data.get("category"));
  if (!title || title.length > MAX_TITLE || description.length > MAX_TEXT || !category) {
    redirect(`/espace/${encodeURIComponent(organizationId)}/dossiers?message=saisie`);
  }
  const caseId = await createCase(organizationId, { title, description, category });
  redirect(`/espace/${organizationId}/dossiers/${caseId}`);
}

export async function saveAnswersAction(organizationId: string, caseId: string, data: FormData) {
  const page = `/espace/${encodeURIComponent(organizationId)}/dossiers/${encodeURIComponent(caseId)}`;
  const answers = new Map<string, string>();
  for (const [name, value] of data) {
    if (name.startsWith("answer:") && typeof value === "string") answers.set(name.slice(7), value.trim());
  }
  if (answers.size > 20 || [...answers.values()].some((answer) => answer.length > MAX_TEXT)) {
    redirect(`${page}?message=saisie`);
  }
  const complete = data.get("intent") === "complete";
  const saved = await saveAnswers(organizationId, caseId, answers, complete);
  revalidatePath(page);
  redirect(`${page}?message=${!saved ? "fige" : complete ? "termine" : "enregistre"}`);
}
