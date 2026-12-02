const XLSX = require('xlsx')
const path = require('path')
const fs = require('fs-extra')
const parse = require('csv-parse/lib/sync')
const stringify = require('csv-stringify/lib/sync')

const fileName = 'Copie de Tableur produits alimentaires AGB40_VFpourLaurent.xlsx'

// AGRIBALYSE 4 ne publie pas le score unique EF (total ni par etape)
const dropEFScore = csv => {
  const rows = parse(csv)
  const keep = rows[0].map((h, i) => h.startsWith('Score unique EF') ? -1 : i).filter(i => i !== -1)
  return stringify(rows.map(row => keep.map(i => row[i])))
}

fs.ensureDirSync(path.join(__dirname, 'out'))

const workbook = XLSX.readFile(path.join(__dirname, 'in', fileName))

console.log('generating synthesis CSV')
const synthesisSheet = 'Synthese 4.0'
const synthesisWS = workbook.Sheets[synthesisSheet]
let csvToks = XLSX.utils.sheet_to_csv(synthesisWS, {FS:';', rawNumbers: true}).replace(/\r\n/g, ' ').split('\n')
const synthesisHeaders = stringify([parse(csvToks[2], {delimiter: ';'})[0].slice(0,12).map(d => d.split(' (')[0])]).split(' - ')[0]+','+ stringify([parse(csvToks[1], {delimiter: ';'})[0].slice(12).map(d => d.replace(' 3.1', ''))])
const synthesisCsvString = synthesisHeaders+stringify(parse(csvToks.slice(3).filter(l => l.split(';')[0].length > 0).join('\n'), {delimiter: ';'}))
fs.writeFileSync(path.join(__dirname, 'out','Agribalyse_' + synthesisSheet + '.csv'), dropEFScore(synthesisCsvString))

console.log('generating steps details CSV')
const stepsSheet = 'Detail etape 4.0'
const stepsWS = workbook.Sheets[stepsSheet]
csvToks = XLSX.utils.sheet_to_csv(stepsWS, {FS:';', rawNumbers: true}).replace(/\r\n/g, ' ').split('\n')
const stepsCategories = parse(csvToks[0], {delimiter: ';'})[0].filter(f => f.length).slice(1).map(f => f.split(' 3.1')[0])
const stepsHeaders = csvToks[2].split(';').map((f,i) => i <= 7 ? f : stepsCategories[Math.floor((i-8)/7)] + ' - ' + f)
const excludes = [6, 7]
stepsHeaders.forEach((f, i) => {if(f.split(' - ').pop() === 'Total') excludes.push(i)})
const stepsCols = stepsHeaders.filter((s, i) => !excludes.includes(i)).length
const stepsCsvStringHeader = stringify([stepsHeaders.filter((s, i) => !excludes.includes(i))])
const stepsCsvStringBody = stringify(csvToks.slice(3).map(l => l.split(';').filter((s, i) => !excludes.includes(i)).map(s => s !== '-' ? s : '')).filter(l => l.length === stepsCols && l[0].length > 0))
const stepsCsvString = stepsCsvStringHeader + stepsCsvStringBody
fs.writeFileSync(path.join(__dirname, 'out','Agribalyse_' + stepsSheet + '.csv'), dropEFScore(stepsCsvString))

console.log('generating ingredients details CSV')
const ingredientsSheet = 'Detail ingredient 4.0'
const ingredientsWS = workbook.Sheets[ingredientsSheet]
const sheetCsv = XLSX.utils.sheet_to_csv(ingredientsWS, {FS:';', rawNumbers: true})
csvToks = sheetCsv.replace(/\r\n/g, ' ').split('\n').slice(1)
const ingredientsCategories = parse(csvToks[0], {delimiter: ';'})[0].slice(10).filter(f => f.length).map(f => f.split(' 3.1')[0])
const ingredientsHeaders = [].concat(parse(csvToks[1], {delimiter: ';'})[0].slice(0,10), ingredientsCategories)
const ingredientsCols = 10 + ingredientsCategories.length
const lines = csvToks.slice(2).map(r => r.split(';').slice(0, ingredientsCols)).filter(line => line.length === ingredientsCols && line[0].length > 0 && line[6] !== 'Total')
const ingredientsCsvString = stringify([ingredientsHeaders.filter((h, i) => i<7 || i > 9)]) + stringify(lines.map(line => line.filter((d, i) => i<7 || i > 9).map(s => s !== '-' ? s : '')))
fs.writeFileSync(path.join(__dirname, 'out','Agribalyse_' + ingredientsSheet + '.csv'), dropEFScore(ingredientsCsvString))
