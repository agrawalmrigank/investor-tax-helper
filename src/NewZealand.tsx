import { useState } from 'react'
import {
  calculateNewZealand,
  type NzAnswer,
  type TypedAnswers,
  type TypedPrices,
} from './countries/new-zealand/calculate'
import { demoNz, demoNzPrices } from './demo'
import { FileBox } from './FileBox'
import { NzResult } from './NzResult'

// Only this year for now. Its 50,000 limit is certain. A 2026 bill may change
// the limit for the year after.
const TAX_YEAR = 2026

export function NewZealand() {
  const [file, setFile] = useState('')
  const [income, setIncome] = useState('')
  const [prices, setPrices] = useState<TypedAnswers>({})

  let answer: NzAnswer | undefined
  let problem = ''
  if (file) {
    try {
      answer = calculateNewZealand(file, TAX_YEAR, Math.max(0, Number(income)), prices)
    } catch (error) {
      problem = error instanceof Error ? error.message : 'Something went wrong'
    }
  }

  const setPrice = (symbol: string, field: keyof TypedPrices, value: string) =>
    setPrices((old) => {
      const before = old[symbol] ?? { start: '', end: '' }
      return { ...old, [symbol]: { ...before, [field]: value } }
    })

  return (
    <>
      <p>
        Own shares outside New Zealand? See if the Foreign Investment Fund (FIF) rules apply, and
        what you owe
      </p>

      <section className="card">
        <h2>1. Add your files</h2>
        <FileBox label="IBKR" several loaded={!!file} onText={setFile} />
        <p className="note">
          Your files must show every purchase of shares you still had on 1 April {TAX_YEAR - 1},
          even the old ones. One file for each year? Choose them all together: hold Cmd (Mac) or
          Ctrl (Windows) while you click them.
        </p>
        <button
          onClick={() => {
            setFile(demoNz)
            setIncome('60000')
            setPrices(demoNzPrices)
          }}
        >
          Try it with a made-up file
        </button>
      </section>

      <section className="card">
        <h2>2. About you</h2>
        <p className="small">
          Tax year {TAX_YEAR}: 1 April {TAX_YEAR - 1} to 31 March {TAX_YEAR}
        </p>
        <label>
          Your other income before tax, such as salary (NZ$)
          <input
            type="number"
            min="0"
            step="any"
            placeholder="0"
            value={income}
            onChange={(event) => setIncome(event.target.value)}
          />
        </label>
        {file && income === '' && (
          <p className="note">
            Add your other income, or type 0 if you had none. Your tax rate depends on it, so the
            result may be too low without it.
          </p>
        )}
      </section>

      {answer && answer.questions.length > 0 && (
        <section className="card">
          <h2>3. Your share prices</h2>
          <p className="small">
            Your shares cost more than NZ$50,000, so the FIF rules need their prices when the year
            began and ended. Use the closing price of one share. If it
            had a split, use the adjusted price, which is what most websites show.
          </p>
          {answer.questions.map(({ symbol, currency, start, end }) => {
            const fields: [keyof TypedPrices, string][] = []
            if (start) fields.push(['start', '31 March ' + (TAX_YEAR - 1)])
            if (end) fields.push(['end', '31 March ' + TAX_YEAR])
            return (
              <div className="etf" key={symbol}>
                <h3>{symbol}</h3>
                <div className="row">
                  {fields.map(([field, label]) => (
                    <label key={field}>
                      {label} ({currency})
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={prices[symbol]?.[field] ?? ''}
                        onChange={(event) => setPrice(symbol, field, event.target.value)}
                      />
                    </label>
                  ))}
                </div>
              </div>
            )
          })}
          {!answer.result && <p className="note">Fill in the prices to see your result.</p>}
        </section>
      )}

      {problem && <p className="problem">{problem}</p>}
      {answer?.result && <NzResult year={TAX_YEAR} result={answer.result} />}
    </>
  )
}
