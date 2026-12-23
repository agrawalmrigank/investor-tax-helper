import Decimal from 'decimal.js'

export type NzTax = { tax: number; foreignTaxUsed: number; leftToPay: number }

// New Zealand's income tax steps since 1 April 2025. Each rate applies only to
// the part of your income inside that step.
const STEPS = [
  { upTo: 15600, rate: 0.105 },
  { upTo: 53500, rate: 0.175 },
  { upTo: 78100, rate: 0.3 },
  { upTo: 180000, rate: 0.33 },
  { upTo: Infinity, rate: 0.39 },
]

// The tax on a whole year's income.
export function taxOn(income: Decimal.Value): Decimal {
  let tax = new Decimal(0)
  let from = 0
  for (const step of STEPS) {
    const inStep = Decimal.min(income, step.upTo).minus(from)
    if (inStep.lessThanOrEqualTo(0)) break
    tax = tax.plus(inStep.times(step.rate))
    from = step.upTo
  }
  return tax
}

// The extra tax because of your investments, on top of your other income, such
// as a salary.
export function investmentTax(
  investmentIncome: Decimal.Value,
  otherIncome: Decimal.Value,
  foreignTax: Decimal.Value,
): NzTax {
  const tax = taxOn(new Decimal(otherIncome).plus(investmentIncome)).minus(taxOn(otherIncome))
  // Tax already paid abroad counts, but never more than the New Zealand tax.
  const foreignTaxUsed = Decimal.min(foreignTax, tax)
  return {
    tax: tax.toDecimalPlaces(2).toNumber(),
    foreignTaxUsed: foreignTaxUsed.toDecimalPlaces(2).toNumber(),
        leftToPay: tax.minus(foreignTaxUsed).toDecimalPlaces(2).toNumber(),
  }
}
