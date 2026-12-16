# Cartographie de migration des modèles Prisma vers identity.*

Branche : `feature/milmat-os-foundation`

## Décision

Le schéma PostgreSQL `identity.*` devient le référentiel canonique des identités métier. Better Auth reste isolé dans ses tables techniques `public.auth_*`.

Cette cartographie est fondée sur le schéma Prisma récupéré dans la branche et sur les colonnes SQL communiquées depuis PostgreSQL le 16 décembre 2026. Elle ne modifie pas le schéma Prisma et ne déclenche aucune migration.

## Structure SQL identity confirmée

Les six tables ci-dessous ont été inspectées dans `information_schema.columns`.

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

Types d'organisation déjà définis dans les contraintes SQL : `individual`, `business`, `training_provider`, `partner`, `other`.

### `identity.memberships`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| id | uuid | non | gen_random_uuid() |
| user_id | uuid | non | — |
| organization_id | uuid | non | — |
| status | text | non | 'active'::text |
| joined_at | timestamptz | oui | — |
| created_at | timestamptz | non | now() |

Contrainte unique déjà observée : `(user_id, organization_id)`.

### `identity.membership_roles`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| membership_id | uuid | non | — |
| role_id | uuid | non | — |
| assigned_at | timestamptz | non | now() |

Cette table d'association porte les rôles organisationnels. Le rôle n'est donc pas une colonne de `memberships`. Les clés et contraintes exactes devront être vérifiées dans les métadonnées de contraintes avant de finaliser les annotations Prisma.

### `identity.roles`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| id | uuid | non | gen_random_uuid() |
| code | text | non | — |
| label | text | non | — |
| description | text | oui | — |
| created_at | timestamptz | non | now() |

Contrainte unique sur `code` déjà observée.

### `identity.permissions`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| id | uuid | non | gen_random_uuid() |
| code | text | non | — |
| description | text | oui | — |
| created_at | timestamptz | non | now() |

### `identity.role_permissions`

| Colonne | Type | Null | Défaut |
|---|---|---:|---|
| role_id | uuid | non | — |
| permission_id | uuid | non | — |

La clé primaire composite `(role_id, permission_id)` a été observée lors de l'audit précédent.

## Correspondances et écarts Prisma

| Modèle Prisma actuel | Table cible | État / écart |
|---|---|---|
| `User` | `identity.users` + `identity.profiles` | IDs actuels CUID/String contre UUID ; `displayName` doit être réparti ou conservé comme attribut applicatif ; `locale` doit correspondre à `preferred_language` ; `authSubject` redouble `auth_subject`. |
| `Organization` | `identity.organizations` | ID actuel CUID/String contre UUID ; `slug` Prisma n'existe pas dans la structure SQL inspectée ; le modèle doit intégrer `organization_type`, `legal_identifier` et `status`. |
| `Membership` | `identity.memberships` + `identity.membership_roles` | Prisma stocke un seul enum `role` sur l'adhésion ; SQL sépare les rôles dans une table d'association. ID et relations en UUID. |
| `Case` | table métier à vérifier | Doit référencer l'UUID de `identity.organizations` et l'UUID de `identity.users` pour `createdById`. |
| `CaseParticipant` | table métier à vérifier | `userId` doit référencer l'UUID de `identity.users`. Conserver le rôle de participation au dossier, distinct des rôles organisationnels. |
| `Document` | table métier à vérifier | `organizationId` doit référencer l'UUID de `identity.organizations` ; `uploadedById` l'UUID de `identity.users`. |
| `DocumentVersion` | table métier à vérifier | Dépend de `Document`, sans lien direct à l'identité. |
| `Consent` | table métier à vérifier | `userId` doit référencer `identity.users` ; `organizationId` doit référencer `identity.organizations`. |
| `AuditEvent` | table métier à vérifier | `actorId` doit référencer `identity.users` ; `organizationId` doit référencer `identity.organizations`. |

## Tables Better Auth

Les modèles Prisma techniques `AuthUser`, `AuthSession`, `AuthAccount` et `AuthVerification` restent distincts et mappés aux tables physiques `public.auth_users`, `public.auth_sessions`, `public.auth_accounts` et `public.auth_verifications`.

Ne pas créer de relation Prisma directe qui ferait de `AuthUser` le référentiel métier. La liaison se fait dans un service serveur par :
- `identity.users.auth_provider = 'local'`
- `identity.users.auth_subject = AuthUser.id`

La recherche doit être effectuée après validation de la session Better Auth. L'email n'est pas la clé de liaison : il peut changer et ne doit pas servir à usurper ou fusionner des identités.

## Dépendances applicatives repérées

Dans `apps/web`, les fichiers applicatifs repérés comprennent :
- `app/administration/utilisateurs/page.tsx` et `components/user-administration.tsx` : utilisent le plugin Admin de Better Auth pour créer et lister les comptes techniques.
- `app/espace/page.tsx` : lit la session Better Auth.
- `app/connexion/page.tsx` : authentifie via Better Auth.
- `lib/auth.ts`, `lib/auth-client.ts`, `lib/prisma.ts` : infrastructure d'authentification et accès Prisma.

Aucun appel explicite à `prisma.user`, `prisma.organization` ou `prisma.membership` n'a été retrouvé dans les fichiers applicatifs présents dans l'arborescence examinée. Cela ne prouve pas l'absence de consommateurs hors de cette application ou dans des branches distinctes.

## Prochaine vérification requise

Avant de modifier `schema.prisma`, vérifier les colonnes et contraintes réelles des tables métier `public` (`Case`, `CaseParticipant`, `Document`, `DocumentVersion`, `Consent`, `AuditEvent`) ainsi que les clés et contraintes de `identity.membership_roles`. Le schéma Prisma ne doit pas supposer que ces tables existent déjà ou que leurs clés étrangères sont compatibles avec les UUID.

## Ordre de réalisation

1. Vérifier les contraintes et clés étrangères SQL des tables identity et métier.
2. Définir les modèles Prisma avec `@@schema("identity")` et les mappings exacts `@@map` / `@map`, après comparaison colonne par colonne.
3. Définir les relations des tables métier vers les UUID canoniques.
4. Supprimer les modèles Prisma métier concurrents uniquement après vérification de leurs consommateurs.
5. Implémenter le service serveur de résolution Better Auth -> identité métier.
6. Valider le schéma Prisma, générer le client, compiler et tester.
7. Produire une migration relue, sauvegardée et réversible avant toute application à la base locale.

## Interdictions pendant cette phase

- Pas de `db push`, `migrate dev` ou `migrate deploy`.
- Pas de suppression/renommage de tables.
- Pas de modification de la base PostgreSQL existante.
- Pas de changement sur `main`, pas de merge ni de déploiement.
- Pas de politique RLS fondée sur une variable de session librement définissable par le rôle applicatif.
