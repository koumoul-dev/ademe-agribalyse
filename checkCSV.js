const fs = require('fs-extra')
const path = require('path')
const parse = require('csv-parse/lib/sync')

const expected = {
  'Agribalyse_Synthese 4.0.csv': {
    cols: 28,
    first: 'Code AGB',
    contains: ["Matériau d'emballage", 'Épuisement des ressources minéraux'],
    absent: ['Score unique EF', 'Changement climatique - Biogenic', 'Changement climatique - Fossil', 'Changement climatique - Land use and Land use change'],
    last: 'Épuisement des ressources minéraux',
    minRows: 2000
  },
  'Agribalyse_Detail etape 4.0.csv': {
    cols: 102,
    first: 'Code AGB',
    contains: ['Changement climatique - Consommation', 'Épuisement des ressources minéraux - Consommation'],
    absent: ['Score unique EF', 'Total', 'DQR', 'Biogenic', 'Fossil', 'Land use'],
    last: 'Épuisement des ressources minéraux - Consommation',
    minRows: 2000
  },
  'Agribalyse_Detail ingredient 4.0.csv': {
    cols: 23,
    first: 'Ciqual  AGB',
    contains: ['Ingredients', 'Épuisement des ressources minéraux'],
    absent: ['Score unique EF', 'Biogenic', 'Fossil', 'Land use'],
    last: 'Épuisement des ressources minéraux',
    minRows: 5000
  }
}

Object.keys(expected).forEach(file => {
  const exp = expected[file]
  const rows = parse(fs.readFileSync(path.join(__dirname, 'out', file)), { delimiter: ',' })
  const headers = rows[0]
  const errors = []
  if (headers.length !== exp.cols) errors.push(headers.length + ' colonnes au lieu de ' + exp.cols)
  if (headers[0] !== exp.first) errors.push('première colonne "' + headers[0] + '" au lieu de "' + exp.first + '"')
  if (headers[headers.length - 1] !== exp.last) errors.push('dernière colonne "' + headers[headers.length - 1] + '" au lieu de "' + exp.last + '"')
  exp.contains.forEach(c => { if (!headers.includes(c)) errors.push('colonne manquante "' + c + '"') })
  exp.absent.forEach(c => { if (headers.some(h => h.includes(c))) errors.push('colonne inattendue "' + c + '"') })
  const lines = rows.slice(1).filter(r => r.length > 1)
  if (lines.length < exp.minRows) errors.push(lines.length + ' lignes de données au lieu de >= ' + exp.minRows)
  if (errors.length) {
    console.error('KO ' + file + ' : ' + errors.join(', '))
    process.exitCode = 1
  } else {
    console.log('OK ' + file + ' : ' + headers.length + ' colonnes, ' + lines.length + ' lignes')
  }
})
