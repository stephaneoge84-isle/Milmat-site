# Base d'essai des dossiers

Base locale et jetable, avec deux entreprises fictives et un administrateur. `milmat_os` n'est ni lue
ni modifiée. N'y saisir aucune donnée réelle.

Prérequis : PostgreSQL 16 démarré sur le Mac, et un compte PostgreSQL
administrateur au nom de l'utilisateur du Mac. Avec un autre compte, définir
`ESSAI_ADMIN_URL` avant la commande.

```bash
npm install
npx prisma generate
npm run essai:base   # crée milmat_os_essai et .env.local, affiche les trois comptes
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

L'administrateur crée les entreprises et attribue les accès dans
`/administration/organisations`. Chaque opération est journalisée dans `AuditEvent`,
que l'application ne peut ni modifier ni effacer. Il n'a pas accès aux dossiers,
sauf s'il se rattache lui-même à une entreprise : ce rattachement est journalisé.

## Mots de passe

Un compte créé par un administrateur, ou dont le mot de passe est réinitialisé,
doit choisir son propre mot de passe avant d'accéder à son espace. Tout
changement déconnecte les autres appareils. Les trois comptes d'essai en sont
dispensés.

Pour garder une base d'essai créée avant cet ajout :

```bash
psql milmat_os_essai -f prisma/drafts/mot-de-passe.draft.sql
```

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
- vérifier que `identity.memberships` accepte le statut `suspended` dans la vraie base ;
- journaliser aussi les consultations et exports sensibles, et prévoir export et suppression des données.

## Mettre à jour la base locale milmat_os

```bash
./prisma/mise-a-jour/base-locale.sh
```

Le script sauvegarde la base dans `~/Sauvegardes-MILMAT`, puis applique les
brouillons SQL dans une seule transaction : en cas d'erreur, rien n'est modifié.
Il ne convient pas à un futur hébergement, qui demandera une migration relue.
