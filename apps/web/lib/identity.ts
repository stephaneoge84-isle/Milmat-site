import "server-only";
import { Prisma } from "@prisma/client";
import { withDatabaseContext, setDatabaseIdentity } from "@/lib/db-context";

type AuthenticatedAuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
};

function splitDisplayName(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { firstName: parts[0] ?? null, lastName: null };
  return { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] };
}

/** Provisioning is allowed only after the caller verified an admin session. */
export async function ensureIdentityForAuthUser(
  authUser: AuthenticatedAuthUser,
  adminAuthSubject: string,
) {
  const { firstName, lastName } = splitDisplayName(authUser.name);
  const provision = () => withDatabaseContext(
    { authSubject: adminAuthSubject, isAdmin: true },
    async (tx) =>
      tx.identityUser.upsert({
        where: {
          authProvider_authSubject: {
            authProvider: "local",
            authSubject: authUser.id,
          },
        },
        create: {
          authProvider: "local",
          authSubject: authUser.id,
          email: authUser.email,
          emailVerified: authUser.emailVerified,
          status: "active",
          profile: { create: { firstName, lastName, preferredLanguage: "fr" } },
        },
        update: { email: authUser.email, emailVerified: authUser.emailVerified },
        include: {
          profile: true,
          memberships: {
            where: { status: "active" },
            include: {
              organization: true,
              roles: {
                include: {
                  role: { include: { permissions: { include: { permission: true } } } },
                },
              },
            },
          },
        },
      }),
  );
  try {
    return await provision();
  } catch (error) {
    // Two simultaneous first visits: the other one just created the identity.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return provision();
    throw error;
  }
}

/** Read-only identity resolution using a Better Auth subject from a verified session. */
export async function getIdentityForAuthUser(authUserId: string) {
  return withDatabaseContext({ authSubject: authUserId }, async (tx) => {
    const identity = await tx.identityUser.findUnique({
      where: {
        authProvider_authSubject: {
          authProvider: "local",
          authSubject: authUserId,
        },
      },
      include: {
        profile: true,
        memberships: {
          where: { status: "active" },
          include: {
            organization: true,
            roles: {
              include: {
                role: { include: { permissions: { include: { permission: true } } } },
              },
            },
          },
        },
      },
    });
    if (identity) await setDatabaseIdentity(tx, identity.id);
    return identity;
  });
}

/** Resolve identity and verify organization permission in the same DB transaction. */
export async function getIdentityWithOrganizationPermission(
  authUserId: string,
  organizationId: string,
  permissionCode: string,
) {
  return withDatabaseContext({ authSubject: authUserId }, async (tx) => {
    const identity = await tx.identityUser.findUnique({
      where: {
        authProvider_authSubject: {
          authProvider: "local",
          authSubject: authUserId,
        },
      },
      select: {
        id: true,
        status: true,
        memberships: {
          where: {
            organizationId,
            status: "active",
            organization: { status: "active" },
          },
          select: {
            roles: {
              select: {
                role: {
                  select: {
                    permissions: {
                      select: { permission: { select: { code: true } } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!identity || identity.status !== "active") return { identity: null, allowed: false };
    await setDatabaseIdentity(tx, identity.id);

    const allowed = identity.memberships.some((membership) =>
      membership.roles.some((assignment) =>
        assignment.role.permissions.some((entry) => entry.permission.code === permissionCode),
      ),
    );
    return { identity, allowed };
  });
}
