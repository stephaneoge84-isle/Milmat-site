import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { NO_ANSWER } from "@/lib/cases/cases";
import { caseStatusLabel, getCase } from "@/lib/cases/repository";
import { saveAnswersAction } from "../actions";

type Props = {
  params: Promise<{ organisationId: string; dossierId: string }>;
  searchParams: Promise<{ message?: string }>;
};

const messages: Record<string, string> = {
  enregistre: "Vos réponses sont enregistrées.",
  termine: "Qualification terminée. Vos réponses sont associées au dossier.",
};
const errors: Record<string, string> = {
  saisie: "Vos réponses n'ont pas été enregistrées : l'une d'elles est trop longue.",
  fige: "Vos réponses n'ont pas été enregistrées : la qualification est déjà terminée.",
};

export default async function CasePage({ params, searchParams }: Props) {
  const { organisationId, dossierId } = await params;
  const { message = "" } = await searchParams;
  const item = await getCase(organisationId, dossierId);

  return (
    <main className="private-page">
      <header className="private-header">
        <Link className="auth-brand" href="/espace">MILMAT <span>OS</span></Link>
        <nav className="admin-nav"><Link href={`/espace/${organisationId}/dossiers`}>Tous les dossiers</Link><SignOutButton /></nav>
      </header>
      <section className="private-welcome case-space">
        <p className="auth-eyebrow">{item.category.toUpperCase()}</p>
        <h1>{item.title}</h1>
        <p><span className="case-status">{caseStatusLabel(item)}</span></p>
        {item.description && <p className="case-text">{item.description}</p>}
        {messages[message] && <p className="user-admin-success" role="status">{messages[message]}</p>}
        {errors[message] && <p className="user-admin-error" role="alert">{errors[message]}</p>}

        {!item.writable && <p className="private-note">Votre accès est en lecture seule.</p>}
        {item.qualifiedAt || !item.writable ? (
          item.answers.map((entry, index) => (
            <div className="case-answer" key={entry.questionId}>
              <strong>{index + 1}. {entry.question}</strong>
              <p className="case-text">{entry.answer || NO_ANSWER}</p>
            </div>
          ))
        ) : (
          <form className="case-form" action={saveAnswersAction.bind(null, organisationId, dossierId)}>
            {item.answers.map((entry, index) => (
              <div className="case-answer" key={entry.questionId}>
                <label htmlFor={entry.questionId}>{index + 1}. {entry.question}</label>
                <textarea id={entry.questionId} name={`answer:${entry.questionId}`} rows={3} maxLength={5000} defaultValue={entry.answer} />
                <small>{entry.reason}</small>
              </div>
            ))}
            <div className="case-buttons">
              <button className="secondary-button" type="submit" name="intent" value="save">Enregistrer et continuer plus tard</button>
              <button className="primary-button" type="submit" name="intent" value="complete">Terminer la qualification →</button>
            </div>
            <small>Une fois la qualification terminée, les réponses ne sont plus modifiables.</small>
          </form>
        )}
        <p className="private-note">Préqualification indicative : aucun diagnostic ni conseil engageant n&apos;est produit automatiquement. La validation d&apos;un conseiller MILMAT reste nécessaire.</p>
      </section>
    </main>
  );
}
