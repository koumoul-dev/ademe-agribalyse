# AGRIBALYSE 4 — génération des CSV

Génération et publication des trois tables CSV AGRIBALYSE 4 :

- `Agribalyse_Synthese 4.0.csv` : impacts pour 1 kg de produit consommé ;
- `Agribalyse_Detail etape 4.0.csv` : impacts par étape du cycle de vie ;
- `Agribalyse_Detail ingredient 4.0.csv` : impacts par ingrédient des produits à base de recette.

Le score unique EF n'est pas diffusé.

## Régénérer les CSV

Node ≥ 12.

```bash
npm install
node generateCSV.js
node checkCSV.js
```

Les fichiers sont écrits dans `out/`, à partir du tableur déposé dans `in/`.
L'archive de diffusion `out/Agribalyse.zip` se reconstruit depuis ce dossier.

## Publication sur data.ademe.fr

Voir [createMetaFragments.md](createMetaFragments.md) pour la méthodologie et
[createMetaFragments.js](createMetaFragments.js) pour le script de console.
