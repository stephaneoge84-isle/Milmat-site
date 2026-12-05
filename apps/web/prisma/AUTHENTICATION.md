# Authentification MILMAT OS

## Décisions

- Authentification locale par email et mot de passe avec Better Auth.
- Aucune inscription publique : `emailAndPassword.disableSignUp = true`.
- Création des comptes réservée à un administrateur MILMAT via le plugin Admin.
- Sessions persistées en PostgreSQL.
- Bibliothèques open source, sans licence d'authentification payante.
- Aucun secret réel dans Git.

## Cloisonnement des tables

Les modèles techniques Better Auth utilisent les tables physiques préfixées
`auth_users`, `auth_sessions`, `auth_accounts` et `auth_verifications`.
Ils sont distincts du modèle métier Prisma `User` et des tables PostgreSQL
du schéma `identity` déjà existant.

La migration de ces modèles ne doit pas être appliquée à la base existante
avant validation explicite du schéma cible, de la sauvegarde et des droits SQL.
Le prototype ne doit pas être connecté à des données réelles avant cette étape.

## Variables d'environnement

Définir localement :

- `DATABASE_URL` : connexion PostgreSQL.
- `BETTER_AUTH_URL` : URL canonique de l'application.
- `BETTER_AUTH_SECRET` : secret aléatoire long, généré localement.
- `BETTER_AUTH_TRUSTED_ORIGINS` : origines autorisées séparées par des virgules.

Ne jamais committer `.env`.

## Installation et préparation locale

Depuis `apps/web` :

```bash
npm install
npx prisma validate
npx prisma generate
```

Après revue du schéma et sauvegarde de la base, préparer une migration
sur une base locale de développement uniquement :

```bash
npx prisma migrate dev --name add_milmat_auth
```

Ne pas lancer cette migration sur la base de production.

## Premier administrateur

Après application de la migration sur la base de développement et configuration
du secret, créer le premier administrateur par une procédure contrôlée avec
la CLI Better Auth. Ne pas inscrire d'adresse ou de mot de passe réel dans Git.
Le plugin Admin permet ensuite à un administrateur authentifié de créer les
comptes des utilisateurs.

## Limites de cette première étape

- L'écran de connexion et la vérification d'une session sont ajoutés.
- L'écran de gestion des comptes et le parcours d'invitation ne sont pas encore réalisés.
- L'envoi d'emails de réinitialisation n'est pas configuré.
- Le cloisonnement RLS et le lien entre `AuthUser` et `identity.users`
  restent à mettre en œuvre avant toute donnée métier réelle.
- La route d'espace privé est un test d'authentification, pas encore le portail métier final.
