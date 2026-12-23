import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getIdentityForAuthUser } from "@/lib/identity";
import { SignOutButton } from "@/components/sign-out-button";

export default async function PrivateWorkspacePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/connexion");
  }

  // Authentication alone does not grant a business identity.
  // Provisioning is performed only by the controlled admin workflow.
  const identity = await getIdentityForAuthUser(session.user.id);

  if (!identity) {
    return (
      <main className="private-page">
        <section className="private-welcome">
          <p className="auth-eyebrow">ACTIVATION REQUISE</p>
          <h1>Votre compte n&apos;est pas encore activé.</h1>
          <p>Votre connexion est valide, mais aucune identité métier MILMAT ne lui est associée. Contactez l&apos;administrateur.</p>
          <SignOutButton />
        </section>
      </main>
    );
  }

  if (identity.status !== "active") {
    return (
      <main className="private-page">
        <section className="private-welcome">
          <p className="auth-eyebrow">ACCÈS SUSPENDU</p>
          <h1>Votre accès MILMAT OS est suspendu.</h1>
          <p>Contactez l&apos;administrateur MILMAT pour obtenir de l&apos;aide.</p>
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
<Link className="auth-brand" href="/">MILMAT <span>OS</span></Link> 
<nav className="admin-nav">
  {session.user.role === "admin" && (
    <>
      <Link href="/administration/organisations">Entreprises</Link>
      <Link href="/administration/utilisateurs">Utilisateurs</Link>
    </>
  )}
  <SignOutButton />
</nav>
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
        {identity.memberships.map(({ organization }) => (
          <Link key={organization.id} className="case-link" href={`/espace/${organization.id}/dossiers`}>
            <strong>{organization.name}</strong>
            <span>Voir les dossiers →</span>
          </Link>
        ))}
      </section>
    </main>
  );
}
