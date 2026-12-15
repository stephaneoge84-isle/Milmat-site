import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";

export default async function PrivateWorkspacePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/connexion");
  }

  return (
    <main className="private-page">
      <header className="private-header">
        <a className="auth-brand" href="/">MILMAT <span>OS</span></a>
        <nav className="admin-nav">{session.user.role === "admin" && <a href="/administration/utilisateurs">Administration</a>}<SignOutButton /></nav>
      </header>
      <section className="private-welcome">
        <p className="auth-eyebrow">ESPACE SÉCURISÉ</p>
        <h1>Bienvenue dans MILMAT OS.</h1>
        <p>Votre session est authentifiée.</p>
        <p className="private-identity">{session.user.name} · {session.user.email}</p>
        <p className="private-note">Cet espace est une première vérification de l'authentification. Les dossiers métier ne sont pas encore connectés.</p>
      </section>
    </main>
  );
}
