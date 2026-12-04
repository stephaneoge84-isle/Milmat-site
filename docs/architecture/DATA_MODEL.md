# MILMAT OS — Modèle de données conceptuel

## 1. Principes

- Une personne possède un compte unique.
- Une personne peut avoir plusieurs rôles et appartenir à plusieurs organisations.
- Les dossiers appartiennent à un espace personnel ou organisationnel.
- Les modules métiers partagent le socle d'identité et de dossier, mais conservent leurs données métier.
- Toute relation à des données doit être autorisée côté serveur.
- Les données d'un client ne sont jamais accessibles à un autre client par simple connaissance d'un identifiant.

## 2. Entités principales

| Entité | Rôle |
|---|---|
| User | Identité numérique d'une personne |
| UserProfile | Informations de profil strictement nécessaires |
| Organization | Entreprise, association, partenaire ou structure MILMAT |
| Membership | Lien entre User et Organization |
| Role / Permission | Rôles et autorisations |
| Case | Dossier transversal rattaché à un propriétaire |
| CaseParticipant | Personnes autorisées sur un dossier |
| Document | Métadonnées d'un fichier stocké en privé |
| DocumentVersion | Version, empreinte et provenance d'un document |
| Consent | Consentements et préférences associés à une finalité |
| Conversation | Conversation IA rattachée à un utilisateur et éventuellement à un dossier |
| Message | Message utilisateur ou assistant, avec références aux sources |
| AIAction | Action proposée, approuvée, refusée ou exécutée |
| AuditEvent | Événement de sécurité ou d'activité traçable |
| Training / Session / Enrollment | Catalogue, session et inscription pédagogique |
| SupportPlan / Indicator | Plan d'accompagnement et indicateurs |
| AdministrativeMatter | Démarche administrative structurée |
| LegalAnalysis | Analyse documentaire juridique versionnée et sourcée |

## 3. Relations conceptuelles

```text
User 1---N Membership N---1 Organization
User 1---1 UserProfile
User N---N Role (via UserRole / MembershipRole)
Case 1---N CaseParticipant N---1 User
Case 1---N Document 1---N DocumentVersion
Case 1---N Conversation 1---N Message
Conversation 1---N AIAction
User / Organization 1---N AuditEvent
Organization 1---N Case
Training 1---N Session 1---N Enrollment
Case 1---N SupportPlan / AdministrativeMatter / LegalAnalysis
```

## 4. Cloisonnement et propriété

Chaque dossier possède un propriétaire explicite : utilisateur individuel ou organisation. Les participants disposent d'un niveau d'accès limité (lecture, contribution, gestion). L'accès à un dossier organisationnel dépend d'une appartenance active et d'une permission appropriée.

Les administrateurs MILMAT ne disposent pas automatiquement d'un accès de lecture généralisé aux contenus privés. Les accès exceptionnels doivent être justifiés, limités, journalisés et encadrés par une politique interne.

## 5. Documents

Un document stocke au minimum :
- identifiant interne non prédictible ;
- propriétaire et dossier ;
- nom original traité comme donnée non fiable ;
- type MIME détecté, taille et empreinte cryptographique ;
- clé de stockage privée ;
- auteur, date de dépôt et provenance ;
- statut d'analyse antivirus / OCR ;
- niveau de confidentialité et durée de conservation ;
- versions et historique d'accès.

Les fichiers ne sont pas servis depuis un répertoire public. L'accès se fait par autorisation serveur et URL signée à durée courte, ou par relais sécurisé.

## 6. Conversations et mémoire IA

Les conversations sont liées à un utilisateur et, si nécessaire, à un dossier ou à une organisation. La mémoire persistante doit être explicite, consultable et limitée à une finalité utile. Il faut distinguer :
- historique conversationnel ;
- faits de contexte extraits et validés ;
- préférences ;
- données temporaires de session ;
- références documentaires.

Ne pas transformer automatiquement tout message en mémoire durable.

## 7. Données sensibles et conservation

La classification des données, les bases légales, les durées de conservation et les droits des personnes doivent être définis avant production. Les données relatives à des procédures, à la santé ou à des situations personnelles peuvent nécessiter des protections renforcées et une analyse juridique spécifique.

## 8. Contraintes d'implémentation

- Identifiants opaques (UUID ou équivalent).
- Horodatages UTC et affichage selon le fuseau de l'utilisateur.
- Suppression logique uniquement lorsqu'elle est justifiée ; purge effective selon politique de conservation.
- Contraintes d'intégrité et index sur les clés d'accès.
- Tests systématiques d'isolation entre deux utilisateurs et deux organisations.
- Pas de logique d'autorisation uniquement dans le front-end.
