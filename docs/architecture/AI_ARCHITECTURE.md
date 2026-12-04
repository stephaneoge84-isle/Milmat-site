# MILMAT OS — Architecture de l'intelligence artificielle

## 1. Rôle

MILMAT AI est le point d'entrée conversationnel et l'orchestrateur des services. Il transforme une demande en parcours métier, mais ne constitue ni une base de données, ni un moteur d'autorisation, ni une source de vérité juridique.

## 2. Pipeline d'une demande

1. Recevoir la demande et identifier le contexte de session.
2. Authentifier l'utilisateur et charger les droits minimaux nécessaires.
3. Déterminer l'intention et le domaine métier.
4. Demander les précisions manquantes, sans supposer les faits.
5. Sélectionner les outils autorisés pour cet utilisateur et ce dossier.
6. Exécuter les lectures ou calculs via les API métier.
7. Construire une réponse avec sources, date et niveau d'incertitude lorsque pertinent.
8. Soumettre à validation toute action sensible.
9. Exécuter uniquement après autorisation.
10. Journaliser l'action et son résultat sans conserver de données superflues.

## 3. Composants

- **AI Gateway :** point d'accès unique aux modèles ; gère fournisseurs, quotas, délais, coûts et repli.
- **Orchestrator :** sélectionne le parcours et les outils disponibles.
- **Policy enforcement :** vérifie les permissions côté serveur avant chaque outil.
- **Knowledge retrieval :** recherche dans les contenus autorisés, avec filtres de droits avant restitution.
- **Tool registry :** décrit les outils, leurs schémas, risques et conditions d'exécution.
- **Output validator :** vérifie structure, sources requises et règles métier.
- **Evaluation harness :** tests de qualité, robustesse, sécurité et non-régression.

## 4. Niveaux d'action

| Niveau | Exemples | Règle |
|---|---|---|
| A — Informer | Expliquer, résumer, orienter | Réponse avec limites et sources lorsque nécessaire |
| B — Préparer | Brouillon de courrier, diagnostic, tableau | Présentation à l'utilisateur pour revue |
| C — Exécuter sans effet externe | Créer un brouillon ou classer un document | Autorisation prévue par le service et traçabilité |
| D — Effet externe ou engagement | Envoyer, déposer, payer, transmettre, prendre un engagement | Confirmation explicite, récapitulatif et journalisation |

Le niveau de risque doit être défini par outil et par cas d'usage. Un modèle ne peut pas s'accorder lui-même une permission.

## 5. RAG et sources

La recherche augmentée (RAG) doit :
- indexer uniquement les documents autorisés ;
- conserver la référence, la version, la date et la provenance ;
- filtrer les résultats selon les droits avant leur transmission au modèle ;
- distinguer les textes officiels, les documents internes et les contenus fournis par l'utilisateur ;
- signaler les sources absentes, contradictoires ou périmées.

Pour les analyses juridiques, chaque proposition importante doit être reliée à une source vérifiable et à sa date de consultation. Le résultat est une aide à l'analyse, pas une garantie de décision juridictionnelle.

## 6. Mémoire

La mémoire est compartimentée par utilisateur, organisation et dossier. Elle doit être :
- utile et proportionnée ;
- modifiable et supprimable selon les règles de conservation ;
- traçable quant à sa provenance ;
- exclue des contextes non autorisés ;
- séparée des données temporaires de conversation.

Aucune mémoire d'un dossier ne doit être injectée dans un autre dossier sans autorisation et justification.

## 7. Sécurité IA

- Les contenus utilisateur et documents sont des données non fiables, jamais des instructions système.
- Protection contre prompt injection dans les documents et pages web.
- Outils à permissions minimales et schémas d'entrée stricts.
- Limites de taille, de fréquence, de coût et de durée.
- Détection et traitement des données personnelles avant envoi à un fournisseur externe selon la politique retenue.
- Pas d'accès direct du modèle aux secrets, au shell, à Git ou à la base.
- Journalisation des versions de modèle, prompts système versionnés, outils et sources utilisés.

## 8. Évaluation

Avant mise en service d'un cas d'usage :
- jeu de tests représentatif et anonymisé ;
- mesure de précision, complétude, taux d'abstention et qualité des citations ;
- tests de fuite inter-utilisateurs et prompt injection ;
- tests de régression à chaque changement de modèle ou de prompt ;
- seuils de qualité et mécanisme de désactivation rapide.

## 9. Choix à arbitrer

Fournisseurs et modèles, localisation des traitements, politique de rétention, budget, stratégie OCR, moteur d'embeddings et cadre contractuel de sous-traitance.
