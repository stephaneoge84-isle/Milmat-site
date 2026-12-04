# Socle de données MILMAT OS

Le schéma Prisma définit le premier noyau partagé : utilisateurs, organisations,
adhésions et rôles, dossiers, participants, documents versionnés, consentements
et événements d'audit.

## Principes

- Les données métier sont rattachées à une organisation lorsque cela s'applique.
- Les droits doivent être contrôlés côté serveur à chaque lecture et écriture.
- Les rôles de base ne remplacent pas une politique d'autorisation détaillée.
- Les documents sont stockés hors base ; `storageKey` référence un objet privé.
- Les événements d'audit ne doivent pas contenir de secrets ni de contenus sensibles
  inutiles.
- Aucune donnée réelle ne doit être injectée dans l'environnement de développement.

## Initialisation locale

1. Copier `.env.example` vers `.env` et renseigner une base PostgreSQL locale.
2. Installer les dépendances avec `npm install`.
3. Vérifier le schéma avec `npm run db:validate`.
4. Générer le client avec `npm run db:generate`.

La création de migrations et le raccordement à un hébergement ne sont pas inclus
dans cette étape. Aucun fournisseur ni aucune région de stockage ne sont encore
sélectionnés. Toute infrastructure réelle devra respecter la décision
`ADR-001-EU-DATA-RESIDENCY` de la documentation d'architecture.
