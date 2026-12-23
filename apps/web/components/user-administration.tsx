
"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { resetPasswordAction } from "@/app/administration/utilisateurs/actions";
import { authClient } from "@/lib/auth-client";

type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  banned?: boolean | null;
  mustChangePassword?: boolean | null;
  emailVerified?: boolean;
  createdAt: Date | string;
};

export function UserAdministration({ currentUserId }: { currentUserId: string }) {
  const [provisional, setProvisional] = useState<{ email: string; password: string } | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState("");
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

const loadUsers = useCallback(async () => {
  try {
    const result = await authClient.admin.listUsers({
      query: {
        limit: 100,
        sortBy: "createdAt",
        sortDirection: "desc",
      },
    });

    if (result.error) {
      setError(result.error.message || "Impossible de charger les utilisateurs.");
    } else {
      setUsers((result.data?.users ?? []) as ManagedUser[]);
    }
  } catch {
    setError("Une erreur est survenue lors du chargement des utilisateurs.");
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
  void Promise.resolve().then(() => loadUsers());
}, [loadUsers]);

  async function resetPassword(user: ManagedUser) {
    if (!window.confirm(`Attribuer un nouveau mot de passe provisoire à ${user.email} ? Son mot de passe actuel ne fonctionnera plus et ses appareils seront déconnectés.`)) return;
    setResetting(true);
    setResetError("");
    setProvisional(null);
    try {
      const password = await resetPasswordAction(user.id);
      if (password) setProvisional({ email: user.email, password });
      else setResetError("Le mot de passe n'a pas été changé : ce compte n'est plus disponible.");
      await loadUsers();
    } catch {
      setResetError("Une erreur est survenue. Recommencez pour obtenir un mot de passe valable.");
    } finally {
      setResetting(false);
    }
  }

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError("");
    setSuccess("");

    try {
      const result = await authClient.admin.createUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: "user",
      });

      if (result.error) {
        setError(result.error.message || "La création du compte a échoué.");
        return;
      }

      const createdUser = result.data?.user;

      if (!createdUser?.id) {
        setError(
          "Le compte d'authentification a été créé, mais son identifiant n'a pas été retourné. Vérifiez le compte avant toute nouvelle tentative."
        );
        await loadUsers();
        return;
      }

      const identityResponse = await fetch("/api/administration/identites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authUserId: createdUser.id }),
      });

      const identityResult = await identityResponse.json().catch(() => null);

      if (!identityResponse.ok) {
        setError(
          typeof identityResult?.error === "string"
            ? `Compte d'authentification créé, mais identité métier non provisionnée : ${identityResult.error}`
            : "Compte d'authentification créé, mais identité métier non provisionnée. Contactez l'administrateur technique."
        );
      } else {
        setSuccess(
          "Compte d'authentification et identité métier associés. L'utilisateur devra changer son mot de passe à la première connexion. Rattachez maintenant l'utilisateur à une entreprise, depuis la page « Entreprises »."
        );
        setName("");
        setEmail("");
        setPassword("");
      }

      await loadUsers();
    } catch {
      setError("Une erreur inattendue est survenue lors de la création du compte.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="user-admin">
      <section className="user-admin-panel">
        <div className="user-admin-heading">
          <div>
            <p className="auth-eyebrow">NOUVEAU COMPTE</p>
            <h2>Créer un utilisateur</h2>
          </div>
        </div>

        <form className="user-create-form" onSubmit={createUser}>
          <label>
            Nom et prénom
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
              minLength={2}
            />
          </label>

          <label>
            Adresse e-mail
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Mot de passe provisoire
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
            />
            <small>
              12 caractères minimum. Transmettez-le à l&apos;utilisateur par un canal sécurisé : il devra le remplacer à sa première connexion.
            </small>
          </label>

          <div className="user-role-note">
            <strong>Rôle attribué :</strong> Utilisateur standard. Les droits administrateur ne sont pas attribuables depuis ce formulaire.
          </div>

          <button className="primary-button" type="submit" disabled={creating}>
            {creating ? "Création…" : "Créer le compte"}
          </button>
        </form>

        {error && <p className="user-admin-error" role="alert">{error}</p>}
        {success && <p className="user-admin-success" role="status">{success}</p>}
      </section>

      <section className="user-admin-panel">
        <div className="user-admin-heading">
          <div>
            <p className="auth-eyebrow">COMPTES EXISTANTS</p>
            <h2>Utilisateurs MILMAT OS</h2>
          </div>

          <button
            className="text-button"
            type="button"
            onClick={() => {
  setLoading(true);
  setError("");
  void loadUsers();
}}
            disabled={loading}
          >
            Actualiser
          </button>
        </div>

        {resetError && <p className="user-admin-error" role="alert">{resetError}</p>}
        {provisional && (
          <p className="user-admin-success" role="status">
            Mot de passe provisoire de {provisional.email} : <code className="provisional-password">{provisional.password}</code><br />
            Notez-le maintenant, il ne sera plus affiché. L&apos;utilisateur devra le remplacer à sa prochaine connexion.
          </p>
        )}

        {loading ? (
          <p>Chargement des utilisateurs…</p>
        ) : users.length === 0 ? (
          <p>Aucun utilisateur trouvé.</p>
        ) : (
          <div className="user-table-wrap">
            <table className="user-table">
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th>Mot de passe</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </td>
                    <td>
                      {user.role === "admin" ? "Administrateur" : "Utilisateur"}
                    </td>
                    <td>{user.banned ? "Suspendu" : "Actif"}</td>
                    <td>
                      {user.mustChangePassword && <small>Provisoire</small>}
                      {user.id === currentUserId ? <Link href="/compte">Mon compte</Link> : (
                        <button className="text-button" type="button" disabled={resetting} onClick={() => void resetPassword(user)} aria-label={`Nouveau mot de passe provisoire pour ${user.email}`}>
                          Réinitialiser
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="user-admin-footnote">
          La création d&apos;un compte provisionne également son identité métier MILMAT OS. Pour lui donner accès aux dossiers d&apos;une entreprise, passez ensuite par la page « Entreprises ».
        </p>
      </section>
    </div>
  );
}
