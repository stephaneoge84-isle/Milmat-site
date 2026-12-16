# Cartographie de migration des modèles Prisma vers identity.*

Branche : `feature/milmat-os-foundation`

## Décision

Le schéma PostgreSQL `identity.*` devient le référentiel canonique des identités métier. Better Auth reste isolé dans ses tables techniques `public.auth_*`.

Cette cartographie est fondée sur le schéma Prisma récupéré dans la branche et sur les résultats PostgreSQL communiqués le 16 décembre 2026. Elle ne modifie pas le schéma Prisma et ne déclenche aucune migration.

## Structure SQL identity confirmée

### `identity.users`

| Colonne | Type | Null |
|---|---|---:|
| id | uuid | non |
| auth_provider | text | non |
| auth_subject | text | non |
| email | text | non |
| email_verified | boolean | non |
| status | text | non |
| created_at | timestamptz | non |
| updated_at | timestamptz | non |

Clé primaire sur `id`. Contrainte unique composite sur `(auth_provider, auth_subject)`. Le statut est limité par CHECK aux valeurs `active`, `suspended`, `deleted`.

### `identity.organizations`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| id | uuid | non | gen_random_uuid() |
| name | text | non | — |
| organization_type | text | non | — |
| legal_identifier | text | oui | — |
| status | text | non | 'active'::text |
| created_at | timestamptz | non | now() |
| updated_at | timestamptz | non | now() |

Types d'organisation limités par CHECK : `individual`, `business`, `training_provider`, `partner`, `other`. Clé primaire sur `id`.

### `identity.profiles`

La structure relevée précédemment comprend `user_id` (UUID, PK/FK), `first_name`, `last_name`, `phone`, `preferred_language` (défaut `fr`), `created_at` et `updated_at`. La clé étrangère `user_id` référence `identity.users(id)`.

### `identity.memberships`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| id | uuid | non | gen_random_uuid() |
| user_id | uuid | non | — |
| organization_id | uuid | non | — |
| status | text | non | 'active'::text |
| joined_at | timestamptz | oui | — |
| created_at | timestamptz | non | now() |

Clé primaire sur `id`, clés étrangères vers `identity.users(id)` et `identity.organizations(id)`, contrainte unique sur `(user_id, organization_id)`.

### `identity.membership_roles`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| membership_id | uuid | non | — |
| role_id | uuid | non | — |
| assigned_at | timestamptz | non | now() |

Clé primaire composite sur `(membership_id, role_id)`. Clés étrangères vers `identity.memberships(id)` et `identity.roles(id)`.

### `identity.roles`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| id | uuid | non | gen_random_uuid() |
| code | text | non | — |
| label | text | non | — |
| description | text | oui | — |
| created_at | timestamptz | non | now() |

Clé primaire sur `id`, contrainte unique sur `code`.

### `identity.permissions`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| id | uuid | non | gen_random_uuid() |
| code | text | non | — |
| description | text | oui | — |
| created_at | timestamptz | non | now() |

Clé primaire sur `id`, contrainte unique sur `code`.

### `identity.role_permissions`

Colonnes `role_id` et `permission_id` (UUID, non null). Clé primaire composite sur les deux colonnes. Clés étrangères vers `identity.roles(id)` et `identity.permissions(id)`.

## Inventaire des tables métier public : résultat important

La requête portant sur les colonnes des tables `public."Case"`, `public."CaseParticipant"`, `public."Document"`, `public."DocumentVersion"`, `public."Consent"` et `public."AuditEvent"` n'a renvoyé aucune de ces tables. La requête de contraintes n'a pas non plus renvoyé de contraintes pour ces modèles.

Conclusion limitée à la base `milmat_os` et aux noms recherchés : les modèles métier `Case`, `CaseParticipant`, `Document`, `DocumentVersion`, `Consent` et `AuditEvent` présents dans le fichier Prisma ne sont pas confirmés comme tables physiques installées dans PostgreSQL. Ils semblent être des modèles applicatifs prévus pour une future persistance. Ne pas les traiter comme des tables existantes à préserver ni lancer une migration pour les créer à ce stade.

