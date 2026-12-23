import Link from "next/link";
import { ensureIdentityForAuthUser, getIdentityForAuthUser } from "@/lib/identity";
import { requireSession } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";

export default async function PrivateWorkspacePage() {
  const session = await requireSession();

  // Authentication alone does not grant a business identity.
  // Provisioning is performed only by the controlled admin workflow.
  // A verified administrator provisions their own identity on first access:
  // otherwise nobody could activate the first account.
  const identity =
    (await getIdentityForAuthUser(session.user.id)) ??
    (session.user.role === "admin"
      ? await ensureIdentityForAuthUser(session.user, session.user.id)
      : null);

  if (!identity) {
    return (
      <main className="private-page">
        <section className="private-welcome">
          <p className="auth-eyebrow">ACTIVATION REQUISE</p>
          <h1>Votre compte n&apos;est pas encore activé.</h1>
          <p>Votre connexion est valide, mais votre accès n&apos;est pas encore ouvert. Contactez l&apos;administrateur.</p>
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
  <Link href="/compte">Mon compte</Link>
  <SignOutButton />
</nav>
      </header>
      <section className="private-welcome">
        <p className="auth-eyebrow">ESPACE SÉCURISÉ</p>
        <h1>Bienvenue dans MILMAT OS.</h1>
        <p>Retrouvez ici les dossiers de votre entreprise.</p>
        <p className="private-identity">{displayName} · {identity.email}</p>
        {identity.memberships.length === 0 && (
          <p className="private-note">Aucune entreprise n&apos;est encore rattachée à votre compte. Contactez MILMAT pour ouvrir votre accès.</p>
        )}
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
