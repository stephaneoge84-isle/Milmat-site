import "server-only";
import { prisma } from "@/lib/prisma";

type AuthenticatedAuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
};

function splitDisplayName(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);

  if (parts.length <= 1) {
    return { firstName: parts[0] ?? null, lastName: null };
  }

  return {
    firstName: parts.slice(0, -1).join(" "),
    lastName: parts[parts.length - 1],
  };
}

/**
 * Provisioning is restricted to controlled server-side onboarding flows.
 * Never call this merely because a user has authenticated.
 */
export async function ensureIdentityForAuthUser(authUser: AuthenticatedAuthUser) {
  const { firstName, lastName } = splitDisplayName(authUser.name);

  return prisma.identityUser.upsert({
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
      profile: {
        create: {
          firstName,
          lastName,
          preferredLanguage: "fr",
        },
      },
    },
    update: {
      email: authUser.email,
      emailVerified: authUser.emailVerified,
    },
    include: {
      profile: true,
      memberships: {
        where: { status: "active" },
        include: {
          organization: true,
          roles: {
            include: {
              role: {
                include: {
                  permissions: { include: { permission: true } },
                },
              },
            },
          },
        },
      },
    },
  });
}

/**
 * Read-only identity resolution for an already authenticated session.
 * A missing mapping is not silently created here.
 */
export async function getIdentityForAuthUser(authUserId: string) {
  return prisma.identityUser.findUnique({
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
              role: {
                include: {
                  permissions: { include: { permission: true } },
                },
              },
            },
          },
        },
      },
    },
  });
}

/**
 * Permission check scoped to one active membership.
 * No global role or client-provided permission is trusted.
 */
export async function membershipHasPermission(
  identityUserId: string,
  organizationId: string,
  permissionCode: string,
) {
  const membership = await prisma.membership.findFirst({
    where: {
      userId: identityUserId,
      organizationId,
      status: "active",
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
  });

  if (!membership) return false;

  return membership.roles.some((assignment) =>
    assignment.role.permissions.some(
      (entry) => entry.permission.code === permissionCode,
    ),
  );
}
