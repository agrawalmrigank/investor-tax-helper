import Decimal from 'decimal.js'

export type GermanSettings = {
  filing: 'single' | 'joint'
  // 0 for no church tax, 0.08 in Bavaria and Baden-Württemberg, 0.09 elsewhere.
  churchRate: 0 | 0.08 | 0.09
}

export type GermanTax = {
  allowanceUsed: number
  taxable: number
  foreignTaxUsed: number
  flatTax: number
  solidarity: number
  churchTax: number
  total: number
}

const ALLOWANCE = { single: 1000, joint: 2000 }
const SOLIDARITY_RATE = 0.055

export function germanTax(
  income: Decimal.Value,
  settings: GermanSettings,
  foreignTax: Decimal.Value = 0,
): GermanTax {
  const profit = Decimal.max(income, 0)
  const allowanceUsed = Decimal.min(profit, ALLOWANCE[settings.filing])
  const taxable = profit.minus(allowanceUsed)

  // Foreign tax can bring the German tax down to zero, but not below it.
  const foreignTaxUsed = Decimal.min(Decimal.max(foreignTax, 0), taxable.dividedBy(4))

  // The formula from the law: (income - 4 x foreign tax) / (4 + church rate).
  // With no church tax, this is 25% of the income, minus the foreign tax.
  const flatTax = taxable
    .minus(foreignTaxUsed.times(4))
    .dividedBy(new Decimal(4).plus(settings.churchRate))
    .toDecimalPlaces(2)
  const solidarity = flatTax.times(SOLIDARITY_RATE).toDecimalPlaces(2, Decimal.ROUND_DOWN)
  const churchTax = flatTax.times(settings.churchRate).toDecimalPlaces(2, Decimal.ROUND_DOWN)

  return {
    allowanceUsed: allowanceUsed.toDecimalPlaces(2).toNumber(),
    taxable: taxable.toDecimalPlaces(2).toNumber(),
    foreignTaxUsed: foreignTaxUsed.toDecimalPlaces(2).toNumber(),
    flatTax: flatTax.toNumber(),
    solidarity: solidarity.toNumber(),
    churchTax: churchTax.toNumber(),
    total: flatTax.plus(solidarity).plus(churchTax).toNumber(),
  }
}
