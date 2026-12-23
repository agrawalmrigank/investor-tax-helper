import Decimal from 'decimal.js'
import { toEur } from '../../engine/currency'
import { rateFor, shareSales } from '../../engine/gains'
import type { Rates } from '../../engine/rates'
import type { BrokerCash, BrokerTrade } from '../../importers/ibkr'
import { germanTax, type GermanSettings, type GermanTax } from './tax'

export type GermanYear = {
  shareGains: number
  shareLosses: number
  shareLossToCarry: number
  dividends: number
  germanTaxWithheld: number
  tax: GermanTax
}

// Most of Germany's tax treaties let you count up to 15% of a dividend.
const FOREIGN_TAX_LIMIT = 0.15

const cents = (value: Decimal) => value.toDecimalPlaces(2).toNumber()

export function germanYear(
  year: number,
  trades: BrokerTrade[],
  cash: BrokerCash[],
  usdRates: Rates,
  settings: GermanSettings,
  shareLossFromBefore: Decimal.Value = 0,
): GermanYear {
  const inYear = (item: { date: string }) => item.date.startsWith(year + '-')

  let shareGains = new Decimal(0)
  let shareLosses = new Decimal(0)
  // All trades are matched, so shares bought in earlier years are found.
  for (const sale of shareSales(trades, usdRates).filter(inYear)) {
    if (sale.gain.isNegative()) shareLosses = shareLosses.minus(sale.gain)
    else shareGains = shareGains.plus(sale.gain)
  }

  let dividends = new Decimal(0)
  let germanTaxWithheld = new Decimal(0)
  const abroad: Record<string, { dividends: Decimal; tax: Decimal }> = {}
  for (const item of cash.filter(inYear)) {
    const amount = toEur(item.amount, rateFor(item.currency, item.date, usdRates))
    if (item.kind === 'dividend') dividends = dividends.plus(amount)

    if (item.country === 'DE') {
      if (item.kind === 'tax') germanTaxWithheld = germanTaxWithheld.plus(amount)
      continue
    }
    const company = (abroad[item.symbol] ??= { dividends: new Decimal(0), tax: new Decimal(0) })
    if (item.kind === 'dividend') company.dividends = company.dividends.plus(amount)
    else company.tax = company.tax.plus(amount)
  }

  let foreignTax = new Decimal(0)
  for (const company of Object.values(abroad)) {
    const limit = company.dividends.times(FOREIGN_TAX_LIMIT)
    foreignTax = foreignTax.plus(Decimal.max(0, Decimal.min(company.tax, limit)))
  }

  // Share losses only reduce share gains. Any loss left over waits for a later year.
  const shareResult = shareGains.minus(shareLosses).minus(shareLossFromBefore)
  const income = Decimal.max(shareResult, 0).plus(dividends)

  return {
    shareGains: cents(shareGains),
    shareLosses: cents(shareLosses),
    shareLossToCarry: cents(Decimal.max(shareResult.negated(), 0)),
    dividends: cents(dividends),
    germanTaxWithheld: cents(germanTaxWithheld),
    tax: germanTax(income, settings, foreignTax),
  }
}
