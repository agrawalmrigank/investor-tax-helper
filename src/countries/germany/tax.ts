import Decimal from 'decimal.js'

export type GermanSettings = {
  filing: 'single' | 'joint'
  // 0 for no church tax, 0.08 in Bavaria and Baden-Württemberg, 0.09 elsewhere.
  churchRate: 0 | 0.08 | 0.09
}

export type GermanTax = {
  allowanceUsed: number
  taxable: number
  flatTax: number
  solidarity: number
  churchTax: number
  total: number
}

const ALLOWANCE = { single: 1000, joint: 2000 }
const SOLIDARITY_RATE = 0.055

export function germanTax(gain: Decimal.Value, settings: GermanSettings): GermanTax {
  const profit = Decimal.max(gain, 0)
  const allowanceUsed = Decimal.min(profit, ALLOWANCE[settings.filing])
  const taxable = profit.minus(allowanceUsed)

  // Dividing by 4 is the same as 25%. Church tax lowers the flat tax slightly.
  const flatTax = taxable.dividedBy(new Decimal(4).plus(settings.churchRate)).toDecimalPlaces(2)
  const solidarity = flatTax.times(SOLIDARITY_RATE).toDecimalPlaces(2, Decimal.ROUND_DOWN)
  const churchTax = flatTax.times(settings.churchRate).toDecimalPlaces(2, Decimal.ROUND_DOWN)

  return {
    allowanceUsed: allowanceUsed.toDecimalPlaces(2).toNumber(),
    taxable: taxable.toDecimalPlaces(2).toNumber(),
    flatTax: flatTax.toNumber(),
    solidarity: solidarity.toNumber(),
    churchTax: churchTax.toNumber(),
    total: flatTax.plus(solidarity).plus(churchTax).toNumber(),
  }
}
