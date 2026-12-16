import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ensureIdentityForAuthUser } from "@/lib/identity";
import { SignOutButton } from "@/components/sign-out-button";

export default async function PrivateWorkspacePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/connexion");
  }

  const identity = await ensureIdentityForAuthUser({
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    emailVerified: session.user.emailVerified,
  });

  if (identity.status !== "active") {
    return (
      <main className="private-page">
        <section className="private-welcome">
          <p className="auth-eyebrow">ACCÈS SUSPENDU</p>
          <h1>Votre accès MILMAT OS est suspendu.</h1>
          <p>Contactez l'administrateur MILMAT pour obtenir de l'aide.</p>
          <SignOutButton />
        </section>
      </main>
    );
  }

  const displayName = [identity.profile?.firstName, identity.profile?.lastName]
    .filter(Boolean)
    .join(" ") || session.user.name;

  return (
    <main className="private-page">
      <header className="private-header">
        <a className="auth-brand" href="/">MILMAT <span>OS</span></a>
        <nav className="admin-nav">{session.user.role === "admin" && <a href="/administration/utilisateurs">Administration</a>}<SignOutButton /></nav>
      </header>
      <section className="private-welcome">
        <p className="auth-eyebrow">ESPACE SÉCURISÉ</p>
        <h1>Bienvenue dans MILMAT OS.</h1>
        <p>Votre session est authentifiée et votre identité métier est résolue.</p>
        <p className="private-identity">{displayName} · {identity.email}</p>
        <p className="private-note">
          {identity.memberships.length > 0
            ? `${identity.memberships.length} organisation(s) active(s) associée(s) à votre compte.`
            : "Votre identité est créée. Aucune organisation ne lui est encore associée."}
        </p>
      </section>
    </main>
  );
}
