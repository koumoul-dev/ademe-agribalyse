# AGRIBALYSE 4 — jeu « métadonnées seules » et fragments

Cette note documente la chaîne de publication des 3 CSV AGRIBALYSE 4 sur data.ademe.fr :
régénération des fichiers, création d'un jeu « métadonnées seules » (parent), puis import des
3 CSV comme fragments de ce parent.

Le script de console associé est [`createMetaFragments.js`](createMetaFragments.js).

## Pourquoi un jeu « métadonnées seules » ?

Dans data-fair, un jeu de données ne peut être un fragment (`partOf`) d'un autre jeu que si le
parent est :

- un jeu « métadonnées seules » (`isMetaOnly`), ou
- un jeu virtuel.

Le parent porte les métadonnées de la collection AGRIBALYSE 4 ; les 3 CSV sont des fragments
de données. Les fragments héritent des permissions du parent, sont masqués des listings
ordinaires et ne sont pas publiables individuellement. C'est le parent qu'on publie.

## Prérequis

- Node ≥ 12 et `npm install` déjà fait à la racine du dépôt.
- Le fichier XLSX final dans `in/` (fichier utilisé pour la version du 25/11/2026 :
  `Copie de Tableur produits alimentaires AGB40_VFpourLaurent.xlsx`).
- Un compte data.ademe.fr connecté, avec le droit de créer des jeux de données dans le compte
  cible (organisation ou compte personnel).
- Une instance data-fair récente : la fonctionnalité `partOf` est utilisée. Au moment de la
  rédaction, data.ademe.fr expose l'API data-fair 6.23.2 et accepte `partOf`. En cas de doute,
  vérifier `https://data.ademe.fr/data-fair/api/v1/api-docs.json` (schéma `datasetPost`).

## Étape 1 — Régénérer et valider les CSV

```bash
npm install
node generateCSV.js
node checkCSV.js
```

`checkCSV.js` doit afficher :

| Fichier | Colonnes | Lignes (fichier du 25/11/2026) |
|---|---:|---:|
| `Agribalyse_Synthese 4.0.csv` | 28 | 2452 |
| `Agribalyse_Detail etape 4.0.csv` | 102 | 2452 |
| `Agribalyse_Detail ingredient 4.0.csv` | 23 | 6443 |

Le schéma cible est celui des jeux « AGRIBALYSE 4 » publiés sur data.ademe.fr :

- **Synthèse** : 12 identifiants + 16 indicateurs = 28 colonnes.
- **Détail par étape** : 6 identifiants + 16 indicateurs × 6 étapes = 102 colonnes
  (pas de DQR détaillées, pas de colonnes `Total`).
- **Détail par ingrédient** : 7 identifiants + 16 indicateurs = 23 colonnes.

Le score unique EF n'est pas diffusé (ni le total, ni les scores par étape). Les 3 sous-indicateurs climat `Biogenic`, `Fossil` et `Land use and Land use change` ont
disparu de la version finale : ils ne doivent pas réapparaître dans les CSV.

Reconstruire l'archive si elle est diffusée :

```bash
cd out
rm -f Agribalyse.zip
zip Agribalyse.zip "Agribalyse_Synthese 4.0.csv" "Agribalyse_Detail etape 4.0.csv" "Agribalyse_Detail ingredient 4.0.csv"
```

## Étape 2 — Créer le parent et importer les fragments

### Configuration du script

En haut de `createMetaFragments.js` :

| Constante | Rôle |
|---|---|
| `OWNER` | `null` = compte actif au moment de l'exécution. Pour forcer le département de test de l'ADEME : `{ type: 'organization', id: 'g1pKfMqaE', name: 'ADEME', department: 'departement-tests-fabrique', departmentName: 'Département Tests Fabrique' }`. |
| `PARENT_ID` | `null` = création d'un nouveau parent. Renseigner l'id d'un parent existant pour reprendre un import interrompu. |
| `META` | Toutes les métadonnées du parent : titre, résumé, description, image, couverture spatiale et temporelle, fréquence, date de modification de la source, producteur, provenance, licence, mots-clés, termes de recherche, thématiques. |
| `FRAGMENTS` | Correspondance entre les 3 noms de fichiers, les titres et les résumés/descriptions des fragments. Les regex attendent exactement les noms générés par `generateCSV.js`. |

Valeurs à vérifier avant le premier passage :

- `META.temporal.start` (`2010-01-01`) est **indicatif** ; l'ajuster à la période de référence
  officielle si elle diffère.
- `META.frequency` (`biennial`) et `META.license` reprennent les métadonnées AGRIBALYSE 3.
- `META.topics` reprend la thématique « Agriculture, alimentation, forêt, bioéconomie » de
  l'organisation ADEME (id `2wn-uc69sxs8gr0k7gh75uhd`). Si le compte cible n'est pas l'ADEME,
  adapter ou retirer cette entrée.
- `META.image` pointe vers `https://agribalyse.ademe.fr/logo192.png`.

### Exécution

1. Ouvrir le back-office data.ademe.fr, connecté, sur le compte cible.
2. F12 → Console → coller le contenu de `createMetaFragments.js` → Entrée.
3. Cliquer sur le bouton bleu « Sélectionner les 3 CSV AGRIBALYSE 4 ».
4. Choisir les 3 fichiers dans `out/`.
5. Confirmer la création du parent.
6. Suivre les logs : le script importe les 3 fragments, attend leur finalisation et affiche
   les URLs du parent et des fragments.

