# Cartographie et état d'intégration Prisma vers identity.*

Branche : `feature/milmat-os-foundation`

## Décision d'architecture

Le schéma PostgreSQL `identity.*` est le référentiel canonique des identités métier. Better Auth reste isolé dans ses tables techniques `public.auth_*`.

Cette cartographie est fondée sur le schéma Prisma récupéré dans la branche et sur les résultats PostgreSQL communiqués le 16 décembre 2026.

## Structure SQL identity confirmée

- `identity.users` : `id` UUID, `auth_provider`, `auth_subject`, `email`, `email_verified`, `status`, `created_at`, `updated_at`. Clé primaire sur `id`, unicité composite `(auth_provider, auth_subject)`. CHECK du statut : `active`, `suspended`, `deleted`.
- `identity.profiles` : `user_id` UUID PK/FK, `first_name`, `last_name`, `phone`, `preferred_language` (défaut `fr`), `created_at`, `updated_at`. FK vers `identity.users(id)`.
- `identity.organizations` : `id` UUID, `name`, `organization_type`, `legal_identifier` nullable, `status` (défaut `active`), `created_at`, `updated_at`. Types autorisés par CHECK : `individual`, `business`, `training_provider`, `partner`, `other`.
- `identity.memberships` : `id` UUID, `user_id` UUID, `organization_id` UUID, `status` (défaut `active`), `joined_at` nullable, `created_at`. FK vers users et organizations ; unicité `(user_id, organization_id)`.
- `identity.membership_roles` : `membership_id`, `role_id` UUID, `assigned_at`. PK composite `(membership_id, role_id)), FK vers memberships et roles.
- `identity.roles` : `id` UUID, `code` unique, `label`, `description` nullable, `created_at`.
- `identity.permissions` : `id` UUID, `code` unique, `description` nullable, `created_at`.
- `identity.role_permissions` : `role_id`, `permission_id` UUID, PK composite et FK vers roles et permissions.

## Inventaire de la base

La requête PostgreSQL portant sur les colonnes des tables `public."Case"`, `public."CaseParticipant"`, `public."Document"`, `public."DocumentVersion"`, `public."Consent"` et `public."AuditEvent"` n'a renvoyé aucune de ces tables. Elles sont donc traitées comme modèles applicatifs futurs, pas comme tables physiques existantes à préserver.

Les tables Better Auth `public.auth_users`, `public.auth_sessions`, `public.auth_accounts` et `public.auth_verifications` sont présentes selon les contrôles antérieurs.

## Mise en œuvre réalisée dans schema.prisma

Le fichier `apps/web/prisma/schema.prisma` a été adapté sur cette branche :

1. activation de `multiSchema` et déclaration des schémas `public` et `identity` ;
2. remplacement de l'ancien modèle métier `User` par `IdentityUser`, mappé sur `identity.users` ;
3. ajout de `Profile`, `Organization`, `Membership`, `Role`, `Permission`, `MembershipRoleAssignment` et `RolePermission`, mappés sur les tables identity ;
4. identifiants UUID et colonnes snake_case mappées explicitement ;
5. relations multi-schémas des futurs dossiers et documents vers les identités et organisations ;
6. maintien des modèles Better Auth dans le schéma `public` ;
7. conversion des identifiants des futurs modèles métier en UUID.

Le rôle n'est plus une colonne enum sur Membership : il est représenté par la table de jointure `identity.membership_roles`. Les modèles métier futurs sont conservés dans le schéma Prisma pour préparer leur développement, mais leur présence dans Prisma ne signifie pas que leurs tables ont été créées dans PostgreSQL.

## Points restant à vérifier avant toute migration

- La validation réelle avec Prisma 6.19 n'a pas encore été exécutée dans un environnement de build.
- La compatibilité des relations multi-schémas doit être confirmée par `prisma validate` et `prisma generate`.
- Les noms et types exacts des colonnes de `identity.profiles` sont fondés sur le relevé précédent ; à recontrôler si la validation signale un écart.
- Les modèles Better Auth doivent être comparés au schéma effectif de leurs quatre tables, puis testés avec le flux de connexion existant.
- Aucun service serveur de résolution `AuthUser.id` vers `IdentityUser.authSubject` n'est encore déclaré comme terminé.
- Aucun contrôle d'accès RLS n'est créé ou modifié dans cette étape.

## Sécurité et garde-fous

La liaison Better Auth -> identité métier doit être faite côté serveur après vérification de la session Better Auth, via `auth_provider = 'local'` et `auth_subject = AuthUser.id`. L'email ne doit pas servir de clé de rapprochement.

Ne pas fonder une politique RLS sur une variable de session librement définissable par le rôle applicatif.

Aucune migration, aucun `db push`, aucune modification de la base PostgreSQL, aucun changement sur `main`, aucun merge ni déploiement n'ont été effectués.
