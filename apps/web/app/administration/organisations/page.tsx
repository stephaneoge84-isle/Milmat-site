import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { getAdministrationOverview, memberRoles, organizationTypes } from "@/lib/administration";
import { createOrganizationAction, setMemberAction, setMembershipStatusAction } from "./actions";

const messages: Record<string, string> = {
  creee: "L'entreprise est créée. Vous pouvez y rattacher un utilisateur.",
  rattache: "L'accès de l'utilisateur est enregistré.",
  suspended: "L'accès est suspendu. Il prend effet immédiatement.",
  active: "L'accès est rétabli.",
};
const errors: Record<string, string> = {
  saisie: "Rien n'a été enregistré : vérifiez les champs du formulaire.",
  siret: "Rien n'a été enregistré : le SIREN comporte 9 chiffres et le SIRET 14.",
  doublon: "Rien n'a été enregistré : une entreprise porte déjà ce nom ou ce numéro.",
  introuvable: "Rien n'a été enregistré : l'entreprise ou l'utilisateur n'est plus disponible.",
};
const actions: Record<string, string> = {
  "organization.created": "Entreprise créée",
  "membership.set": "Accès attribué",
  "membership.suspended": "Accès suspendu",
  "membership.activated": "Accès rétabli",
  "password.reset": "Mot de passe provisoire attribué",
};

type Person = { email: string; profile: { firstName: string | null; lastName: string | null } | null };
const fullName = ({ email, profile }: Person) => [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") || email;
const detail = (metadata: unknown) =>
  typeof metadata === "object" && metadata !== null && "detail" in metadata ? String(metadata.detail) : "";

export default async function OrganizationsPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message = "" } = await searchParams;
  const { organizations, users, events } = await getAdministrationOverview();

  return (
    <main className="private-page">
      <header className="private-header">
        <Link className="auth-brand" href="/espace">MILMAT <span>OS</span></Link>
        <nav className="admin-nav">
          <Link href="/espace">Mon espace</Link>
          <Link href="/administration/utilisateurs">Utilisateurs</Link>
          <SignOutButton />
        </nav>
      </header>
      <section className="private-welcome admin-welcome case-space">
        <p className="auth-eyebrow">ADMINISTRATION MILMAT OS</p>
        <h1>Entreprises clientes</h1>
        <p>Créez une entreprise, puis donnez accès à ses utilisateurs. Ce rôle d&apos;administrateur ne vous donne pas accès au contenu des dossiers.</p>
        {messages[message] && <p className="user-admin-success" role="status">{messages[message]}</p>}
        {errors[message] && <p className="user-admin-error" role="alert">{errors[message]}</p>}

        <div className="user-admin">
          <section className="user-admin-panel">
            <h2>Nouvelle entreprise</h2>
            <form className="case-form" action={createOrganizationAction}>
              <label htmlFor="name">Nom</label>
              <input id="name" name="name" minLength={2} maxLength={200} required />
              <label htmlFor="type">Type</label>
              <select id="type" name="type">{Object.entries(organizationTypes).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>
              <label htmlFor="legalIdentifier">SIREN ou SIRET (facultatif)</label>
              <input id="legalIdentifier" name="legalIdentifier" inputMode="numeric" maxLength={20} />
              <button className="primary-button" type="submit">Créer l&apos;entreprise →</button>
            </form>
          </section>

          {organizations.length === 0 && <p>Aucune entreprise pour le moment.</p>}
          {organizations.map((organization) => (
            <section className="user-admin-panel" key={organization.id} aria-label={organization.name}>
              <h2>{organization.name}</h2>
              <p className="private-note">
                {organizationTypes[organization.organizationType as keyof typeof organizationTypes] ?? organization.organizationType}
                {organization.legalIdentifier && ` · ${organization.legalIdentifier}`}
              </p>
              {organization.memberships.length === 0 ? <p>Aucun utilisateur rattaché.</p> : (
                <div className="user-table-wrap">
                  <table className="user-table">
                    <thead><tr><th>Utilisateur</th><th>Accès</th><th>Statut</th><th>Action</th></tr></thead>
                    <tbody>
                      {organization.memberships.map((membership) => (
                        <tr key={membership.id}>
                          <td><strong>{fullName(membership.user)}</strong><small>{membership.user.email}</small></td>
                          <td>{membership.roles.map(({ role }) => role.label).join(", ") || "Aucun"}</td>
                          <td>{membership.status === "active" ? "Actif" : "Suspendu"}</td>
                          <td>
                            <form action={setMembershipStatusAction}>
                              <input type="hidden" name="membershipId" value={membership.id} />
                              <input type="hidden" name="status" value={membership.status === "active" ? "suspended" : "active"} />
                              <button className="text-button" type="submit" aria-label={`${membership.status === "active" ? "Suspendre" : "Rétablir"} l'accès de ${membership.user.email}`}>
                                {membership.status === "active" ? "Suspendre" : "Rétablir"}
                              </button>
                            </form>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <form className="member-form" action={setMemberAction}>
                <input type="hidden" name="organizationId" value={organization.id} />
                <label>Utilisateur
                  <select name="userId" required defaultValue="">
                    <option value="" disabled>Choisir…</option>
                    {users.map((user) => <option key={user.id} value={user.id}>{fullName(user)} ({user.email})</option>)}
                  </select>
                </label>
                <label>Accès aux dossiers
                  <select name="role">{Object.entries(memberRoles).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>
                </label>
                <button className="secondary-button" type="submit">Donner l&apos;accès</button>
              </form>
              <p className="private-note">Pour changer un niveau d&apos;accès, choisissez le même utilisateur et son nouvel accès.</p>
            </section>
          ))}

          <section className="user-admin-panel">
            <h2>Dernières opérations</h2>
            {events.length === 0 ? <p>Aucune opération enregistrée.</p> : (
              <div className="user-table-wrap">
                <table className="user-table">
                  <thead><tr><th>Date</th><th>Opération</th><th>Entreprise</th><th>Par</th></tr></thead>
                  <tbody>
                    {events.map((event) => (
                      <tr key={event.id}>
                        <td>{event.createdAt.toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" })}</td>
                        <td><strong>{actions[event.action] ?? event.action}</strong><small>{detail(event.metadata)}</small></td>
                        <td>{event.organization?.name ?? "—"}</td>
                        <td>{event.actor?.email ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
