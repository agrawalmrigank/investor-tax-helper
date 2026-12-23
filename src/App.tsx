import { useState } from 'react'
import { calculate, type Files } from './calculate'
import type { GermanSettings } from './countries/germany/tax'
import type { GermanYear } from './countries/germany/year'
import ibkrSample from './importers/sample-ibkr.csv?raw'
import tradeRepublicSample from './importers/sample-trade-republic.csv?raw'

const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })

function FileBox(props: { label: string; loaded: boolean; onText: (text: string) => void }) {
  return (
    <label className="file">
      <strong>{props.label}</strong>
      <span>{props.loaded ? '✓ File added' : 'Choose a CSV file'}</span>
      <input
        type="file"
        accept=".csv"
        onChange={async (event) => {
          const file = event.target.files?.[0]
          if (file) props.onText(await file.text())
        }}
      />
    </label>
  )
}

function Result({ result }: { result: GermanYear }) {
  const etfs = result.etfSales + result.etfPayouts + result.etfYearlyAmount
  const rows: [string, number][] = [
    ['Gains from shares', result.shareGains],
    ['Losses from shares', -result.shareLosses],
    ['Dividends', result.dividends],
    ['Interest', result.interest],
    ['ETFs, after the tax-free part', etfs],
    ['Tax-free allowance used', -result.tax.allowanceUsed],
    ['German tax for the year', result.tax.total],
    ['German tax already taken', -result.germanTaxWithheld],
  ]

  let headline = 'Nothing left to pay'
  if (result.leftToPay > 0) headline = 'Left to pay: ' + euros.format(result.leftToPay)
  if (result.leftToPay < 0) headline = 'You could get back ' + euros.format(-result.leftToPay)

  return (
    <section className="card">
      <h2>{headline}</h2>
      <table>
        <tbody>
          {rows
            .filter(([, amount]) => amount !== 0)
            .map(([label, amount]) => (
              <tr key={label}>
                <td>{label}</td>
                <td>{euros.format(amount)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </section>
  )
}

export default function App() {
  const [files, setFiles] = useState<Files>({})
  const [year, setYear] = useState(2026)
  const [filing, setFiling] = useState<GermanSettings['filing']>('single')
  const [churchRate, setChurchRate] = useState<GermanSettings['churchRate']>(0)

  // This runs again every time a file or an answer changes.
  let result: GermanYear | undefined
  let problem = ''
  if (files.ibkr || files.tradeRepublic) {
    try {
      result = calculate(files, year, { filing, churchRate })
    } catch (error) {
      problem = error instanceof Error ? error.message : 'Something went wrong'
    }
  }

  return (
    <main>
      <h1>Investor Tax Helper</h1>
      <p>Two brokers, one German tax result. See what you owe, or what you could get back</p>
      <p className="small">Your files stay on your computer. Nothing is uploaded.</p>

      <section className="card">
        <h2>1. Add your files</h2>
        <div className="row">
          <FileBox
            label="IBKR"
            loaded={!!files.ibkr}
            onText={(ibkr) => setFiles((old) => ({ ...old, ibkr }))}
          />
          <FileBox
            label="Trade Republic"
            loaded={!!files.tradeRepublic}
            onText={(tradeRepublic) => setFiles((old) => ({ ...old, tradeRepublic }))}
          />
        </div>
        <button onClick={() => setFiles({ ibkr: ibkrSample, tradeRepublic: tradeRepublicSample })}>
          Try it with made-up files
        </button>
      </section>

      <section className="card">
        <h2>2. About you</h2>
        <div className="row">
          <label>
            Tax year
            <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
              <option value={2026}>2026</option>
              <option value={2025}>2025</option>
            </select>
          </label>
          <label>
            Filing
            <select
              value={filing}
              onChange={(event) => setFiling(event.target.value as GermanSettings['filing'])}
            >
              <option value="single">On my own</option>
              <option value="joint">As a couple</option>
            </select>
          </label>
          <label>
            Church tax
            <select
              value={churchRate}
              onChange={(event) =>
                setChurchRate(Number(event.target.value) as GermanSettings['churchRate'])
              }
            >
              <option value={0}>None</option>
              <option value={0.08}>8% (Bavaria, Baden-Württemberg)</option>
              <option value={0.09}>9% (other states)</option>
            </select>
          </label>
        </div>
      </section>

      {problem && <p className="problem">{problem}</p>}
      {result && <Result result={result} />}

      <p className="small">
        Beta: not yet tested on real accounts. This is an estimate, not tax advice.
      </p>
    </main>
  )
}
