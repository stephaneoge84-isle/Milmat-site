import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { UserAdministration } from "@/components/user-administration";

export default async function UserAdministrationPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) redirect("/connexion");
  if (session.user.role !== "admin") redirect("/espace");

  return (
    <main className="private-page">
      <header className="private-header">
        <a className="auth-brand" href="/espace">MILMAT <span>OS</span></a>
        <nav className="admin-nav">
          <a href="/espace">Mon espace</a>
          <span>Administration</span>
        </nav>
      </header>
      <section className="private-welcome admin-welcome">
        <p className="auth-eyebrow">ADMINISTRATION MILMAT OS</p>
        <h1>Gestion des utilisateurs</h1>
        <p>Créez les comptes des personnes autorisées à accéder à MILMAT OS.</p>
        <UserAdministration />
      </section>
    </main>
  );
}
