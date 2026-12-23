import Decimal from 'decimal.js'
import rates from '../../data/nzd-rates.json'

// Inland Revenue's mid-month rates: how much foreign money one New Zealand
// dollar buys. It accepts the mid-month rate for any day in that month.
const RATES: Record<string, Record<string, number>> = rates

export function toNzd(amount: Decimal.Value, currency: string, date: string): Decimal {
  if (currency === 'NZD') return new Decimal(amount)
  if (RATES[currency] === undefined) throw new Error('Currency not supported yet: ' + currency)

  // '2025-04-28' becomes '2025-04'.
  const month = date.slice(0, 7)
  const rate = RATES[currency][month]
  if (rate === undefined) throw new Error('No Inland Revenue rate for ' + month)
    return new Decimal(amount).dividedBy(rate)
}
