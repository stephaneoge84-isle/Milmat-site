"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  banned?: boolean | null;
  emailVerified?: boolean;
  createdAt: Date | string;
};

export function UserAdministration() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await authClient.admin.listUsers({ query: { limit: 100, sortBy: "createdAt", sortDirection: "desc" } });
    if (result.error) {
      setError(result.error.message || "Impossible de charger les utilisateurs.");
    } else {
      setUsers((result.data?.users ?? []) as ManagedUser[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void loadUsers(); }, [loadUsers]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError("");
    setSuccess("");

    const result = await authClient.admin.createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: "user",
    });

    if (result.error) {
      setError(result.error.message || "La création du compte a échoué.");
    } else {
      setSuccess("Le compte a été créé. L'utilisateur peut maintenant se connecter.");
      setName("");
      setEmail("");
      setPassword("");
      await loadUsers();
    }
    setCreating(false);
  }

  return (
    <div className="user-admin">
      <section className="user-admin-panel">
        <div className="user-admin-heading">
          <div><p className="auth-eyebrow">NOUVEAU COMPTE</p><h2>Créer un utilisateur</h2></div>
        </div>
        <form className="user-create-form" onSubmit={createUser}>
          <label>Nom et prénom<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} /></label>
          <label>Adresse e-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></label>
          <label>Mot de passe provisoire<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required minLength={12} maxLength={128} /><small>12 caractères minimum. Transmettez-le à l'utilisateur par un canal sécurisé.</small></label>
          <div className="user-role-note"><strong>Rôle attribué :</strong> Utilisateur standard. Les droits administrateur ne sont pas attribuables depuis ce formulaire.</div>
          <button className="primary-button" type="submit" disabled={creating}>{creating ? "Création…" : "Créer le compte"}</button>
        </form>
        {error && <p className="user-admin-error" role="alert">{error}</p>}
        {success && <p className="user-admin-success" role="status">{success}</p>}
      </section>

      <section className="user-admin-panel">
        <div className="user-admin-heading">
          <div><p className="auth-eyebrow">COMPTES EXISTANTS</p><h2>Utilisateurs MILMAT OS</h2></div>
          <button className="text-button" type="button" onClick={() => void loadUsers()} disabled={loading}>Actualiser</button>
        </div>
        {loading ? <p>Chargement des utilisateurs…</p> : users.length === 0 ? <p>Aucun utilisateur trouvé.</p> : (
          <div className="user-table-wrap"><table className="user-table">
            <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Statut</th></tr></thead>
            <tbody>{users.map((user) => <tr key={user.id}>
              <td><strong>{user.name}</strong><small>{user.email}</small></td>
              <td>{user.role === "admin" ? "Administrateur" : "Utilisateur"}</td>
              <td>{user.banned ? "Suspendu" : "Actif"}</td>
            </tr>)}</tbody>
          </table></div>
        )}
        <p className="user-admin-footnote">Cette première version permet la création et la consultation des comptes. La modification des rôles et la suspension seront ajoutées après validation des règles de sécurité.</p>
      </section>
    </div>
  );
}
