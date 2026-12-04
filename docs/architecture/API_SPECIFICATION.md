# MILMAT OS — Principes de spécification API

## 1. Objectif

Définir les contrats entre l'interface, le socle, les modules métiers et l'orchestrateur IA. Ce document fixe les conventions initiales ; les routes et schémas détaillés seront ajoutés lorsque la technologie et le périmètre du pilote seront validés.

## 2. Principes

- API versionnée, documentée et typée.
- Authentification par session sécurisée ou jeton court selon l'architecture retenue.
- Autorisation systématique côté serveur.
- Validation stricte des entrées et sorties.
- Erreurs structurées sans fuite d'information interne.
- Pagination, filtres et limites explicites.
- Idempotence pour les commandes susceptibles d'être rejouées.
- Traçabilité par identifiant de requête.
- Pas d'accès direct du navigateur à la base de données.

## 3. Domaines d'API envisagés

| Domaine | Responsabilité |
|---|---|
| /identity | Session, profil, préférences |
| /organizations | Organisations et appartenances |
| /cases | Dossiers et participants |
| /documents | Dépôt, consultation autorisée, versions |
| /conversations | Historique et messages |
| /ai | Orchestration et propositions d'action |
| /training | Catalogue, sessions, inscriptions |
| /support | Accompagnement, diagnostics, plans |
| /administrative | Démarches et pièces |
| /legal | Analyses documentaires et dossiers juridiques |
| /admin | Paramétrage et supervision restreints |

Ces chemins sont indicatifs et ne doivent pas être implémentés avant arbitrage.

## 4. Modèle de commande IA

Une proposition d'action doit contenir au minimum :
- identifiant de proposition ;
- utilisateur et contexte de dossier ;
- type d'action et niveau de risque ;
- résumé intelligible ;
- données nécessaires et aperçu de l'effet ;
- statut (proposée, approuvée, refusée, expirée, exécutée, échouée) ;
- date d'expiration ;
- référence de validation ;
- résultat d'exécution.

L'approbation est vérifiée côté serveur et liée à la proposition exacte. Toute modification substantielle invalide l'approbation précédente.

## 5. Erreurs

Format cible :

```json
{
  "error": {
    "code": "CASE_ACCESS_DENIED",
    "message": "Vous n'avez pas accès à ce dossier.",
    "requestId": "opaque-correlation-id"
  }
}
```

Ne jamais révéler si un dossier privé existe lorsque l'utilisateur n'est pas autorisé à le consulter.

## 6. Événements et traitements asynchrones

Les tâches longues (OCR, analyse documentaire, génération de livrables, notifications) doivent être exécutées en arrière-plan avec statut consultable, reprise contrôlée et idempotence.

## 7. Contrats et tests

Chaque endpoint devra préciser :
- méthode et chemin ;
- schéma de requête et réponse ;
- permissions requises ;
- effets de bord ;
- erreurs possibles ;
- limites et pagination ;
- règles de journalisation ;
- tests d'accès croisé et tests métier.

Une spécification OpenAPI sera produite après choix du framework et validation des premiers cas d'usage.
