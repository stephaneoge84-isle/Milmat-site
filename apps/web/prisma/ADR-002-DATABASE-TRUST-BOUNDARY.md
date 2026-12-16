# ADR-002 — Frontière de confiance entre le backend et PostgreSQL

- Statut : proposé, à valider par tests avant activation
- Branche : `feature/milmat-os-foundation`
- Décision concernée : accès aux tables `identity.*` depuis le backend MILMAT OS
- Portée : sécurité PostgreSQL et accès serveur ; aucune modification de la base existante

## Contexte constaté

- Les huit tables du schéma `identity` ont RLS activé.
- Aucune politique RLS n'était présente lors du dernier audit.
- Le rôle `milmat_app` ne possède pas de droits CRUD directs sur ces tables.
- Les services `lib/identity.ts` utilisent Prisma pour lire et écrire dans ces tables.
- La fonction `identity.current_user_id()` lit `current_setting('app.user_id', true)`.
- Une variable de session PostgreSQL personnalisée peut être définie par toute session SQL qui dispose d'un accès arbitraire avec ce rôle. Elle ne constitue donc pas une preuve d'identité contre un détenteur des identifiants SQL.

Conséquence : les opérations d'identité métier ne sont pas encore validées en exécution réelle. Les validations Prisma et TypeScript ne testent ni les privilèges SQL ni les politiques RLS.

## Décision proposée

### 1. PostgreSQL n'est accessible qu'au backend

- Le navigateur ne reçoit jamais `DATABASE_URL`, mot de passe PostgreSQL ou chaîne de connexion.
- Les identifiants SQL sont stockés uniquement dans l'environnement serveur, jamais dans une variable préfixée `NEXT_PUBLIC_`.
- Le port PostgreSQL n'est pas exposé à Internet ; les règles réseau autorisent uniquement le backend et les opérations d'administration contrôlées.
- Aucun utilisateur final ne se connecte à PostgreSQL avec le rôle applicatif.
- Le rôle applicatif n'est ni propriétaire des tables, ni superuser, ni `BYPASSRLS`, ni autorisé à créer des rôles ou des bases.
- Les migrations utilisent un rôle distinct, disponible uniquement lors des opérations de maintenance.

Cette frontière est une condition nécessaire : RLS ne protège pas contre un acteur qui détient les identifiants d'un rôle autorisé à définir librement son contexte SQL.

### 2. Séparer authentification et identité métier

- Better Auth valide la session HTTP.
- Le serveur résout l'identité métier à partir de l'identifiant Better Auth obtenu depuis cette session vérifiée.
- Aucun `userId`, rôle ou droit fourni par le navigateur n'est accepté comme preuve.
- Un compte Better Auth sans ligne correspondante dans `identity.users` reste sans accès métier.
- Le provisionnement d'identité reste une opération administrative dédiée.

### 3. Contexte PostgreSQL transactionnel

Après validation de la session, le backend ouvre une transaction courte et initialise le contexte avec une commande paramétrée, à portée transactionnelle (équivalent de `set_config(..., true)`). Les requêtes métier protégées sont exécutées dans cette même transaction.

- Ne jamais utiliser un `SET` global de session qui pourrait contaminer une connexion du pool.
- Ne jamais construire la commande SQL par concaténation de chaînes.
- Ne jamais réutiliser une transaction après changement d'utilisateur.
- Le contexte est initialisé côté serveur, après validation de la session ; il n'est jamais fourni directement par le client.
- Les chemins d'administration doivent utiliser une capacité d'administration distincte et contrôlée, pas un identifiant utilisateur arbitraire envoyé par le navigateur.

Le helper Prisma devra être conçu et testé avant que les fonctions d'identité actuelles soient migrées vers ce modèle.

### 4. Politiques RLS table par table

Ne pas créer une politique globale permissive. Définir une matrice avant toute migration :

| Table | Lecture | Écriture | Point de contrôle |
|---|---|---|---|
| `identity.users` | identité courante ; lecture administrative contrôlée | provisionnement administratif uniquement | liaison auth_subject vérifiée |
| `identity.profiles` | profil courant ; lecture administrative contrôlée | propriétaire du profil ou administration | user_id |
| `identity.organizations` | organisations auxquelles l'identité appartient | administration/gestion organisationnelle selon permission | membership active |
| `identity.memberships` | adhésions de l'identité courante | administration/gestion autorisée | user_id + organisation |
| `identity.roles` | rôles nécessaires à l'autorisation | administration uniquement | code de rôle |
| `identity.permissions` | permissions nécessaires à l'autorisation | administration uniquement | code de permission |
| `identity.membership_roles` | rôles des adhésions autorisées | administration/gestion autorisée | membership_id |
| `identity.role_permissions` | permissions des rôles nécessaires | administration uniquement | role_id |

Cette matrice est une intention de conception, pas une politique SQL prête à exécuter. Les relations et les droits d'administration doivent être précisés pour chaque opération.

### 5. Rôle de service et rôle de migration

Avant tout GRANT :
- inventorier les propriétaires, privilèges, séquences, fonctions et politiques ;
- confirmer le rôle réellement utilisé par `DATABASE_URL` ;
- confirmer qu'il ne peut pas contourner RLS ;
- accorder uniquement les privilèges nécessaires aux opérations validées ;
- conserver le rôle de migration séparé du rôle d'exécution ;
- ne jamais accorder `ALL` par commodité.

## Tests obligatoires avant activation

1. Vérifier qu'un compte SQL non privilégié ne peut ni lire ni modifier les tables sans contexte.
2. Vérifier qu'un contexte utilisateur A ne permet pas de lire les données de B.
3. Vérifier deux utilisateurs et deux organisations, avec adhésions et permissions croisées.
4. Vérifier qu'une identité suspendue est refusée.
5. Vérifier qu'une session absente, expirée ou révoquée est refusée avant toute requête métier.
6. Vérifier que le contexte transactionnel disparaît au COMMIT et au ROLLBACK.
7. Vérifier qu'une connexion réutilisée par le pool ne conserve jamais l'identité précédente.
8. Vérifier les tentatives de falsification de `app.user_id` depuis une session SQL directe.
9. Vérifier que le provisionnement d'identité ne peut pas être déclenché par un utilisateur non administrateur.
10. Vérifier les chemins d'erreur et les transactions interrompues.

## Ordre de réalisation

1. Confirmer l'environnement d'hébergement et les frontières réseau de PostgreSQL.
2. Confirmer le rôle utilisé par le backend et inventorier les privilèges effectifs.
3. Concevoir le helper de transaction et le contexte d'identité.
4. Écrire des tests d'intégration PostgreSQL avec deux utilisateurs et deux organisations.
5. Écrire les politiques RLS à partir de la matrice revue.
6. Préparer une migration réversible et une sauvegarde vérifiée.
7. Appliquer uniquement en environnement de test ; vérifier les tests avant toute décision de production.

## Hors périmètre de cette ADR

- Aucun changement de rôle ou de privilège PostgreSQL.
- Aucune création de politique RLS.
- Aucune migration, `db push` ou modification de données.
- Aucun déploiement.
- Aucun changement sur `main`.
- Aucun changement au moteur juridique indépendant.

## Critère de sortie

L'accès métier ne sera déclaré opérationnel qu'après réussite des tests PostgreSQL réels avec les rôles et privilèges de l'environnement cible. Un build vert ou un typecheck vert ne suffit pas.
