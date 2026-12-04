# ADR-001 — Localisation des données dans l'Union européenne

- **Statut :** accepté comme exigence de conception
- **Date :** 4 décembre 2026
- **Périmètre :** MILMAT OS et tous ses modules, y compris les services d'IA et les prestataires techniques traitant des données MILMAT.

## Contexte

MILMAT accueille des particuliers, artisans, TPE/PME, apprenants et partenaires. La plateforme pourra traiter des données personnelles, des documents administratifs, commerciaux et juridiques. Le choix exprimé est une localisation dans l'Union européenne.

## Décision

Les données MILMAT doivent être hébergées, stockées et traitées dans l'Union européenne. Cette exigence s'applique à l'ensemble de la chaîne technique, et pas uniquement au serveur applicatif.

Sont notamment concernés :
- application, API et bases de données ;
- stockage des documents et fichiers téléversés ;
- sauvegardes, réplicas et archives ;
- journaux, télémétrie et outils de supervision lorsqu'ils contiennent des données personnelles ou du contenu métier ;
- traitements asynchrones, OCR, index de recherche et bases vectorielles ;
- traitements effectués par les fournisseurs d'IA et leurs sous-traitants, dans la mesure où ils reçoivent des données MILMAT.

Aucun transfert hors UE ne doit être activé par défaut. Toute exception éventuelle nécessiterait une décision distincte, une analyse juridique et de sécurité, une information appropriée et une validation explicite de MILMAT avant mise en œuvre.

## Conséquences techniques

1. Sélectionner des régions d'hébergement physiquement situées dans l'UE et vérifier les régions effectives de chaque service managé.
2. Exiger des fournisseurs la documentation sur la localisation des données au repos, des traitements, des sauvegardes, des journaux, du support et des sous-traitants.
3. Pour chaque fournisseur d'IA, vérifier séparément la résidence des données, la région d'inférence, la rétention des prompts/réponses et les conditions d'éligibilité. Une option « résidence des données » ne prouve pas automatiquement que toutes les opérations et tous les accès de support restent dans l'UE.
4. Si un fournisseur ne peut pas satisfaire l'exigence pour un cas d'usage, ne pas lui transmettre de données personnelles ou confidentielles de MILMAT ; utiliser un fournisseur conforme ou un traitement local adapté.
5. Conserver une passerelle IA multi-fournisseurs pour éviter le verrouillage technique.
6. Documenter les lieux de traitement et les sous-traitants dans le registre et les contrats applicables.
7. Vérifier la localisation réelle à la mise en service et lors de tout changement de fournisseur ou de configuration.

## Critères d'acceptation avant production

- Cartographie documentée des flux et lieux de traitement.
- Confirmation contractuelle et technique de la localisation UE pour chaque prestataire concerné.
- Sauvegardes et journaux inclus dans la vérification.
- Aucun endpoint, région ou service hors UE activé par inadvertance.
- Procédure de contrôle des changements de sous-traitants et de régions.
- Validation juridique des contrats, bases légales, durées de conservation et transferts éventuels.

## Limites

La localisation dans l'UE ne suffit pas, à elle seule, à garantir la conformité RGPD ni la souveraineté juridique complète. Il faut également examiner l'entité contractante, les sous-traitants, les accès à distance, les transferts, les finalités, la sécurité et les durées de conservation.

## Référence utile

La résidence des données et la région de traitement sont des caractéristiques distinctes à vérifier pour chaque service. Les offres et conditions d'éligibilité des fournisseurs peuvent évoluer ; elles devront être vérifiées au moment du choix et du déploiement.
