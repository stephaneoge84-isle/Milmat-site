# PostgreSQL application role — confirmation complémentaire

Date : 16 décembre 2026

L'utilisateur a confirmé que le résultat du contrôle de configuration de `DATABASE_URL` dans le projet correspond au rôle PostgreSQL `milmat_app`.

Cela confirme la valeur configurée dans le fichier d'environnement contrôlé par l'utilisateur. Cela ne démontre pas à lui seul que le processus Next.js actuellement en cours a chargé cette valeur : le contrôle runtime reste à effectuer en interrogeant PostgreSQL depuis le processus serveur.

## État consolidé

- Configuration de connexion déclarée : rôle `milmat_app` (confirmation utilisateur).
- Rôle `milmat_app` : LOGIN, non-superuser, sans CREATEDB, CREATEROLE, REPLICATION ou BYPASSRLS.
- Les tables `identity.*` appartiennent à `stephaneoge`.
- RLS est activé sur les huit tables.
- Aucune politique RLS n'est définie dans le schéma identity au moment de l'audit.
- Aucun privilège de table n'est accordé directement à `milmat_app`.
- Le test `SET LOCAL ROLE milmat_app; SELECT COUNT(*) FROM identity.users;` échoue avec `permission denied for table users`, comme attendu.

## Conséquence

La configuration connue est fermée par défaut. Les services Prisma qui interrogent directement `identity.*` ne peuvent pas encore fonctionner avec ce rôle.

Avant de créer des politiques, il faut :
1. vérifier le rôle depuis une requête émise par le processus Next.js lui-même ;
2. concevoir un helper transactionnel unique qui fixe le contexte après validation Better Auth ;
3. faire passer chaque requête identity protégée par la transaction portant ce contexte ;
4. définir et tester les politiques RLS et les privilèges minimaux.

Aucun privilège, schéma, table, politique ou donnée PostgreSQL n'a été modifié lors de cette confirmation.
