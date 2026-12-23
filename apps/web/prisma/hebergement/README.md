# Mise en ligne de MILMAT OS

Rien n'est en ligne aujourd'hui. Ce document décrit la marche à suivre une fois
l'hébergeur choisi (données dans l'Union européenne, ADR-001).

## Deux comptes de base de données

| Compte | Sert à | Où il est enregistré |
|---|---|---|
| Propriétaire | mettre à jour la base, créer le premier administrateur | jamais dans l'application |
| `milmat_app` | faire fonctionner l'application | réglage `DATABASE_URL` |

`milmat_app` ne doit être ni administrateur, ni propriétaire des tables, ni doté
de `BYPASSRLS`. L'application vérifie ces points et **refuse de démarrer** sinon.

## Étapes

1. Créer une base PostgreSQL 16 ou plus récente, sans accès public si possible.
2. Créer le compte `milmat_app`, avec un mot de passe long et aucun droit particulier.
3. Avec le compte propriétaire, créer les tables et les règles :
   `DATABASE_URL=<propriétaire> npx prisma migrate deploy`
   (ou l'image Docker, cible `migration`).
4. Créer le premier administrateur :
   `DATABASE_URL=<propriétaire> node prisma/hebergement/premier-administrateur.mjs adresse@exemple.fr "Prénom Nom"`
5. Construire l'image : `docker build --target application -t milmat-os .`
6. Démarrer l'application avec les réglages ci-dessous, **une seule instance**.
7. Déclarer `/api/sante` comme adresse de contrôle chez l'hébergeur.

## Réglages de l'application

À saisir comme secrets chez l'hébergeur, jamais dans Git.

| Nom | Contenu |
|---|---|
| `DATABASE_URL` | connexion avec le compte `milmat_app`, chiffrée (`sslmode=require` au minimum) |
| `BETTER_AUTH_URL` | adresse publique, en `https://` |
| `BETTER_AUTH_SECRET` | au moins 32 caractères aléatoires : `openssl rand -base64 32` |
| `BETTER_AUTH_TRUSTED_PROXIES` | adresses du répartiteur de l'hébergeur |

Sans `BETTER_AUTH_TRUSTED_PROXIES`, la limite des essais de connexion peut être
partagée entre tous les visiteurs : l'un d'eux pourrait bloquer les autres.
Cette limite est gardée en mémoire, d'où l'instance unique.

## Avant toute donnée réelle

- [ ] contrat de protection des données (RGPD, article 28) signé avec l'hébergeur
- [ ] sauvegarde automatique activée **et restauration essayée une fois**
- [ ] double authentification sur le compte de l'hébergeur et sur GitHub
- [ ] dépôt GitHub passé en privé
- [ ] mentions d'information, durée de conservation, export et suppression des données
- [ ] relecture de sécurité par un spécialiste indépendant
- [ ] essai complet avec des données fictives

## Base locale milmat_os

Après `prisma/mise-a-jour/base-locale.sh`, une seule fois :

```bash
export DATABASE_URL="postgresql://$USER@localhost:5432/milmat_os"
npx prisma migrate resolve --applied 20261223170000_socle
npx prisma migrate deploy
unset DATABASE_URL
```

Les évolutions suivantes de la base passeront par `prisma migrate deploy`. Les
fichiers de `prisma/drafts` ne servent plus qu'à `base-locale.sh`.
