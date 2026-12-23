"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const errors: Record<string, string> = {
  INVALID_PASSWORD: "Le mot de passe actuel est incorrect.",
  SAME_PASSWORD: "Le nouveau mot de passe doit être différent de l'actuel.",
  PASSWORD_TOO_SHORT: "Le nouveau mot de passe doit comporter au moins 12 caractères.",
  PASSWORD_TOO_LONG: "Le nouveau mot de passe est trop long (128 caractères maximum).",
};

export function PasswordForm({ email, provisional }: { email: string; provisional: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const newPassword = String(data.get("newPassword"));
    setSuccess(false);
    if (newPassword !== data.get("confirmation")) {
      setError("Les deux nouveaux mots de passe ne sont pas identiques.");
      return;
    }
    setError("");
    setPending(true);
    try {
      const result = await authClient.changePassword({
        currentPassword: String(data.get("currentPassword")),
        newPassword,
        revokeOtherSessions: true,
      });
      if (result.error) {
        setError(errors[result.error.code ?? ""] ?? "Le mot de passe n'a pas été changé. Reconnectez-vous puis réessayez.");
        return;
      }
      form.reset();
      if (provisional) router.replace("/espace");
      else setSuccess(true);
      router.refresh();
    } catch {
      setError("Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="case-form" onSubmit={submit}>
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <label htmlFor="currentPassword">{provisional ? "Mot de passe provisoire" : "Mot de passe actuel"}</label>
      <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required />
      <label htmlFor="newPassword">Nouveau mot de passe</label>
      <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} aria-describedby="password-help" required />
      <small id="password-help">12 caractères minimum. Une phrase de plusieurs mots est plus facile à retenir.</small>
      <label htmlFor="confirmation">Confirmez le nouveau mot de passe</label>
      <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
      {error && <p className="user-admin-error" role="alert">{error}</p>}
      {success && <p className="user-admin-success" role="status">Mot de passe changé. Vos autres appareils sont déconnectés.</p>}
      <button className="primary-button" type="submit" disabled={pending}>{pending ? "Enregistrement…" : "Changer mon mot de passe →"}</button>
    </form>
  );
}
