# PostgreSQL security audit — constat du 16 décembre 2026

## Résultats confirmés par exécution sur milmat_os

Connexion de contrôle :
- Base : `milmat_os`
- PostgreSQL : 16.16 (Homebrew, macOS ARM64)
- Session de contrôle : `stephaneoge`

### Rôles

| Rôle | LOGIN | SUPERUSER | CREATEDB | CREATEROLE | REPLICATION | BYPASSRLS |
|---|---:|---:|---:|---:|---:|---:|
| `stephaneoge` | oui | oui | oui | oui | oui | oui |
| `milmat_app` | oui | non | non | non | non | non |

Le rôle applicatif n'a aucun attribut de privilège élevé.

### Tables identity

Les huit tables `identity.*` appartiennent à `stephaneoge` :
- users
- profiles
- organizations
- memberships
- roles
- permissions
- membership_roles
- role_permissions

Sur les huit tables :
- RLS activé ;
- FORCE RLS désactivé.

### Politiques et privilèges

- Aucune politique RLS n'est définie dans le schéma `identity`.
- Aucun privilège de table n'est accordé directement à `milmat_app` dans le résultat de contrôle.
- `milmat_app` possède USAGE sur les schémas `identity` et `public`.
- `milmat_app` ne possède pas CREATE sur ces schémas.
- `milmat_app` peut exécuter `identity.current_user_id()`.

La fonction :
- appartient à `stephaneoge` ;
- n'est pas SECURITY DEFINER ;
- est STABLE ;
- lit le paramètre de session `app.user_id`.

### Test d'accès effectif

Sous la session `stephaneoge`, le test a été exécuté dans une transaction :

```sql
BEGIN;
SET LOCAL ROLE milmat_app;
SELECT COUNT(*) FROM identity.users;
ROLLBACK;
```

L'utilisateur confirme que le SELECT échoue avec `permission denied for table users`.

Ce refus est attendu. Il prouve que le rôle applicatif ne peut pas lire la table sans privilège explicite. Il ne prouve pas encore le fonctionnement des futures politiques RLS.

## Conclusion

L'état actuel est fermé par défaut et ne présente pas de contournement RLS connu pour `milmat_app`. Le superuser `stephaneoge` conserve naturellement la capacité de contourner RLS ; il doit rester réservé à l'administration et aux migrations, jamais utilisé par le serveur web.

Le backend doit continuer à utiliser un rôle non privilégié. Les accès métier ne sont pas opérationnels tant que les privilèges et politiques ne sont pas définis.

## Étapes techniques avant toute activation

1. Vérifier la chaîne `DATABASE_URL` réellement utilisée par le serveur, sans afficher ni enregistrer son secret ; confirmer que son utilisateur est `milmat_app`.
2. Inventorier les privilèges effectifs hérités, les droits sur séquences et fonctions, les propriétaires et les droits par défaut.
3. Définir les contextes transactionnels serveur : sujet Better Auth vérifié, UUID métier résolu, et capacité administrative établie côté serveur.
4. Refactoriser les services d'identité pour que chaque accès passe par une transaction Prisma qui initialise le contexte avec `set_config(..., true)`.
5. Écrire des politiques RLS non récursives et minimales, puis des tests PostgreSQL d'intégration.
6. Préparer une migration explicite et réversible, sans l'appliquer à la base locale avant sauvegarde et validation.

## Garde-fous

- Ne jamais utiliser `stephaneoge` dans `DATABASE_URL` de l'application.
- Ne jamais donner SUPERUSER, BYPASSRLS, CREATEDB ou CREATEROLE à `milmat_app`.
- Ne jamais exposer `DATABASE_URL` au navigateur.
- Ne pas considérer `app.user_id` comme une preuve d'identité si un acteur peut se connecter directement à PostgreSQL.
- Ne pas activer de politiques permissives globales.
- Ne pas exécuter `GRANT ALL`, `db push` ou des migrations de production sans revue.
- Ne pas modifier `main`, ne pas fusionner ni déployer à ce stade.

## Limites de l'audit

Les contrôles ont été exécutés le 16 décembre 2026 sur la base locale indiquée. Ils ne décrivent pas automatiquement un futur environnement d'hébergement. La valeur de `DATABASE_URL` n'a pas été lue ni divulguée ; le rôle utilisé par le processus Next.js reste à confirmer dans son environnement serveur.
