import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

  const existingIdentity = await prisma.identityUser.findUnique({
    where: {
      authProvider_authSubject: {
        authProvider: "local",
        authSubject: authUser.id,
      },
    },
    select: { id: true },
  });

  if (existingIdentity) {
    return NextResponse.json({ identityUserId: existingIdentity.id, created: false });
  }

  const nameParts = authUser.name.trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts.length > 1 ? nameParts.slice(0, -1).join(" ") : (nameParts[0] ?? null);
  const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : null;

  try {
    const identity = await prisma.identityUser.create({
      data: {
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
      select: { id: true },
    });

    return NextResponse.json({ identityUserId: identity.id, created: true }, { status: 201 });
  } catch (error) {
    // A concurrent provisioning request may have created the unique mapping.
    const mappedIdentity = await prisma.identityUser.findUnique({
      where: {
        authProvider_authSubject: {
          authProvider: "local",
          authSubject: authUser.id,
        },
      },
      select: { id: true },
    });

    if (mappedIdentity) {
      return NextResponse.json({ identityUserId: mappedIdentity.id, created: false });
    }

    console.error("Identity provisioning failed", error);
    return NextResponse.json({ error: "La création de l'identité métier a échoué." }, { status: 500 });
  }
}
