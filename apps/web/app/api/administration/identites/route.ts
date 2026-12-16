import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureIdentityForAuthUser } from "@/lib/identity";

export async function POST() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Droits administrateur requis." }, { status: 403 });
  }

  // The target account is read from the authenticated admin's request only
  // after verifying that it exists in Better Auth. The ID is never treated
  // as proof of identity; the verified database row supplies the mapping.
  const request = await headers();
  const authUserId = request.get("x-milmat-auth-user-id");

  if (!authUserId || authUserId.length > 128) {
    return NextResponse.json({ error: "Identifiant de compte invalide." }, { status: 400 });
  }

  const authUser = await prisma.authUser.findUnique({
    where: { id: authUserId },
    select: { id: true, name: true, email: true, emailVerified: true },
  });

  if (!authUser) {
    return NextResponse.json({ error: "Compte d'authentification introuvable." }, { status: 404 });
  }

  try {
    const identity = await ensureIdentityForAuthUser(authUser);
    return NextResponse.json({ identityUserId: identity.id, linked: true });
  } catch (error) {
    console.error("Identity provisioning failed", error);
    return NextResponse.json({ error: "La création de l'identité métier a échoué." }, { status: 500 });
  }
}
