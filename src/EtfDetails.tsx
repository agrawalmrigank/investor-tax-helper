import type { EtfAnswer, EtfPrices, EtfQuestion } from './calculate'

const EMPTY: EtfPrices = { start: '', end: '', paidOut: '' }

export function EtfDetails(props: {
  etf: EtfQuestion
  answer?: EtfAnswer
  onChange: (answer: EtfAnswer) => void
}) {
  const { etf } = props
  const answer = props.answer ?? { kind: 'share', years: {} }
  const [broker, name] = etf.symbol.split(':')

  const setPrice = (year: number, field: keyof EtfPrices, value: string) => {
    const prices = { ...EMPTY, ...answer.years[year], [field]: value }
    props.onChange({ ...answer, years: { ...answer.years, [year]: prices } })
  }

  return (
    <div className="etf">
      <h3>
        {name} <span className="small">{broker === 'ibkr' ? 'IBKR' : 'Trade Republic'}</span>
      </h3>
      <label>
        Type of ETF
        <select
          value={answer.kind}
          onChange={(event) =>
            props.onChange({ ...answer, kind: event.target.value as EtfAnswer['kind'] })
          }
        >
          <option value="share">Mostly shares</option>
          <option value="mixed">Mixed, at least 25% shares</option>
          <option value="other">Other, such as bonds</option>
        </select>
      </label>
      {etf.years.map((year) => {
        const prices = { ...EMPTY, ...answer.years[year] }
        const fields: [keyof EtfPrices, string][] = [
          ['start', 'First price of ' + year],
          ['end', 'Last price of ' + year],
          ['paidOut', 'Paid out in ' + year],
        ]
        return (
          <div className="row" key={year}>
            {fields.map(([field, label]) => (
              <label key={field}>
                {label}
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder={field === 'paidOut' ? '0' : '€ for one unit'}
                  value={prices[field]}
                  onChange={(event) => setPrice(year, field, event.target.value)}
                />
              </label>
            ))}
          </div>
        )
      })}
    </div>
  )
}
