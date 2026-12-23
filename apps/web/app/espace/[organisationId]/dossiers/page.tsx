import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { caseStatusLabel, listCases } from "@/lib/cases/repository";
import { needCategories } from "@/lib/qualification/engine";
import { createCaseAction } from "./actions";

type Props = {
  params: Promise<{ organisationId: string }>;
  searchParams: Promise<{ message?: string }>;
};

export default async function CasesPage({ params, searchParams }: Props) {
  const { organisationId } = await params;
  const { message } = await searchParams;
  const { organization, cases, writable } = await listCases(organisationId);

  return (
    <main className="private-page">
      <header className="private-header">
        <Link className="auth-brand" href="/espace">MILMAT <span>OS</span></Link>
        <nav className="admin-nav"><Link href="/espace">Mon espace</Link><SignOutButton /></nav>
      </header>
      <section className="private-welcome case-space">
        <p className="auth-eyebrow">{organization.name.toUpperCase()}</p>
        <h1>Dossiers d&apos;accompagnement</h1>
        {message === "saisie" && <p className="user-admin-error" role="alert">Le dossier n&apos;a pas été créé : vérifiez le domaine, le sujet et la longueur du texte.</p>}

        {cases.length === 0 && <p>Aucun dossier pour le moment.</p>}
        {cases.map((item) => (
          <Link key={item.id} className="case-link" href={`/espace/${organisationId}/dossiers/${item.id}`}>
            <span><strong>{item.title}</strong><small>{item.category} · créé le {item.createdAt.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}</small></span>
            <span className="case-status">{caseStatusLabel(item)}</span>
          </Link>
        ))}

        {writable ? <>
        <h2>Nouveau dossier</h2>
        <form className="case-form" action={createCaseAction.bind(null, organisationId)}>
          <label htmlFor="category">Dans quel domaine se situe votre besoin ?</label>
          <select id="category" name="category">{needCategories.map((item) => <option key={item}>{item}</option>)}</select>
          <label htmlFor="title">En quelques mots, quel est le sujet ?</label>
          <input id="title" name="title" maxLength={200} required />
          <label htmlFor="description">Quelques précisions (facultatif)</label>
          <textarea id="description" name="description" rows={4} maxLength={5000} />
          <button className="primary-button" type="submit">Créer le dossier →</button>
        </form>
        </> : <p className="private-note">Votre accès est en lecture seule.</p>}
      </section>
    </main>
  );
}
