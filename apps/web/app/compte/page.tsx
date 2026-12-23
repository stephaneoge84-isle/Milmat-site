import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { PasswordForm } from "@/components/password-form";
import { SignOutButton } from "@/components/sign-out-button";

export default async function AccountPage() {
  // Seule page protégée ouverte avec un mot de passe provisoire : ne pas utiliser requireSession ici.
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  const { user } = session;

  return (
    <main className="private-page">
      <header className="private-header">
        <Link className="auth-brand" href="/">MILMAT <span>OS</span></Link>
        <nav className="admin-nav">
          {!user.mustChangePassword && <Link href="/espace">Mon espace</Link>}
          <SignOutButton />
        </nav>
      </header>
      <section className="private-welcome case-space">
        <p className="auth-eyebrow">MON COMPTE</p>
        <h1>{user.mustChangePassword ? "Choisissez votre mot de passe." : "Mot de passe"}</h1>
        <p>
          {user.mustChangePassword
            ? "Votre mot de passe actuel est provisoire. Remplacez-le par un mot de passe connu de vous seul pour accéder à votre espace."
            : "Après le changement, vos autres appareils seront déconnectés."}
        </p>
        <p className="private-identity">{user.name} · {user.email}</p>
        <PasswordForm email={user.email} provisional={Boolean(user.mustChangePassword)} />
      </section>
    </main>
  );
}
