# MILMAT OS — Architecture générale

## 1. Orientation recommandée

Commencer par un **monolithe modulaire** avec des frontières de domaines explicites, une API interne claire et des traitements asynchrones lorsque nécessaires. Ne pas démarrer par des microservices : ils ajouteraient de la complexité opérationnelle avant que les domaines, volumes et responsabilités soient stabilisés.

Le portail public actuel peut rester statique dans un premier temps. Les espaces authentifiés et les modules métiers seront construits progressivement autour du socle commun.

## 2. Vue logique

```text
Utilisateur / visiteur
        |
Portail public + application authentifiée
        |
Couche d'expérience et API (BFF / API)
        |
Services transversaux
  | identité & autorisations
  | organisations & profils
  | dossiers & documents
  | notifications
  | journal d'audit
  | facturation / catalogue (ultérieur)
        |
Orchestrateur MILMAT AI
  | politique d'accès
  | sélection d'outils
  | recherche documentaire autorisée
  | garde-fous et validation
        |
Modules métiers
  | accompagnement & pilotage
  | formation
  | aide administrative
  | juridique / contraventions
        |
Persistance & infrastructure
  | base relationnelle
  | stockage objet documentaire
  | index de recherche
  | file de tâches
  | observabilité / sauvegardes
```

L'orchestrateur IA utilise les services métiers via des interfaces contrôlées. Il ne contourne jamais l'authentification, les autorisations ou les règles métier.

## 3. Domaines fonctionnels

### Socle
- Identité, authentification, sessions et récupération de compte.
- Profils, rôles, organisations et appartenances.
- Dossiers, pièces jointes, versions et commentaires.
- Consentements, préférences et journal d'audit.
- Notifications et tâches.

### Modules
- Accompagnement : diagnostic, objectifs, indicateurs, plans d'action et rendez-vous.
- Formation : catalogue, sessions, inscriptions, progression et ressources pédagogiques.
- Assistance administrative : qualification de situation, démarches, pièces et courriers.
- Juridique documentaire : dépôt de pièces, extraction, analyse sourcée, vérification et génération de projet de courrier.

Chaque module expose des cas d'usage et des commandes explicites ; aucun module ne lit les tables internes d'un autre module directement.

## 4. Architecture technique cible — à arbitrer

Les éléments suivants sont des recommandations à confirmer par un ADR après prototype et vérification des contraintes de déploiement :

| Couche | Option de référence | Point à valider |
|---|---|---|
| Front-end | TypeScript + framework web React (Next.js ou équivalent) | SEO, accessibilité, facilité de reprise |
| API | API TypeScript structurée, intégrée au monolithe au départ | Contrats, validation et versionnement |
| Base relationnelle | PostgreSQL | Hébergement, sauvegarde, résidence des données |
| Documents | Stockage objet privé avec URL temporaires | Chiffrement, antivirus, conservation |
| Authentification | Fournisseur OIDC éprouvé ou solution gérée | MFA, récupération, coût et réversibilité |
| IA | Passerelle fournisseur-agnostique | confidentialité, coût, qualité, région de traitement |
| Recherche | Recherche PostgreSQL au départ ; index dédié si besoin | volume et pertinence |
| Asynchrone | File de tâches gérée ou worker | notifications, traitements de documents |
| Déploiement | CI/CD avec environnements séparés | hébergement, secrets, restauration |

Ne pas installer de dépendances ni créer de configuration avant validation de ces choix.

## 5. Environnements

- **Local :** développement et tests avec données fictives.
- **Préproduction :** validation fonctionnelle, sécurité et parcours complets.
- **Production :** données réelles, accès restreints, sauvegardes vérifiées et supervision.

Les secrets ne sont jamais stockés dans Git. Les jeux de données de test ne contiennent pas de données personnelles réelles.

## 6. Intégration de l'existant

- Le site vitrine reste le point d'entrée public initial.
- La page Particuliers devient progressivement une entrée vers le module d'assistance.
- Le moteur de contraventions reste isolé jusqu'à définition de son contrat d'intégration, revue de sécurité et tests d'acceptation.
- Les vidéos, diapositives et ressources de formation sont référencées dans le catalogue documentaire, sans duplication inutile.
- Les liens et redirections existants doivent rester fonctionnels pendant les transitions.

Aucune fusion Git n'est une stratégie d'intégration fonctionnelle à elle seule.

## 7. Principes de qualité

- Typage et validation des entrées à la frontière des API.
- Tests unitaires par domaine, tests d'intégration du socle et tests de parcours.
- Migrations versionnées, réversibles autant que possible et testées sur copie.
- Gestion idempotente des opérations sensibles.
- Journalisation sans secrets ni données personnelles excessives.
- Surveillance des erreurs, coûts IA, latences et taux de validation humaine.

## 8. Décisions restant ouvertes

1. Framework front-end et stratégie de migration du site statique.
2. Hébergeur et régions de traitement.
3. Fournisseur d'identité et méthode MFA.
4. Base, stockage et politique de sauvegarde.
5. Fournisseur(s) IA, modèles, budget et solution de repli.
6. Outil de recherche documentaire et traitement OCR.
7. Périmètre exact du premier pilote et critères de réussite.
