import "server-only";
import { randomInt } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { withDatabaseContext, type IdentityTransaction } from "@/lib/db-context";
import { ensureIdentityForAuthUser } from "@/lib/identity";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";

/** Valeurs autorisées par la contrainte SQL de identity.organizations. */
export const organizationTypes = {
  business: "Entreprise",
  individual: "Particulier",
  training_provider: "Organisme de formation",
  partner: "Partenaire",
  other: "Autre",
} as const;
export type OrganizationType = keyof typeof organizationTypes;

/** Rôles attribuables depuis l'écran ; créés par administration.draft.sql. */
export const memberRoles = {
  client_dirigeant: "Lecture et modification",
  client_lecteur: "Lecture seule",
} as const;
export type MemberRole = keyof typeof memberRoles;

export type AdministrationResult = "ok" | "doublon" | "introuvable";

export async function requireAdministrator() {
  const session = await requireSession();
  if (session.user.role !== "admin") redirect("/espace");
  return session.user;
}

export async function getAdministrationOverview() {
  const administrator = await requireAdministrator();
  return withDatabaseContext({ authSubject: administrator.id, isAdmin: true }, async (tx) => ({
    organizations: await tx.organization.findMany({
      orderBy: { name: "asc" },
      include: {
        memberships: {
          orderBy: { createdAt: "asc" },
          include: { user: { include: { profile: true } }, roles: { include: { role: true } } },
        },
      },
    }),
    users: await tx.identityUser.findMany({
      where: { status: "active" },
      orderBy: { email: "asc" },
      include: { profile: true },
    }),
    events: await tx.auditEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { organization: { select: { name: true } }, actor: { select: { email: true } } },
    }),
  }));
}

/** Exécute une opération d'administration ; `record` l'inscrit au journal dans la même transaction. */
async function administer(
  operation: (
    tx: IdentityTransaction,
    record: (action: string, organizationId: string, detail: string) => Promise<void>,
  ) => Promise<AdministrationResult>,
) {
  const administrator = await requireAdministrator();
  const actor = await ensureIdentityForAuthUser(administrator, administrator.id);
  return withDatabaseContext({ authSubject: administrator.id, isAdmin: true }, (tx) =>
    operation(tx, async (action, organizationId, detail) => {
      await tx.auditEvent.create({
        data: {
          action,
          organizationId,
          actorId: actor.id,
          resourceType: "organization",
          resourceId: organizationId,
          metadata: { detail },
        },
      });
    }),
  );
}

export function createOrganization(input: { name: string; type: OrganizationType; legalIdentifier: string | null }) {
  return administer(async (tx, record) => {
    const existing = await tx.organization.findFirst({
      where: {
        OR: [
          { name: { equals: input.name, mode: "insensitive" } },
          ...(input.legalIdentifier ? [{ legalIdentifier: input.legalIdentifier }] : []),
        ],
      },
    });
    if (existing) return "doublon";
    const created = await tx.organization.create({
      data: { name: input.name, organizationType: input.type, legalIdentifier: input.legalIdentifier },
    });
    await record("organization.created", created.id, organizationTypes[input.type]);
    return "ok";
  });
}

/** Rattache un utilisateur, ou change le niveau d'accès s'il est déjà rattaché. */
export function setMember(organizationId: string, userId: string, roleCode: MemberRole) {
  return administer(async (tx, record) => {
    const organization = await tx.organization.findUnique({ where: { id: organizationId } });
    const user = await tx.identityUser.findFirst({ where: { id: userId, status: "active" } });
    const role = await tx.role.findUnique({ where: { code: roleCode } });
    if (!organization || !user || !role) return "introuvable";
    const membership = await tx.membership.upsert({
      where: { userId_organizationId: { userId, organizationId } },
      create: { userId, organizationId, status: "active", joinedAt: new Date() },
      update: { status: "active" },
    });
    await tx.membershipRoleAssignment.deleteMany({ where: { membershipId: membership.id } });
    await tx.membershipRoleAssignment.create({ data: { membershipId: membership.id, roleId: role.id } });
    await record("membership.set", organizationId, `${user.email} · ${memberRoles[roleCode]}`);
    return "ok";
  });
}

export function setMembershipStatus(membershipId: string, status: "active" | "suspended") {
  return administer(async (tx, record) => {
    const membership = await tx.membership.findUnique({ where: { id: membershipId }, include: { user: true } });
    if (!membership) return "introuvable";
    await tx.membership.updateMany({ where: { id: membershipId }, data: { status } });
    await record(status === "active" ? "membership.activated" : "membership.suspended", membership.organizationId, membership.user.email);
    return "ok";
  });
}

/** Sans caractères ambigus (0/o, 1/l/i) : ce mot de passe est recopié une seule fois. */
function provisionalPassword() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const group = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join("");
  return [group(), group(), group(), group()].join("-");
}

/**
 * Attribue un mot de passe provisoire et le renvoie, une seule fois.
 * Le marquage « à changer » et la déconnexion du compte sont faits dans lib/auth.ts.
 */
export async function resetPassword(authUserId: string): Promise<string | null> {
  const administrator = await requireAdministrator();
  if (authUserId === administrator.id) return null;
  const target = await prisma.authUser.findUnique({ where: { id: authUserId }, select: { email: true } });
  if (!target) return null;
  const actor = await ensureIdentityForAuthUser(administrator, administrator.id);
  await withDatabaseContext({ authSubject: administrator.id, isAdmin: true }, (tx) =>
    tx.auditEvent.create({
      data: {
        action: "password.reset",
        actorId: actor.id,
        resourceType: "auth_user",
        resourceId: authUserId,
        metadata: { detail: target.email },
      },
    }),
  );
  const newPassword = provisionalPassword();
  await auth.api.setUserPassword({ body: { userId: authUserId, newPassword }, headers: await headers() });
  return newPassword;
}
