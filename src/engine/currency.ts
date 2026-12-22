import Decimal from 'decimal.js'

export function toEur(amount: number, rate: number): Decimal {
  return new Decimal(amount).dividedBy(rate)
}
