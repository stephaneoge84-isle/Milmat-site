import "server-only";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireOrganizationPermission } from "@/lib/authorization";
import { withDatabaseContext } from "@/lib/db-context";
import { requireSession } from "@/lib/session";
import { qualifyRequest, type NeedCategory } from "@/lib/qualification/engine";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Contrôle la session, l'identité et la permission avant toute requête sur les dossiers. */
async function authorize(organizationId: string, permission: "case:read" | "case:write") {
  await requireSession();
  if (!UUID.test(organizationId)) notFound();
  const access = await requireOrganizationPermission(await headers(), organizationId, permission);
  if (access.ok) return access;
  notFound();
}

/** Sert à l'affichage ; chaque écriture refait son propre contrôle. */
async function canWrite(organizationId: string) {
  return (await requireOrganizationPermission(await headers(), organizationId, "case:write")).ok;
}

export async function listCases(organizationId: string) {
  const access = await authorize(organizationId, "case:read");
  const writable = await canWrite(organizationId);
  return withDatabaseContext({ authSubject: access.authUserId }, async (tx) => ({
    writable,
    organization: await tx.organization.findUniqueOrThrow({
      where: { id: organizationId },
      select: { name: true },
    }),
    cases: await tx.case.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  }));
}

export async function getCase(organizationId: string, caseId: string) {
  const access = await authorize(organizationId, "case:read");
  if (!UUID.test(caseId)) notFound();
  const found = await withDatabaseContext({ authSubject: access.authUserId }, (tx) =>
    tx.case.findFirst({
      where: { id: caseId, organizationId },
      include: { answers: { orderBy: { position: "asc" } } },
    }),
  );
  if (!found) notFound();
  return { ...found, writable: await canWrite(organizationId) };
}

export async function createCase(
  organizationId: string,
  input: { title: string; description: string; category: NeedCategory },
): Promise<string> {
  const access = await authorize(organizationId, "case:write");
  const { questions } = qualifyRequest(input);
  return withDatabaseContext({ authSubject: access.authUserId }, async (tx) => {
    const created = await tx.case.create({
      data: {
        organizationId,
        createdById: access.identityUserId,
        title: input.title,
        description: input.description || null,
        category: input.category,
      },
    });
    await tx.caseAnswer.createMany({
      data: questions.map((question, position) => ({
        caseId: created.id,
        questionId: question.id,
        position,
        question: question.prompt,
        reason: question.reason,
      })),
    });
    return created.id;
  });
}

/** Enregistre les réponses ; si `complete`, termine la qualification et fige les réponses. */
export async function saveAnswers(
  organizationId: string,
  caseId: string,
  answers: Map<string, string>,
  complete: boolean,
): Promise<boolean> {
  const access = await authorize(organizationId, "case:write");
  if (!UUID.test(caseId)) notFound();
  return withDatabaseContext({ authSubject: access.authUserId }, async (tx) => {
    // Cette mise à jour verrouille le dossier jusqu'à la fin de la transaction.
    const open = await tx.case.updateMany({
      where: { id: caseId, organizationId, qualifiedAt: null },
      data: { updatedAt: new Date() },
    });
    if (open.count !== 1) return false;
    for (const [questionId, answer] of answers) {
      await tx.caseAnswer.updateMany({ where: { caseId, questionId }, data: { answer } });
    }
    if (complete) {
      await tx.case.updateMany({ where: { id: caseId, organizationId }, data: { qualifiedAt: new Date() } });
    }
    return true;
  });
}

const statusLabels = {
  OPEN: "À qualifier",
  IN_PROGRESS: "En cours",
  WAITING: "En attente",
  CLOSED: "Terminé",
  ARCHIVED: "Archivé",
} as const;

export function caseStatusLabel(item: { status: keyof typeof statusLabels; qualifiedAt: Date | null }) {
  return item.status === "OPEN" && item.qualifiedAt ? "Préqualifié" : statusLabels[item.status];
}
