// Méthodologie et mode d'emploi : voir createMetaFragments.md
// À coller dans la console du back-office data.ademe.fr (connecté).
(async () => {
  // ---------------------------------------------------------------------------
  // Configuration
  // ---------------------------------------------------------------------------
  // À exécuter depuis un onglet data.ademe.fr (connecté), pas depuis un autre site.
  const API = location.origin + '/data-fair/api/v1'

  // null = compte actif au moment de l'exécution.
  // Pour forcer le département de test de l'ADEME :
  // { type: 'organization', id: 'g1pKfMqaE', name: 'ADEME', department: 'departement-tests-fabrique', departmentName: 'Département Tests Fabrique' }
  const OWNER = null

  // Pour reprendre après un échec, mettre ici l'id du jeu meta déjà créé.
  const PARENT_ID = null

  const META = {
    title: 'AGRIBALYSE 4',
    summary: "Base de données de référence sur les impacts environnementaux des produits agricoles et alimentaires consommés en France, selon la méthode ACV EF 3.1.",
    description: `Version : **AGRIBALYSE® v4.0** (décembre 2026)

AGRIBALYSE® est une base de données de référence des indicateurs d'impacts environnementaux des produits agricoles produits en France et des produits alimentaires consommés en France.

Ces données ont vocation à contribuer à la transition environnementale des systèmes agricoles et alimentaires. Elles sont fondées sur la [méthode de l'Analyse du Cycle de Vie (ACV)](https://doc.agribalyse.fr/documentation/les-donnees/methodologie-acv), qui fournit des indicateurs d'impacts environnementaux des produits, incluant toutes les étapes (du champ à l'assiette) et les différents enjeux (climat, eau, air, sol…). Elles sont construites à partir d'un certain nombre d'hypothèses et selon un cadre méthodologique précis.

**Il est nécessaire de [prendre connaissance du "Guide d'utilisateur"](https://doc.agribalyse.fr/documentation/utiliser-agribalyse/precautions-et-conditions-dusage) pour éviter les contre-sens ou des usages inadaptés.**

Plus largement une large [documentation](https://doc.agribalyse.fr/documentation) est disponible et garantit la transparence des travaux. Ces travaux innovants sont évolutifs et des améliorations et mises à jour auront lieu les prochaines années. Toutes les informations et contacts : [www.agribalyse.fr](https://www.agribalyse.fr)

---

Ce jeu de données « métadonnées seules » regroupe les trois fragments de données AGRIBALYSE 4 :

- **AGRIBALYSE 4 - Synthèse** : résultats d'impacts pour 1 kg de produit consommé ;
- **AGRIBALYSE 4 - Détail par étape** : résultats par étape du cycle de vie ;
- **AGRIBALYSE 4 - Détail par ingrédient** : résultats par ingrédient pour les produits à base de recette.`,
    image: 'https://agribalyse.ademe.fr/logo192.png',
    spatial: 'France',
    // Couverture temporelle indicative : à ajuster si la période de référence officielle diffère.
    temporal: { start: '2010-01-01', end: '2026-11-25' },
    frequency: 'biennial',
    modified: '2026-11-25',
    creator: 'ADEME',
    origin: 'https://www.agribalyse.fr',
    license: {
      title: 'Licence Ouverte / Open Licence',
      href: 'https://www.etalab.gouv.fr/licence-ouverte-open-licence'
    },
    keywords: ['Agribalyse', 'ACV', 'analyse du cycle de vie', 'impact environnemental', 'alimentation', 'agriculture'],
    searchTerms: 'AGB, AGB40, Agribalyse 4.0, ACV, analyse du cycle de vie, empreinte environnementale, impacts environnementaux, produits alimentaires, base de données ADEME INRAE',
    topics: [{ id: '2wn-uc69sxs8gr0k7gh75uhd', title: 'Agriculture, alimentation, forêt, bioéconomie' }]
  }

  const FRAGMENTS = [
    {
      match: /Agribalyse_Synthese 4\.0\.csv$/i,
      title: 'AGRIBALYSE 4 - Synthèse',
      summary: "Résultats d'impacts environnementaux pour 1 kg de produit consommé chez le consommateur, pour les 16 indicateurs d'impact EF 3.1.",
      description: "Résultats d'impacts pour 1 kg de produit consommé chez le consommateur, intégrant notamment les pertes aux étapes intermédiaires. Un indicateur par produit : changement climatique, ozone, rayonnements ionisants, ozone photochimique, particules fines, toxicité humaine (cancérogènes et non-cancérogènes), acidification, eutrophisation (eau douce, marine, terrestre), écotoxicité eau douce, utilisation du sol, ressources (eau, énergie, minéraux). Le score unique EF n'est pas diffusé."
    },
    {
      match: /Agribalyse_Detail etape 4\.0\.csv$/i,
      title: 'AGRIBALYSE 4 - Détail par étape',
      summary: "Résultats d'impacts par étape du cycle de vie (agriculture, transformation, emballage, transport, supermarché et distribution, consommation) pour les 16 indicateurs d'impact EF 3.1.",
      description: "Résultats par étape du cycle de vie pour 1 kg de produit consommé chez le consommateur. Les étapes couvertes sont l'agriculture, la transformation, l'emballage, le transport, le supermarché et la distribution, et la consommation. Chaque étape est déclinée pour les 16 indicateurs d'impact EF 3.1. Le score unique EF n'est pas diffusé."
    },
    {
      match: /Agribalyse_Detail ingredient 4\.0\.csv$/i,
      title: 'AGRIBALYSE 4 - Détail par ingrédient',
      summary: "Résultats d'impacts par ingrédient pour les produits à base de recette, pour les 16 indicateurs d'impact EF 3.1.",
      description: "Résultats par ingrédient pour les produits contenant une recette. Pour chaque produit et chaque ingrédient, les impacts sont fournis pour les 16 indicateurs d'impact EF 3.1. Le score unique EF n'est pas diffusé."
    }
  ]

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

  const api = async (path, options = {}) => {
    const res = await fetch(API + path, { credentials: 'include', ...options })
    const text = await res.text()
    let data = null
    try {
      data = text ? JSON.parse(text) : null
    } catch {
      data = text
    }
    if (!res.ok) {
      const detail = typeof data === 'string' ? data : (data?.error || data?.message || JSON.stringify(data))
      throw new Error(`${res.status} ${res.statusText} — ${detail}`)
    }
    return data
  }

  const pickFiles = () => new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.accept = '.csv,text/csv'
    input.style.display = 'none'
    document.body.appendChild(input)

    // Bouton visible : le clic ouvre le sélecteur de fichiers avec un vrai geste utilisateur.
    const button = document.createElement('button')
    button.textContent = 'Sélectionner les 3 CSV AGRIBALYSE 4'
    button.style.cssText = 'position:fixed;top:16px;left:16px;z-index:2147483647;padding:12px 16px;background:#000091;color:#fff;border:0;border-radius:4px;font:600 14px sans-serif;cursor:pointer'
    button.onclick = () => input.click()
    document.body.appendChild(button)

    const cleanup = () => {
      input.remove()
      button.remove()
    }
    input.addEventListener('change', () => {
      const selectedFiles = [...input.files]
      cleanup()
      resolve(selectedFiles)
    })
    input.addEventListener('cancel', () => {
      cleanup()
      reject(new Error('Sélection annulée'))
    })
  })

  const waitFinalized = async id => {
    const deadline = Date.now() + 5 * 60 * 1000
    while (Date.now() < deadline) {
      const ds = await api(`/datasets/${id}?select=id,title,status,errorStatus,count,finalizedAt`)
      if (ds.status === 'finalized') return ds
      if (ds.status === 'error') throw new Error(`Import en erreur (${ds.errorStatus || 'statut inconnu'}) pour ${id}`)
      await sleep(2000)
    }
    throw new Error(`Délai dépassé pour ${id} : vérifie l'état du jeu dans l'interface`)
  }

  // ---------------------------------------------------------------------------
  // 1. Sélection des 3 CSV
  // ---------------------------------------------------------------------------
  console.log('Sélectionne les 3 CSV générés dans out…')
  const files = await pickFiles()
  const selected = FRAGMENTS.map(fragment => {
    const file = files.find(f => fragment.match.test(f.name))
    if (!file) throw new Error(`Fichier manquant : ${fragment.title} (attendu : ${fragment.match})`)
    return { ...fragment, file }
  })
  console.log('Fichiers sélectionnés :', selected.map(f => `${f.file.name} (${(f.file.size / 1024 / 1024).toFixed(1)} Mo)`).join(', '))

  // ---------------------------------------------------------------------------
  // 2. Jeu meta only
  // ---------------------------------------------------------------------------
  let parent
  if (PARENT_ID) {
    parent = await api(`/datasets/${PARENT_ID}`)
    if (!parent.isMetaOnly) throw new Error(`Le jeu ${PARENT_ID} n'est pas un jeu « métadonnées seules »`)
    console.log('Réutilisation du jeu meta :', parent.title, parent.id)
  } else {
    if (!confirm(`Créer le jeu « métadonnées seules » "${META.title}" et y importer ${selected.length} fragments ?`)) return
    parent = await api('/datasets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...META, isMetaOnly: true, ...(OWNER ? { owner: OWNER } : {}) })
    })
    console.log('Jeu meta créé :', parent.title, parent.id)
  }
  console.log('Propriétaire :', parent.owner.name, parent.owner.departmentName || '')

  // ---------------------------------------------------------------------------
  // 3. Import des 3 fragments
  // ---------------------------------------------------------------------------
  const existing = (await api(`/datasets?partOf=dataset:${parent.id}&size=100&select=id,title,status`)).results
  const created = []
  for (const fragment of selected) {
    const already = existing.find(d => d.title === fragment.title)
    if (already) {
      console.log(`Déjà présent, ignoré : ${already.title} (${already.id})`)
      continue
    }
    console.log(`Import de ${fragment.file.name}…`)
    const form = new FormData()
    form.append('dataset', fragment.file)
    form.append('body', JSON.stringify({
      title: fragment.title,
      summary: fragment.summary,
      description: fragment.description,
      partOf: { type: 'dataset', id: parent.id },
      owner: parent.owner
    }))
    const ds = await api('/datasets', { method: 'POST', body: form })
    console.log('  créé :', ds.id, '→ attente de la fin de l’import…')
    const finalized = await waitFinalized(ds.id)
    created.push(finalized)
    console.log(`  OK : ${finalized.title} (${finalized.count} lignes)`)
  }

  // ---------------------------------------------------------------------------
  // 4. Récapitulatif
  // ---------------------------------------------------------------------------
  console.log('%cTerminé', 'color: #2e7d32; font-weight: bold')
  console.log('Jeu meta :', parent.page || `${location.origin}/data-fair/dataset/${parent.id}`)
  for (const ds of created) {
    console.log(`- ${ds.title} : ${ds.count} lignes — ${location.origin}/data-fair/dataset/${ds.id}`)
  }
})().catch(err => {
  console.error('Échec :', err)
  console.error('Astuce : si le jeu meta a bien été créé, renseigne PARENT_ID en haut du script pour reprendre sans le dupliquer.')
})
