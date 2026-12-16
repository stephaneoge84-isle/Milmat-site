# Cartographie de migration des modèles Prisma vers identity.*

Branche : `feature/milmat-os-foundation`

## Décision

Le schéma PostgreSQL `identity.*` devient le référentiel canonique des identités
métier. Better Auth reste isolé dans ses tables techniques `public.auth_*`.
Les modèles Prisma métier actuels ne doivent pas être reliés artificiellement
aux tables `identity.*` : leur structure est incompatible à plusieurs endroits.

Ce document est une cartographie préalable. Il ne modifie pas le schéma Prisma
et ne déclenche aucune migration.

## Correspondances et écarts

| Modèle Prisma actuel | Table cible | État / écart |
|---|---|---|
| `User` | `identity.users` + `identity.profiles` | IDs actuels CUID/String contre UUID ; `displayName` doit être réparti dans prénom/nom ou conservé comme attribut applicatif ; `locale` doit correspondre à `preferred_language` ; `authSubject` redouble `auth_subject`. |
| `Organization` | `identity.organizations` | ID actuel CUID/String contre UUID ; `slug` Prisma n'a pas été confirmé dans la table SQL ; champs et types doivent être comparés avant mapping. |
| `Membership` | `identity.memberships` + `identity.membership_roles` | Prisma stocke un seul enum `role` sur l'adhésion ; modèle SQL séparé et potentiellement plusieurs rôles. ID et relations doivent passer en UUID. |
| `Case` | À définir | Doit référencer l'UUID de `identity.organizations` et l'UUID de `identity.users` pour `createdById`. |
| `CaseParticipant` | À définir | `userId` doit référencer l'UUID de `identity.users`. Conserver le rôle de participation comme rôle de dossier, distinct des rôles organisationnels. |
| `Document` | À définir | `organizationId` doit référencer l'UUID de `identity.organizations` ; `uploadedById` l'UUID de `identity.users`. |
| `DocumentVersion` | À définir | Dépend de `Document`, sans lien direct à l'identité. |
| `Consent` | À définir | `userId` doit référencer `identity.users` ; `organizationId` doit référencer `identity.organizations`. |
| `AuditEvent` | À définir | `actorId` doit référencer `identity.users` ; `organizationId` doit référencer `identity.organizations`. |

## Tables Better Auth

Les modèles Prisma techniques `AuthUser`, `AuthSession`, `AuthAccount` et
`AuthVerification` restent distincts et mappés aux tables physiques
`public.auth_users`, `public.auth_sessions`, `public.auth_accounts` et
`public.auth_verifications`.

Ne pas créer de relation Prisma directe qui ferait de `AuthUser` le
référentiel métier. La liaison se fait dans un service serveur par :
- `identity.users.auth_provider = 'local'`
- `identity.users.auth_subject = AuthUser.id`

La recherche doit être effectuée après validation de la session Better Auth.
L'email n'est pas la clé de liaison : il peut changer et ne doit pas servir
à usurper ou fusionner des identités.

## Dépendances applicatives repérées dans l'arborescence

Dans `apps/web`, les fichiers applicatifs repérés comprennent :
- `app/administration/utilisateurs/page.tsx` et
  `components/user-administration.tsx` : utilisent le plugin Admin de
  Better Auth pour créer et lister les comptes techniques.
- `app/espace/page.tsx` : lit la session Better Auth.
- `app/connexion/page.tsx` : authentifie via Better Auth.
- `lib/auth.ts`, `lib/auth-client.ts`, `lib/prisma.ts` : infrastructure
  d'authentification et accès Prisma.

Aucun appel explicite à `prisma.user`, `prisma.organization` ou
`prisma.membership` n'a été retrouvé dans les fichiers applicatifs
présents dans l'arborescence examinée. Cela ne prouve pas l'absence de
consommateurs hors de cette application ou dans des branches distinctes.

## Ordre de réalisation

1. Obtenir la structure SQL complète des tables `identity.organizations`,
   `identity.memberships`, `identity.roles`, `identity.permissions`,
   `identity.membership_roles` et `identity.role_permissions`.
2. Définir les modèles Prisma avec `@@schema("identity")` et les mappings
   exacts `@@map` / `@map`, après comparaison colonne par colonne.
3. Définir les relations des tables métier (dossiers, participants, documents,
   consentements, audit) vers les UUID canoniques.
4. Supprimer les modèles Prisma métier concurrents uniquement dans le cadre
   d'une modification validée et après avoir vérifié leurs consommateurs.
5. Implémenter le service serveur de résolution Better Auth -> identité métier.
6. Valider le schéma Prisma, générer le client, compiler et tester.
7. Produire une migration relue, sauvegardée et réversible avant toute
   application à la base locale.

## Interdictions pendant cette phase

- Pas de `db push`, `migrate dev` ou `migrate deploy`.
- Pas de suppression/renommage de tables.
- Pas de modification de la base PostgreSQL existante.
- Pas de changement sur `main`, pas de merge ni de déploiement.
- Pas de politique RLS fondée sur une variable de session librement définissable
  par le rôle applicatif.
