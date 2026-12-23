import Link from "next/link";
import { requireAdministrator } from "@/lib/administration";
import { UserAdministration } from "@/components/user-administration";

export default async function UserAdministrationPage() {
  const administrator = await requireAdministrator();

  return (
    <main className="private-page">
      <header className="private-header">
        <Link className="auth-brand" href="/espace">MILMAT <span>OS</span></Link>
        <nav className="admin-nav">
          <Link href="/espace">Mon espace</Link>
          <Link href="/administration/organisations">Entreprises</Link>
        </nav>
      </header>
      <section className="private-welcome admin-welcome">
        <p className="auth-eyebrow">ADMINISTRATION MILMAT OS</p>
        <h1>Gestion des utilisateurs</h1>
        <p>Créez les comptes des personnes autorisées à accéder à MILMAT OS.</p>
        <UserAdministration currentUserId={administrator.id} />
      </section>
    </main>
  );
}
