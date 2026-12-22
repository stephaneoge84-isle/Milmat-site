# Base d'essai des dossiers

Base locale et jetable, avec deux entreprises fictives. `milmat_os` n'est ni lue
ni modifiée. N'y saisir aucune donnée réelle.

Prérequis : PostgreSQL 16 démarré sur le Mac, et un compte PostgreSQL
administrateur au nom de l'utilisateur du Mac. Avec un autre compte, définir
`ESSAI_ADMIN_URL` avant la commande.

```bash
npm install
npx prisma generate
npm run essai:base   # crée milmat_os_essai et .env.local, affiche les deux comptes
npm run test:base    # vérifie la séparation des deux entreprises
npm run dev
```

La commande `essai:base` s'arrête sans rien changer si la base ou `.env.local`
existe déjà. Elle crée aussi un compte PostgreSQL propre à l'essai,
`milmat_essai_app`, membre du rôle `milmat_app`.

## Permissions

| Code | Effet |
|---|---|
| `case:read` | lire les dossiers de son organisation |
| `case:write` | créer un dossier et enregistrer des réponses |

Le serveur contrôle la permission, puis PostgreSQL la contrôle une seconde fois
(`prisma/drafts/cases.draft.sql`).

## Supprimer l'essai

```bash
dropdb milmat_os_essai
dropuser milmat_essai_app
rm .env.local
```

## Avant toute donnée réelle

- choisir un hébergeur dans l'Union européenne (ADR-001) ;
- transformer les brouillons SQL en migration relue, avec sauvegarde préalable ;
- fermer l'accès réseau à PostgreSQL (ADR-002) ;
- journaliser les opérations sensibles, et prévoir export et suppression des données.
