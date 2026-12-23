/** Séparation des clients, vérifiée dans PostgreSQL avec le compte de l'application. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

if (new URL(process.env.DATABASE_URL).pathname !== "/milmat_os_essai") throw new Error("Base d'essai uniquement.");
const prisma = new PrismaClient({ log: [] });
const ROLLBACK = new Error("rollback");

const as = (subject, operation, isAdmin = false) =>
  prisma.$transaction(async (tx) => {
    if (subject) await tx.$queryRaw`SELECT set_config('app.auth_subject', ${subject}, true), set_config('app.is_admin', ${String(isAdmin)}, true)`;
    return operation(tx);
  });
/** Exécute puis annule : la base d'essai ressort inchangée. */
const dryRun = async (subject, operation, isAdmin = false) => {
  await as(subject, async (tx) => { await operation(tx); throw ROLLBACK; }, isAdmin).catch((error) => { if (error !== ROLLBACK) throw error; });
};
const me = (subject) =>
  as(subject, async (tx) => {
    const user = await tx.identityUser.findFirstOrThrow({ include: { memberships: true } });
    return { subject, userId: user.id, organizationId: user.memberships[0].organizationId };
  });
const newCase = (owner, organizationId = owner.organizationId) => ({
  id: randomUUID(), organizationId, createdById: owner.userId, title: "Test isolation", category: "Autre",
});
const answer = (caseId) => ({ caseId, questionId: "q", position: 0, question: "Q", reason: "R" });

let a, b;
before(async () => { a = await me("essai-a"); b = await me("essai-b"); });
after(() => prisma.$disconnect());

test("le compte de l'application ne peut pas contourner les règles", async () => {
  const [role] = await prisma.$queryRaw`SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`;
  assert.deepEqual(role, { rolsuper: false, rolbypassrls: false });
});

test("sans identité, aucun dossier n'est lisible", async () => {
  assert.equal(await prisma.case.count(), 0);
  assert.equal(await prisma.caseAnswer.count(), 0);
});

test("un client lit et modifie ses dossiers, jamais ceux d'un autre", async () => {
  const mine = newCase(a);
  await dryRun(a.subject, async (tx) => {
    await tx.case.create({ data: mine });
    await tx.caseAnswer.create({ data: answer(mine.id) });
    assert.equal((await tx.caseAnswer.updateMany({ where: { caseId: mine.id }, data: { answer: "A" } })).count, 1);

    await tx.$queryRaw`SELECT set_config('app.auth_subject', ${b.subject}, true)`;
    assert.equal(await tx.case.count({ where: { id: mine.id } }), 0);
    assert.equal(await tx.caseAnswer.count({ where: { caseId: mine.id } }), 0);
    assert.equal((await tx.case.updateMany({ where: { id: mine.id }, data: { title: "B" } })).count, 0);
    assert.equal((await tx.caseAnswer.updateMany({ where: { caseId: mine.id }, data: { answer: "B" } })).count, 0);
  });
});

test("un client ne crée rien chez un autre, ni au nom d'un autre", async () => {
  await assert.rejects(as(a.subject, (tx) => tx.case.create({ data: newCase(a, b.organizationId) })), /row-level security/);
  await assert.rejects(as(a.subject, (tx) => tx.case.create({ data: { ...newCase(a), createdById: b.userId } })), /row-level security/);
});

test("un dossier ne change pas d'organisation et ne se supprime pas", async () => {
  await assert.rejects(as(a.subject, async (tx) => {
    const mine = await tx.case.create({ data: newCase(a) });
    await tx.case.update({ where: { id: mine.id }, data: { organizationId: b.organizationId } });
  }), /permission denied/);
  await assert.rejects(as(a.subject, (tx) => tx.case.deleteMany()), /permission denied/);
});

test("les réponses sont figées après la qualification", async () => {
  const mine = newCase(a);
  await dryRun(a.subject, async (tx) => {
    await tx.case.create({ data: mine });
    await tx.caseAnswer.create({ data: answer(mine.id) });
    await tx.case.update({ where: { id: mine.id }, data: { qualifiedAt: new Date() } });
    assert.equal((await tx.caseAnswer.updateMany({ where: { caseId: mine.id }, data: { answer: "tard" } })).count, 0);
  });
});

test("l'identité ne reste pas sur la connexion après la transaction", async () => {
  await as(a.subject, (tx) => tx.case.count());
  for (let i = 0; i < 20; i++) {
    const [row] = await prisma.$queryRaw`SELECT coalesce(current_setting('app.auth_subject', true), '') AS subject`;
    assert.equal(row.subject, "");
  }
});

test("un client ne peut ni créer une entreprise, ni s'attribuer un accès, ni lire le journal", async () => {
  await assert.rejects(as(a.subject, (tx) => tx.organization.create({ data: { name: "X", organizationType: "business" } })), /row-level security/);
  await assert.rejects(as(a.subject, (tx) => tx.membership.create({ data: { userId: a.userId, organizationId: b.organizationId } })), /row-level security/);
  await dryRun(a.subject, async (tx) => {
    assert.equal((await tx.membership.updateMany({ data: { status: "active" } })).count, 0);
    assert.equal((await tx.membershipRoleAssignment.deleteMany()).count, 0);
    assert.equal(await tx.auditEvent.count(), 0);
  });
});

test("un administrateur gère les accès sans voir les dossiers", async () => {
  await dryRun(a.subject, async (tx) => {
    await tx.case.create({ data: newCase(a) });
    await tx.$queryRaw`SELECT set_config('app.auth_subject', 'essai-admin', true), set_config('app.is_admin', 'true', true)`;
    assert.ok((await tx.organization.count()) >= 2);
    assert.equal(await tx.case.count(), 0);
  });
});

test("le journal ne peut être ni signé pour un autre, ni modifié, ni effacé", async () => {
  const event = { action: "test", resourceType: "test" };
  await assert.rejects(as("essai-admin", (tx) => tx.auditEvent.create({ data: { ...event, actorId: a.userId } }), true), /row-level security/);
  await assert.rejects(as("essai-admin", (tx) => tx.auditEvent.updateMany({ data: event }), true), /permission denied/);
  await assert.rejects(as("essai-admin", (tx) => tx.auditEvent.deleteMany(), true), /permission denied/);
});
