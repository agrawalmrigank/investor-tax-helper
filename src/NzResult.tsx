import type { NewZealandYear } from './countries/new-zealand/year'
import { download, toCsv } from './download'

const number = new Intl.NumberFormat('en-NZ', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const dollars = (amount: number) => (amount < 0 ? '−' : '') + 'NZ$' + number.format(Math.abs(amount))

export function NzResult(props: { year: number; result: NewZealandYear }) {
  const { year, result } = props
  const { fif } = result

  const rows: [string, number][] = [['Most your shares cost at one time', result.highestCost]]
  if (fif) {
    rows.push(
      ['Income by Fair Dividend Rate', fif.fairDividendRate],
      ['Income by Comparative Value', fif.comparativeValue],
    )
  }
  rows.push(
    [fif ? 'Taxed income from shares (the lower one)' : 'Taxed dividends', result.shareIncome],
    ['Interest', result.interest],
    ['New Zealand tax on this income', result.tax],
    ['Foreign tax counted', -result.foreignTaxUsed],
  )

  const headline =
    result.leftToPay > 0 ? 'Left to pay: ' + dollars(result.leftToPay) : 'Nothing left to pay'

  const save = () =>
    download(
      'new-zealand-tax-' + year + '.csv',
      toCsv([
        ['Item', 'New Zealand dollars'],
        ...rows,
        ['Left to pay', result.leftToPay],
        ...(fif ? [['Method used', fif.method]] : []),
      ]),
    )

  return (
    <section className="card result">
      <h2>{headline}</h2>
      <p>
        {fif
          ? 'The FIF rules apply, because your shares cost more than NZ$50,000. ' +
            fif.method +
            ' gives the lower income, so it is used here.'
          : 'The FIF rules don’t apply, because your shares never cost more than NZ$50,000.'}
      </p>
      <table>
        <tbody>
          {rows.map(([label, amount]) => (
            <tr key={label}>
              <td>{label}</td>
              <td>{dollars(amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button onClick={save}>Download as CSV</button>

      {!fif && (
        <p className="note">
          Gains from sales are not included. They can be taxed if you bought the shares to sell
          them.
        </p>
      )}
      <details>
        <summary>What this result assumes</summary>
        <ul>
          <li>All your foreign shares are in the IBKR files you added.</li>
          <li>None of them are Australian shares that are outside the FIF rules.</li>
          <li>You are not a new migrant with a temporary tax exemption on foreign income.</li>
          <li>When you sell some of your shares, the oldest ones go first.</li>
          <li>Foreign tax counts up to 15% of each company’s dividends.</li>
        </ul>
      </details>
    </section>
  )
}
