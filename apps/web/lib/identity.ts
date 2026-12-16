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
 * Must only be called server-side with the user object from a verified
 * Better Auth session or a server-verified Better Auth admin operation.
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
          roles: { include: { role: true } },
        },
      },
    },
  });
}