### Ce que fait le script (API)

| Appel | Usage |
|---|---|
| `POST /data-fair/api/v1/datasets` (JSON) | Crée le parent : `{ ...META, isMetaOnly: true, owner? }`. |
| `GET /data-fair/api/v1/datasets?partOf=dataset:{parentId}&size=100&select=id,title,status` | Liste les fragments déjà présents (reprise sans doublon). |
| `POST /data-fair/api/v1/datasets` (multipart) | Crée chaque fragment : champ `dataset` = fichier CSV, champ `body` = JSON `{ title, summary, description, partOf: { type: 'dataset', id: parentId }, owner: parent.owner }`. |
| `GET /data-fair/api/v1/datasets/{id}?select=id,title,status,errorStatus,count,finalizedAt` | Attend la fin de l'import (statut `finalized` ou `error`). |

Notes :

- Aucun `draft=true` n'est utilisé : le fichier est importé directement.
- Le parent est créé dans le compte actif, sauf si `OWNER` est renseigné.
- Les fragments reprennent l'`owner` du parent : c'est obligatoire pour que la validation
  `partOf` passe (même organisation, même département).
- Les permissions des fragments sont dérivées de celles du parent ; il n'y a pas de réglage
  d'ACL séparé sur les fragments.
- Les fragments ne portent que titre, résumé et description : data-fair masque les autres
  métadonnées sur un fragment. Tout le reste est sur le parent.

### Reprise après échec

Mettre `PARENT_ID` avec l'id du parent déjà créé, puis relancer le script. Les fragments déjà
présents (même titre) sont ignorés. Si un fragment est en erreur, le supprimer dans l'interface
puis relancer.

## Étape 3 — Vérifications après import

- Le parent est bien de type « métadonnées seules » et toutes ses métadonnées sont remplies
  (onglet Métadonnées).
- Les 3 fragments apparaissent sur la page du parent, avec les bons titres et les bons volumes
  (2452 / 2452 / 6443 lignes avec le fichier du 25/11/2026).
- Les schémas des fragments sont 28 / 102 / 23 colonnes.
- La colonne `DQR` est typée `number` (valeurs décimales de la source).
- Le parent n'est pas encore publié : le publier sur le portail/catalogue si nécessaire. Les
  fragments suivent le parent et ne se publient pas individuellement.

## Mettre à jour le fichier d'un fragment existant

Régénérer les CSV (étape 1), puis remplacer le fichier des fragments sans recréer le parent ni
les jeux. Les ids et slugs ne changent pas ; seules les données, le schéma et `dataUpdatedAt`
évoluent.

```bash
curl -X POST "https://<hôte>/data-fair/api/v1/datasets/<fragmentId>?draft=always" \
  -F "file=@out/Agribalyse_Synthese 4.0.csv;type=text/csv"
```

- `draft=always` valide automatiquement même si le schéma change (colonne ajoutée ou retirée) ;
  la permission `writeDescriptionBreaking` est nécessaire.
- Faire les 3 appels **séquentiellement** et attendre `status === 'finalized'`
  (`GET /datasets/<fragmentId>?select=status,count,file,schema`) avant le suivant.
- Vérifier ensuite : `count` inchangé, `file.md5` égal au md5 local, schéma attendu
  (28 / 102 / 23 colonnes) et en-tête du fichier stocké via `GET /datasets/<id>/raw`.

## Points d'attention

- **DQR entier vs décimal** : le fichier final contient des DQR décimales (ex. `1.7455…`),
  alors que l'ancien schéma publié déclarait `DQR` en `integer` (valeurs `5`). À l'import dans
  un nouveau fragment, data-fair inférera `number`. Si l'on réimporte dans un jeu existant
  dont le schéma est encore `integer`, passer le champ en `number` avant l'import pour éviter
  une troncature.
- **Espaces insécables** : les en-têtes de la source contiennent une espace insécable avant le
  « : » de « santé humaine : substances… ». data-fair normalise la clé ; aucune action.
- **Compte actif** : vérifier la ligne « Propriétaire » affichée par le script. Si le compte
  actif n'est pas l'organisation ADEME, le parent sera créé dans le compte personnel.
- **Publication** : le script ne publie pas le parent. La mise en ligne sur data.ademe.fr se
  fait ensuite dans l'interface.
- **Version de l'API** : `partOf` dépend de la version de data-fair. Si l'instance ne le
  supporte pas, le `POST` du parent ou des fragments échouera ; vérifier le schéma `datasetPost`
  de l'API avant de conclure.

## Historique

- 2026-12-02 : retrait du score unique EF (total et par étape) des 3 CSV ; schémas passés à
  28 / 102 / 23 colonnes. Fragments mis à jour en place via
  `POST /datasets/{id}?draft=always` sur le département de test (NHI), et résumés/descriptions
  passés à « 16 indicateurs d'impact EF 3.1 ».
- 2026-12-01 : rédaction de la note et ajout du script, en attente de validation client. Le
  script a été validé sur un mock des appels API ; le premier passage réel est à faire sur le
  département de test.
