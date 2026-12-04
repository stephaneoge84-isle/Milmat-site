# Moteur de qualification MILMAT — v0.1

## Objectif

Transformer une demande libre d'un artisan en trame de qualification exploitable par un conseiller MILMAT.

## Fonctionnement actuel

Le module `engine.ts` est déterministe et local :
- normalise le texte saisi ;
- conserve séparément la catégorie, le sujet et le contexte déclarés ;
- propose trois questions adaptées au domaine ;
- explicite les informations qui restent à clarifier ;
- rappelle les limites de l'analyse.

## Ce que cette version ne fait pas

- aucun appel à un modèle d'IA ;
- aucune recherche documentaire ;
- aucune déduction automatique de cause ;
- aucun diagnostic définitif ni plan d'action ;
- aucun stockage ou transfert de données.

Le statut `READY_FOR_HUMAN_REVIEW` signifie uniquement que le sujet et le contexte ont été renseignés. Il ne signifie pas que le dossier est complet ou que le diagnostic est établi.

## Principes non négociables

1. Distinguer les déclarations, les faits vérifiés et les hypothèses.
2. Ne jamais inventer une donnée manquante.
3. Demander une précision plutôt que conclure sans preuve.
4. Limiter les questions et les adapter au domaine.
5. Soumettre toute conclusion ou recommandation à une validation humaine.
6. Ne transmettre aucune donnée à un fournisseur IA avant définition des règles de confidentialité, de résidence UE et de contrôle des accès.

## Étapes suivantes

- intégrer le moteur dans le formulaire d'accompagnement ;
- recueillir les réponses et produire une synthèse provisoire ;
- définir les critères d'évaluation et les cas de test ;
- seulement ensuite étudier l'orchestration d'un modèle IA compatible avec les exigences MILMAT.
