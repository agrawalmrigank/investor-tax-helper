import { useState } from 'react'
import { calculate, type Answer, type EtfAnswers, type Files } from './calculate'
import type { GermanSettings } from './countries/germany/tax'
import { demoEtfs, demoFiles } from './demo'
import { EtfDetails } from './EtfDetails'
import { FileBox } from './FileBox'
import { Result } from './Result'

export function Germany() {
  const [files, setFiles] = useState<Files>({})
  const [year, setYear] = useState(2026)
  const [filing, setFiling] = useState<GermanSettings['filing']>('single')
  const [churchRate, setChurchRate] = useState<GermanSettings['churchRate']>(0)
  const [shareLoss, setShareLoss] = useState('')
  const [otherLoss, setOtherLoss] = useState('')
  const [etfAnswers, setEtfAnswers] = useState<EtfAnswers>({})

  // This runs again every time a file or an answer changes.
  const before = {
    shareLoss: Math.max(0, Number(shareLoss)),
    otherLoss: Math.max(0, Number(otherLoss)),
  }
  let answer: Answer | undefined
  let problem = ''
  if (files.ibkr || files.tradeRepublic) {
    try {
      answer = calculate(files, year, { filing, churchRate }, etfAnswers, before)
    } catch (error) {
      problem = error instanceof Error ? error.message : 'Something went wrong'
    }
  }

  return (
    <>
      <p>Two brokers, one German tax result. See what you owe, or what you could get back</p>

      <section className="card">
        <h2>1. Add your files</h2>
        <div className="row">
          <FileBox
            label="IBKR"
            several
            loaded={!!files.ibkr}
            onText={(ibkr) => setFiles((old) => ({ ...old, ibkr }))}
          />
          <FileBox
            label="Trade Republic"
            loaded={!!files.tradeRepublic}
            onText={(tradeRepublic) => setFiles((old) => ({ ...old, tradeRepublic }))}
          />
        </div>
        <p className="small">
          One IBKR file for each year? Choose them all together: hold Cmd (Mac) or Ctrl (Windows)
          while you click them.
        </p>
        <button
          onClick={() => {
            setFiles(demoFiles)
            setEtfAnswers(demoEtfs)
          }}
        >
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
        <details>
          <summary>I have losses from earlier years</summary>
          <div className="row">
            <label>
              From shares (€)
              <input
                type="number"
                min="0"
                step="any"
                value={shareLoss}
                onChange={(event) => setShareLoss(event.target.value)}
              />
            </label>
            <label>
              Other losses (€)
              <input
                type="number"
                min="0"
                step="any"
                value={otherLoss}
                onChange={(event) => setOtherLoss(event.target.value)}
              />
            </label>
          </div>
        </details>
      </section>

      {answer && answer.etfs.length > 0 && (
        <section className="card">
          <h2>3. Your ETFs</h2>
          <p className="small">
            The yearly ETF tax needs prices that aren’t in your files. You can find them on your
            ETF’s website. Use euros for one unit, adjusted for any split.
          </p>
          {answer.etfs.map((etf) => (
            <EtfDetails
              key={etf.symbol}
              etf={etf}
              answer={etfAnswers[etf.symbol]}
              onChange={(changed) => setEtfAnswers((old) => ({ ...old, [etf.symbol]: changed }))}
            />
          ))}
          {!answer.result && <p className="note">Fill in the ETF prices to see your result.</p>}
        </section>
      )}

      {problem && <p className="problem">{problem}</p>}
      {answer?.result && (
        <Result
          year={year}
          result={answer.result}
          lines={answer.lines}
          notes={answer.notes}
          earlierLosses={before.shareLoss + before.otherLoss}
        />
      )}
    </>
  )
}
