import type { FormLine } from './countries/germany/form'
import { FORM_YEAR } from './countries/germany/form'
import type { GermanYear } from './countries/germany/year'
import { download, toCsv } from './download'

const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })

export function Result(props: {
  year: number
  result: GermanYear
  lines: FormLine[]
  notes: string[]
  earlierLosses: number
}) {
  const { year, result, lines, notes } = props
  const etfs = result.etfSales + result.etfPayouts + result.etfYearlyAmount
  const all: [string, number][] = [
    ['Gains from shares', result.shareGains],
    ['Losses from shares', -result.shareLosses],
    ['Dividends', result.dividends],
    ['Interest', result.interest],
    ['ETFs, after the tax-free part', Math.round(etfs * 100) / 100],
    ['Losses from earlier years', -props.earlierLosses],
    ['Tax-free allowance used', -result.tax.allowanceUsed],
    ['Taxed amount', result.tax.taxable],
    ['Foreign tax counted', -result.tax.foreignTaxUsed],
    ['German tax for the year', result.tax.total],
    ['German tax already taken', -result.germanTaxWithheld],
    ['Share losses to use in a later year', result.shareLossToCarry],
    ['Other losses to use in a later year', result.otherLossToCarry],
  ]
  const rows = all.filter(([, amount]) => amount !== 0)

  let headline = 'Nothing left to pay'
  if (result.leftToPay > 0) headline = 'Left to pay: ' + euros.format(result.leftToPay)
  if (result.leftToPay < 0) headline = 'You could get back ' + euros.format(-result.leftToPay)

  const save = () =>
    download(
      'german-tax-' + year + '.csv',
      toCsv([
        ['Item', 'Euros'],
        ...rows,
        ['Left to pay (minus means money back)', result.leftToPay],
        [],
        ['Form (' + FORM_YEAR + ' line numbers)', 'Line', 'What it is', 'Euros'],
        ...lines.map((item) => [item.form, item.line, item.label, item.amount]),
      ]),
    )

  return (
    <>
      <section className="card result">
        <h2>{headline}</h2>
        <table>
          <tbody>
            {rows.map(([label, amount]) => (
              <tr key={label}>
                <td>{label}</td>
                <td>{euros.format(amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={save}>Download as CSV</button>
      </section>

      <section className="card">
        <h2>For your tax form</h2>
        {lines.length > 0 && (
          <>
            <p className="small">
              These lines are for your IBKR account. The numbers match the {FORM_YEAR} forms, and
              some lines can move from year to year, so check them against your own form.
            </p>
            <table>
              <tbody>
                {lines.map((item) => (
                  <tr key={item.form + item.line}>
                    <td>
                      {item.form}, line {item.line}
                      <br />
                      <span className="small">{item.label}</span>
                    </td>
                    <td>{euros.format(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {notes.map((note) => (
          <p className="note" key={note}>
            {note}
          </p>
        ))}
        {lines.length === 0 && notes.length === 0 && <p>Nothing to fill in for this year.</p>}
      </section>
    </>
  )
}
