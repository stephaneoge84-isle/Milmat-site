import "server-only";
import { auth } from "@/lib/auth";
import { getIdentityForAuthUser, membershipHasPermission } from "@/lib/identity";

export type AuthorizationResult =
  | {
      ok: true;
      authUserId: string;
      identityUserId: string;
      organizationId: string;
    }
  | {
      ok: false;
      status: 401 | 403;
      error: string;
    };

/**
 * Central server-side guard for organization-scoped business operations.
 *
 * The organization ID is treated only as a requested resource selector.
 * Access is granted only after resolving the verified Better Auth session,
 * the canonical identity.users mapping, an active membership, and the
 * permission assigned through identity.membership_roles/role_permissions.
 *
 * Call this from a route handler or server action. Do not accept a user ID,
 * role, or permission list from the browser as authorization evidence.
 */
export async function requireOrganizationPermission(
  requestHeaders: Headers,
  organizationId: string,
  permissionCode: string,
): Promise<AuthorizationResult> {
  if (!organizationId || organizationId.length > 128 || !permissionCode) {
    return {
      ok: false,
      status: 403,
      error: "Contexte d'organisation ou permission invalide.",
    };
  }

  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session) {
    return {
      ok: false,
      status: 401,
      error: "Authentification requise.",
    };
  }

  const identity = await getIdentityForAuthUser(session.user.id);

  if (!identity || identity.status !== "active") {
    return {
      ok: false,
      status: 403,
      error: "Aucune identité métier active n'est associée à ce compte.",
    };
  }

  const allowed = await membershipHasPermission(
    identity.id,
    organizationId,
    permissionCode,
  );

  if (!allowed) {
    return {
      ok: false,
      status: 403,
      error: "Vous ne disposez pas de cette permission dans cette organisation.",
    };
  }

  return {
    ok: true,
    authUserId: session.user.id,
    identityUserId: identity.id,
    organizationId,
  };
}
