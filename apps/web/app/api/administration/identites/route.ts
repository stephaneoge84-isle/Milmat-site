import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureIdentityForAuthUser } from "@/lib/identity";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Droits administrateur requis." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const authUserId =
    typeof body === "object" && body !== null && "authUserId" in body
      ? (body as { authUserId?: unknown }).authUserId
      : null;

  if (typeof authUserId !== "string" || authUserId.length < 1 || authUserId.length > 128) {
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
    return NextResponse.json({
      identityUserId: identity.id,
      created: identity.createdAt.getTime() === identity.updatedAt.getTime(),
    }, { status: 200 });
  } catch (error) {
    console.error("Identity provisioning failed", error);
    return NextResponse.json({ error: "La création de l'identité métier a échoué." }, { status: 500 });
  }
}
