# MILMAT OS — Sécurité, confidentialité et conformité

## 1. Objectif

Protéger les comptes, les dossiers, les documents, les conversations et les opérations réalisées au nom des utilisateurs. La sécurité est une propriété du serveur et des processus, pas une simple fonction de l'interface.

## 2. Identité et accès

- Compte unique par personne.
- Authentification robuste, récupération de compte sécurisée et MFA au minimum pour les rôles privilégiés.
- Sessions protégées, expiration et révocation.
- Autorisations vérifiées côté serveur à chaque requête.
- RBAC (rôles) complété par des règles contextuelles (propriétaire, organisation, dossier, relation et statut).
- Principe du moindre privilège.
- Aucun compte partagé pour les collaborateurs.

## 3. Cloisonnement

Les dossiers personnels et organisationnels sont isolés. Les tests doivent prouver qu'un utilisateur ne peut pas lire, modifier, rechercher ou déduire l'existence des données d'un autre utilisateur ou d'une autre organisation.

Les accès de support et d'administration sont limités, motivés, temporaires si possible et journalisés.

## 4. Protection des données

- Collecter uniquement les données nécessaires à une finalité annoncée.
- Définir les bases légales, durées de conservation et modalités d'exercice des droits.
- Chiffrer les échanges en transit et les données au repos lorsque le service le permet.
- Stocker les secrets dans un gestionnaire dédié.
- Ne pas inclure de données personnelles ou de secrets dans les logs applicatifs.
- Définir les conditions d'accès des fournisseurs et sous-traitants.
- Prévoir export, rectification et suppression conformément aux obligations applicables.

Une analyse juridique et, si nécessaire, une AIPD/DPIA devra être menée avant les traitements à risque. Le présent document n'est pas une validation de conformité RGPD.

## 5. Documents et fichiers

- Contrôle du type réel, taille et extension.
- Analyse antivirus avant mise à disposition.
- Stockage privé, noms internes aléatoires et accès contrôlé.
- Protection contre les fichiers actifs et contenus malveillants.
- URLs signées à durée courte.
- Versionnement, empreinte et traçabilité.
- Politique de purge et sauvegarde documentée.

## 6. Sécurité applicative

- Validation côté serveur de toutes les entrées.
- Protection CSRF, XSS, injection, SSRF et abus d'API selon le contexte.
- En-têtes de sécurité et politique CSP.
- Limitation de débit et anti-automatisation.
- Dépendances verrouillées, mises à jour et analyse de vulnérabilités.
- Revue de code et tests de sécurité avant mise en production.
- Environnements et secrets séparés.

## 7. Journal d'audit

Journaliser au minimum les connexions sensibles, changements de droits, accès administratifs exceptionnels, consultations ou exports sensibles, validations d'actions et opérations sur dossiers. Le journal doit être protégé contre l'altération et ne pas recopier le contenu intégral des documents.

## 8. Continuité

- Sauvegardes automatiques chiffrées.
- Test périodique de restauration.
- Objectifs RPO/RTO définis avant production.
- Procédure de gestion d'incident et notification selon obligations.
- Plan de désactivation des fonctions IA ou d'un module compromis.

## 9. Critères bloquants de mise en production

Aucune mise en production avec :
- fuite inter-comptes ou inter-organisations ;
- secrets exposés ;
- documents privés accessibles publiquement ;
- absence de sauvegarde restaurable ;
- actions externes sans validation requise ;
- vulnérabilité critique non traitée ;
- politique de conservation et information des utilisateurs non définies.
