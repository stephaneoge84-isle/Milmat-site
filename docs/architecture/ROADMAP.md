# MILMAT OS — Feuille de route

## Règle générale

Construire par incréments vérifiables. Chaque phase possède des critères de sortie ; aucune phase suivante ne démarre si les critères de sécurité et de qualité de la précédente ne sont pas satisfaits.

## Phase 0 — Stabilisation et gouvernance Git

- Préserver les branches et l'historique existants.
- Confirmer les sauvegardes et tags de sécurité.
- Conserver le chantier contraventions séparé jusqu'à décision d'intégration.
- Formaliser les règles de branches, revue et CI.
- Ne jamais utiliser de force-push destructif sur l'historique partagé.

**Sortie :** stratégie Git documentée, sauvegarde vérifiée et branche de travail isolée.

## Phase 1 — Architecture et décisions

- Valider ce dossier.
- Arbitrer framework, hébergement, base, identité, stockage et fournisseurs IA.
- Définir les rôles, permissions, classification et conservation des données.
- Définir le parcours pilote et ses indicateurs de succès.
- Produire les ADR et un prototype technique minimal.

**Sortie :** architecture technique approuvée et périmètre pilote gelé.

## Phase 2 — Socle intégré

- Authentification unique.
- Profils et rôles multiples.
- Organisations et appartenances.
- Dossiers, participants et documents.
- Journal d'audit, consentements et notifications.
- Tests de cloisonnement.

**Sortie :** un compte peut accéder à plusieurs contextes autorisés sans fuite entre dossiers.

## Phase 3 — MILMAT AI central

- AI Gateway et fournisseur initial.
- Orchestrateur et registre d'outils.
- Recherche documentaire autorisée.
- Mémoire cloisonnée et contrôlable.
- Validation des actions.
- Jeux de tests IA et supervision des coûts.

**Sortie :** l'IA traite un parcours pilote, cite ses sources et ne dépasse jamais les permissions.

## Phase 4 — Module pilote Accompagnement

- Qualification du besoin.
- Diagnostic et collecte guidée.
- Plan d'action et indicateurs.
- Documents préparés et suivi de dossier.
- Passage à un intervenant MILMAT.

**Sortie :** parcours réel validé par un petit groupe d'utilisateurs, avec données de test puis pilote encadré.

## Phase 5 — Extension des modules

Ordre proposé :
1. Formation et suivi pédagogique.
2. Aide administrative aux particuliers.
3. Intégration du moteur juridique/contraventions après revue des contrats, sources et tests.
4. Gestion commerciale et pilotage avancé.

**Sortie :** modules intégrés au compte unique et au socle commun, sans duplication de l'identité ni contournement des règles.

## Phase 6 — Industrialisation

- Tests de charge et sécurité.
- Sauvegardes et restauration.
- Observabilité et alertes.
- Procédures de support et gestion d'incident.
- Documentation utilisateur et administrateur.
- Revue conformité et contrats fournisseurs.
- Déploiement progressif.

**Sortie :** critères de disponibilité, sécurité, support et qualité atteints.

## Indicateurs du pilote

- Taux de réussite du parcours.
- Temps nécessaire pour obtenir un diagnostic exploitable.
- Part des réponses IA avec sources suffisantes.
- Taux de correction humaine.
- Nombre d'incidents d'autorisation (cible : zéro).
- Coût IA par dossier et par utilisateur.
- Satisfaction et taux de retour des utilisateurs.

## Décisions à obtenir avant développement

1. Valider le module pilote Accompagnement.
2. Valider le périmètre exact du public de la première version.
3. Arbitrer les technologies et l'hébergement.
4. Définir les rôles initiaux et les niveaux de validation.
5. Définir les données pouvant être confiées à un fournisseur IA.
