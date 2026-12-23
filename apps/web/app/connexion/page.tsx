"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { MilmatLogo } from "@/components/milmat-logo";
import { authClient } from "@/lib/auth-client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);

    const result = await authClient.signIn.email({
      email: email.trim(),
      password,
      callbackURL: "/espace",
    });

    setPending(false);
    if (result.error) {
      setError("Connexion impossible. Vérifiez vos identifiants ou contactez MILMAT.");
      return;
    }
    router.replace("/espace");
    router.refresh();
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="signin-title">
        <Link className="auth-logo" href="/"><MilmatLogo width={210} /></Link>
        <p className="auth-eyebrow">MILMAT OS · ESPACE SÉCURISÉ</p>
        <h1 id="signin-title">Connexion</h1>
        <p className="auth-intro">Accédez à votre environnement de travail MILMAT.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="email">Adresse email</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <label htmlFor="password">Mot de passe</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={pending}>
            {pending ? "Connexion…" : "Se connecter"}
          </button>
        </form>
        <p className="auth-help">Les comptes sont créés et gérés par MILMAT. Aucune inscription publique n&apos;est ouverte.</p>
      </section>
    </main>
  );
}
