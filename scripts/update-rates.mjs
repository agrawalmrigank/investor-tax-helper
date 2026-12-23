// Downloads the European Central Bank's daily dollar rates.
import { writeFileSync } from 'node:fs'

const url =
  'https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?startPeriod=2010-01-01&format=csvdata&detail=dataonly'

const response = await fetch(url)
if (!response.ok) throw new Error('Download failed: ' + response.status)

const [header, ...lines] = (await response.text()).trim().split(/\r?\n/)
const columns = header.split(',')
const dateColumn = columns.indexOf('TIME_PERIOD')
const rateColumn = columns.indexOf('OBS_VALUE')
if (dateColumn === -1 || rateColumn === -1) throw new Error('Unexpected file layout')

const rates = {}
for (const line of lines) {
  const cells = line.split(',')
  const rate = Number(cells[rateColumn])
  if (rate > 0) rates[cells[dateColumn]] = rate
}

const dates = Object.keys(rates)
if (dates.length < 1000) throw new Error('Too few rates: ' + dates.length)

writeFileSync('src/data/usd-rates.json', JSON.stringify(rates, null, 1) + '\n')
console.log('Saved ' + dates.length + ' rates, up to ' + dates.at(-1))