Les tables Better Auth `public.auth_users`, `public.auth_sessions`, `public.auth_accounts` et `public.auth_verifications` sont, elles, déjà présentes d'après les vérifications précédentes.

## Correspondances et écarts Prisma

| Modèle Prisma actuel | Cible | État / écart |
|---|---|---|
| `User` | `identity.users` + `identity.profiles` | CUID/String incompatible avec UUID ; séparer les attributs d'identité et de profil ; `authSubject` redouble `auth_subject`. |
| `Organization` | `identity.organizations` | CUID/String incompatible avec UUID ; `slug` absent de la structure SQL ; intégrer `organization_type`, `legal_identifier`, `status`. |
| `Membership` | `identity.memberships` + `identity.membership_roles` | Le rôle enum unique doit être remplacé par la relation plusieurs-à-plusieurs avec `Role`. |
| `Case`, `CaseParticipant`, `Document`, `DocumentVersion`, `Consent`, `AuditEvent` | Modèles métier futurs | Pas de tables correspondantes observées dans `public` lors de l'inventaire. Leur schéma devra être conçu autour des UUID identity, sans migration immédiate. |

## Tables Better Auth

Les modèles Prisma techniques `AuthUser`, `AuthSession`, `AuthAccount` et `AuthVerification` restent distincts et mappés aux tables physiques `public.auth_users`, `public.auth_sessions`, `public.auth_accounts` et `public.auth_verifications`.

Ne pas créer de relation Prisma directe qui ferait de `AuthUser` le référentiel métier. La liaison se fait dans un service serveur après validation de la session Better Auth :
- `identity.users.auth_provider = 'local'`
- `identity.users.auth_subject = AuthUser.id`

L'email n'est pas la clé de liaison : il peut changer et ne doit pas servir à usurper ou fusionner des identités.

## Dépendances applicatives repérées

Dans `apps/web`, les fichiers applicatifs repérés comprennent :
- `app/administration/utilisateurs/page.tsx` et `components/user-administration.tsx` : utilisent le plugin Admin de Better Auth pour créer et lister les comptes techniques.
- `app/espace/page.tsx` : lit la session Better Auth.
- `app/connexion/page.tsx` : authentifie via Better Auth.
- `lib/auth.ts`, `lib/auth-client.ts`, `lib/prisma.ts` : infrastructure d'authentification et accès Prisma.

Aucun appel explicite à `prisma.user`, `prisma.organization` ou `prisma.membership` n'a été retrouvé dans les fichiers applicatifs présents dans l'arborescence examinée. Cela ne prouve pas l'absence de consommateurs hors de cette application ou dans des branches distinctes.

## Prochaine étape technique

Adapter le fichier Prisma sur cette branche uniquement :
1. activer la prise en charge multi-schémas Prisma pour PostgreSQL et déclarer `public` et `identity` ;
2. remplacer les modèles métier concurrents `User`, `Organization`, `Membership` par les modèles mappés aux tables identity, avec UUID et relations exactes ;
3. conserver les modèles Better Auth dans `public` ;
4. garder les modèles métier futurs (dossiers, documents, consentements, audit) hors de la base réelle pour l'instant, ou les isoler clairement comme modèles planifiés jusqu'à décision de persistance ;
5. vérifier les consommateurs applicatifs, puis exécuter uniquement la validation Prisma et les tests sans `db push` ni migration.

## Garde-fous

- Pas de `db push`, `migrate dev` ou `migrate deploy`.
- Pas de modification de la base PostgreSQL existante.
- Pas de changement sur `main`, pas de merge ni de déploiement.
- Pas de politique RLS fondée sur une variable de session librement définissable par le rôle applicatif.
