import "server-only";
import { auth } from "@/lib/auth";
import { getIdentityWithOrganizationPermission } from "@/lib/identity";

export type AuthorizationResult =
  | { ok: true; authUserId: string; identityUserId: string; organizationId: string }
  | { ok: false; status: 401 | 403; error: string };

export async function requireOrganizationPermission(
  requestHeaders: Headers,
  organizationId: string,
  permissionCode: string,
): Promise<AuthorizationResult> {
  if (!organizationId || organizationId.length > 128 || !permissionCode) {
    return { ok: false, status: 403, error: "Contexte d'organisation ou permission invalide." };
  }

  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) return { ok: false, status: 401, error: "Authentification requise." };
  if (session.user.mustChangePassword) {
    return { ok: false, status: 403, error: "Le mot de passe provisoire doit être changé." };
  }

  const result = await getIdentityWithOrganizationPermission(
    session.user.id,
    organizationId,
    permissionCode,
  );

  if (!result.identity) {
    return {
      ok: false,
      status: 403,
      error: "Aucune identité métier active n'est associée à ce compte.",
    };
  }
  if (!result.allowed) {
    return {
      ok: false,
      status: 403,
      error: "Vous ne disposez pas de cette permission dans cette organisation.",
    };
  }

  return {
    ok: true,
    authUserId: session.user.id,
    identityUserId: result.identity.id,
    organizationId,
  };
}
