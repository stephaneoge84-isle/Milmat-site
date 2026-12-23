import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/**
 * Session exigée par les pages et actions protégées. Un mot de passe
 * provisoire ne donne accès qu'à la page « Mon compte ».
 */
export async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  if (session.user.mustChangePassword) redirect("/compte");
  return session;
}
