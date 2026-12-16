# Frontière d'autorisation MILMAT OS

Branche : `feature/milmat-os-foundation`

## Ce qui est désormais en place dans le code

- Better Auth authentifie la session.
- `identity.users` reste le référentiel métier canonique.
- Le rapprochement se fait par `auth_provider = 'local'` et `auth_subject = AuthUser.id`.
- La résolution d'une identité existante est en lecture seule : une connexion ne crée plus automatiquement une identité métier.
- Le provisionnement d'une identité reste dans le flux d'administration contrôlé.
- `requireOrganizationPermission` centralise le contrôle d'accès serveur pour une opération liée à une organisation.
- La permission est obtenue via une adhésion active, ses rôles dans `identity.membership_roles`, puis les permissions de ces rôles dans `identity.role_permissions`.

## Règle d'autorisation

Une session Better Auth valide ne suffit pas à autoriser une opération métier.

L'accès exige simultanément :
1. une session Better Auth valide ;
2. une identité métier correspondante dans `identity.users` ;
3. un statut d'identité `active` ;
4. une adhésion active à l'organisation ciblée ;
5. une permission précise attribuée par les tables de rôles et permissions.

L'identifiant d'organisation fourni dans une URL ou une requête désigne uniquement la ressource demandée. Il ne prouve pas l'appartenance de l'utilisateur.

Les rôles globaux Better Auth ne remplacent pas les rôles métier contextuels d'une organisation.

## Utilisation par les futures routes

Une route doit :
- récupérer les en-têtes de la requête côté serveur ;
- appeler `requireOrganizationPermission` avec l'organisation et le code de permission attendus ;
- refuser la requête si `ok` vaut false ;
- utiliser uniquement `identityUserId` retourné par le contrôle pour les opérations métier ;
- vérifier à nouveau l'organisation sur chaque opération et chaque ressource liée ;
- enregistrer les opérations sensibles dans le journal d'audit.

Ne jamais accepter du navigateur comme preuve :
- un `userId` ;
- un rôle ;
- une liste de permissions ;
- un identifiant d'organisation auquel l'utilisateur serait supposé appartenir.

## Limites actuelles et sécurité PostgreSQL

Les tables `identity.*` ont RLS activé, mais aucune politique RLS n'a été créée lors des vérifications antérieures. Le rôle `milmat_app` n'avait pas de droits CRUD directs sur ces tables.

La fonction SQL `identity.current_user_id()` lit le paramètre de session PostgreSQL `app.user_id`. Un rôle de base de données qui peut exécuter des commandes SQL arbitraires peut également définir ce paramètre. Il n'est donc pas, à lui seul, une preuve d'identité robuste face à un accès SQL direct.

En conséquence :
- aucune politique RLS n'est ajoutée par cette étape ;
- aucun privilège SQL n'est élargi ;
- aucune migration ou commande `db push` n'est exécutée ;
- l'accès applicatif réel à `identity.*` reste à valider avec le rôle `milmat_app`.

Avant d'activer les accès métier en production, il faudra choisir et tester le modèle de confiance entre le backend et PostgreSQL : accès réseau limité au backend, rôle SQL non exposé aux utilisateurs, contexte d'identité transactionnel établi exclusivement après authentification, politiques RLS par table et tests anti-usurpation. Le rôle applicatif ne doit jamais être utilisé depuis un client ou navigateur.

## Tests de sécurité à exécuter avant ouverture

Avec deux utilisateurs A et B et deux organisations X et Y :
- A membre de X avec permission donnée ;
- A sans adhésion à Y ;
- B membre de Y ;
- B sans permission dans X ;
- identité suspendue ;
- session absente ou expirée ;
- permission retirée pendant une session existante.

Vérifier qu'aucune combinaison d'URL, de corps JSON ou de paramètres ne permet à A d'accéder aux données de Y, ni à B d'accéder aux données de X.

## État

Cette étape fournit une frontière d'autorisation côté serveur. Elle ne constitue pas encore une certification de sécurité, un jeu complet de tests d'intégration, ni une activation de RLS. Le déploiement et la modification de la base restent interdits à ce stade.
