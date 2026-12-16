# Audit d'intégration de l'identité MILMAT

Branche de travail : `feature/milmat-os-foundation`

## Décision d'architecture

`identity.users` est le référentiel unique des identités métier MILMAT.
Better Auth reste le fournisseur d'authentification : comptes de connexion,
mots de passe, sessions et vérification des identifiants.

La correspondance entre un compte Better Auth et une identité métier est
résolue exclusivement côté serveur. Un identifiant transmis par le navigateur
ou un paramètre PostgreSQL librement modifiable ne constitue jamais une preuve
d'identité.

## État constaté dans le code

### Authentification Better Auth

Les modèles Prisma `AuthUser`, `AuthSession`, `AuthAccount` et
`AuthVerification` correspondent aux tables physiques :
- `public.auth_users`
- `public.auth_sessions`
- `public.auth_accounts`
- `public.auth_verifications`

Le modèle `AuthUser.id` est un texte. Dans `identity.users`,
`auth_provider` vaut actuellement `local` par défaut et `auth_subject`
est un texte obligatoire, unique avec `auth_provider`.

### Référentiel métier existant

Le schéma PostgreSQL `identity` contient déjà :
- `users` : id UUID, auth_provider, auth_subject, email, email_verified,
  status, created_at, updated_at ;
- `profiles` : user_id UUID (clé primaire et FK vers users.id),
  first_name, last_name, phone, preferred_language ;
- `organizations`, `memberships`, `roles`, `permissions`,
  `membership_roles` et `role_permissions`.

### Écart à traiter

Le schéma Prisma contient aussi des modèles métier `User`,
`Organization` et `Membership` dans le schéma par défaut. Ils ne sont
pas des mappings des tables `identity.*` existantes :
- `User.id` est un String CUID, alors que `identity.users.id` est UUID ;
- `Organization` attend un `slug`, absent de `identity.organizations` ;
- `Membership.role` est un enum porté directement par l'adhésion, alors
  que `identity.memberships` référence des rôles via `membership_roles`.

Les modèles `Case`, `CaseParticipant`, `Document`, `DocumentVersion`,
`Consent` et `AuditEvent` référencent actuellement ces modèles Prisma
métier. Leur stratégie de rattachement doit être définie avant de modifier
les relations.

La page d'administration utilise le plugin Better Auth pour créer des
comptes dans `auth_users`. Elle ne crée actuellement aucune ligne dans
`identity.users` ni dans `identity.profiles`. La création d'un compte
ne doit donc pas être considérée comme l'onboarding métier complet.

## Cible de flux

1. Better Auth authentifie l'utilisateur et fournit une session vérifiée.
2. Le serveur lit l'identifiant Better Auth depuis cette session vérifiée.
3. Le serveur recherche `identity.users` avec
   `auth_provider = 'local'` et `auth_subject = AuthUser.id`.
4. Si l'identité n'existe pas, le parcours métier reste bloqué ou passe par
   une procédure d'activation contrôlée ; aucune identité n'est créée à partir
   d'une simple valeur fournie par le client.
5. Les organisations, adhésions, rôles et permissions sont résolus depuis
   `identity.*`.
6. Les requêtes métier utilisent cette identité et le contexte d'organisation
   validé côté serveur.

## Sécurité PostgreSQL : point bloquant avant RLS

La fonction actuelle `identity.current_user_id()` lit
`current_setting('app.user_id', true)`. Cette variable peut être définie
par une session SQL applicative si le rôle applicatif peut exécuter
`SET app.user_id`. Elle ne doit donc pas être considérée seule comme une
preuve d'identité.

Avant toute politique RLS :
- définir un mécanisme de contexte d'identité qui ne peut pas être falsifié
  par un utilisateur non fiable ;
- vérifier les privilèges exacts du rôle applicatif et les propriétaires
  des tables/fonctions ;
- définir les politiques table par table ;
- tester avec au moins deux utilisateurs et deux organisations ;
- vérifier les accès directs, les transactions, les erreurs et les
  opérations d'administration.

## Étapes de réalisation

1. Cartographier les usages des modèles Prisma métier dans le code.
2. Décider comment les tables métier seront reliées aux UUID de
   `identity.users` et `identity.organizations`.
3. Adapter le schéma Prisma sans supprimer ni renommer les tables existantes.
4. Mettre en place le service serveur de résolution AuthUser -> identity.users.
5. Adapter l'administration des comptes pour créer/activer les identités
   métier selon une procédure contrôlée.
6. Préparer une migration locale réversible, après sauvegarde et revue.
7. Concevoir puis tester RLS séparément.

## Garde-fous

- Aucun changement sur `main`.
- Aucune migration appliquée à la base existante à ce stade.
- Aucune suppression de table ou de données.
- Aucun déploiement.
- Le moteur juridique reste indépendant.
