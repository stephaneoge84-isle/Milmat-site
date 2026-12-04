# MILMAT OS — Dossier d'architecture

**Statut :** proposition d'architecture v0.1 — à valider avant implémentation  
**Périmètre :** environnement intégré MILMAT, public mixte, accès unique, IA centrale.

## Documents

1. [Vision produit et principes](VISION.md)
2. [Architecture générale](ARCHITECTURE.md)
3. [Modèle de données](DATA_MODEL.md)
4. [Architecture IA](AI_ARCHITECTURE.md)
5. [Sécurité et confidentialité](SECURITY.md)
6. [Spécification des API](API_SPECIFICATION.md)
7. [Feuille de route](ROADMAP.md)

## Décisions déjà actées

- **Public :** mixte — particuliers, indépendants/artisans, TPE/PME et partenaires/formateurs selon les services.
- **Accès :** un compte et un parcours d'authentification uniques. Les droits et espaces sont adaptés au profil et aux organisations auxquelles la personne appartient.
- **IA :** composant central de l'expérience et de l'orchestration, mais jamais autorité autonome sur les droits, les données ou les actes engageants.
- **Approche :** plateforme modulaire, construction progressive, réutilisation de l'existant après adaptation et validation.

## Règle de lecture

Ce dossier distingue les décisions actées, les recommandations d'architecture et les choix techniques encore à arbitrer. Il ne vaut pas autorisation de modifier le site en production, de migrer des données ou de fusionner les branches applicatives.

## État initial connu

L'audit antérieur décrit un site vitrine statique HTML/CSS/JavaScript, une page Particuliers et une page Contact. Un chantier distinct de moteur d'audit des contraventions existe sur une branche dédiée, avec TypeScript, Node.js, Vitest et workflow GitHub Actions. Ces deux ensembles ne doivent pas être fusionnés sans adaptation et tests.

## Exigence de localisation

La localisation des données et traitements dans l'Union européenne est une exigence acceptée. Voir [ADR-001 — Localisation des données dans l'Union européenne](ADR-001-EU-DATA-RESIDENCY.md). Cette exigence couvre l'application, les bases, documents, sauvegardes, journaux, traitements et fournisseurs d'IA, sous réserve de vérification technique et contractuelle de chaque service.

## Gouvernance des décisions

Toute décision qui engage le socle (framework, hébergement, base, fournisseur IA, authentification, stockage documentaire) devra être enregistrée dans un ADR daté, avec alternatives, conséquences, coût, risques et stratégie de sortie.
