import Decimal from 'decimal.js'
import { toEur } from '../../engine/currency'
import { rateFor, shareSales } from '../../engine/gains'
import type { Rates } from '../../engine/rates'
import type { BrokerCash, BrokerTrade } from '../../importers/ibkr'
import { fundYear, TAX_FREE, type FundInfo } from './funds'
import { germanTax, type GermanSettings, type GermanTax } from './tax'

export type GermanYear = {
  shareGains: number
  shareLosses: number
  shareLossToCarry: number
  dividends: number
  foreignTax: number
  interest: number
  // ETF amounts are what counts for tax, after the tax-free part.
  etfSales: number
  etfPayouts: number
  etfYearlyAmount: number
  otherLossToCarry: number
  germanTaxWithheld: number
  tax: GermanTax
  // Below zero means money back.
  leftToPay: number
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
  // The ETFs in the file, by symbol. Everything else is an ordinary share.
  funds: Record<string, FundInfo> = {},
  // Losses left over from earlier years.
  before: { shareLoss?: number; otherLoss?: number } = {},
): GermanYear {
  const inYear = (item: { date: string }) => item.date.startsWith(year + '-')

  let shareGains = new Decimal(0)
  let shareLosses = new Decimal(0)
  const shareTrades = trades.filter((trade) => !funds[trade.symbol])
  // All trades are matched, so shares bought in earlier years are found.
  for (const sale of shareSales(shareTrades, usdRates).filter(inYear)) {
    if (sale.gain.isNegative()) shareLosses = shareLosses.minus(sale.gain)
    else shareGains = shareGains.plus(sale.gain)
  }

  let etfSales = new Decimal(0)
  let etfYearlyAmount = new Decimal(0)
  for (const [symbol, fund] of Object.entries(funds)) {
    const fundTrades = trades.filter((trade) => trade.symbol === symbol)
    const result = fundYear(year, fundTrades, fund, usdRates)
    const taxedPart = 1 - TAX_FREE[fund.kind]
    etfSales = etfSales.plus(result.saleGain.times(taxedPart))
    etfYearlyAmount = etfYearlyAmount.plus(result.yearlyAmount.times(taxedPart))
  }

  let dividends = new Decimal(0)
  let interest = new Decimal(0)
  let etfPayouts = new Decimal(0)
  let germanTaxWithheld = new Decimal(0)
  const abroad: Record<string, { dividends: Decimal; tax: Decimal }> = {}
  for (const item of cash.filter(inYear)) {
    const amount = toEur(item.amount, rateFor(item.currency, item.date, usdRates))
    const fund = funds[item.symbol]

    if (item.kind === 'interest') {
      interest = interest.plus(amount)
      continue
    }
    if (item.kind === 'germanTax' || (item.kind === 'tax' && item.country === 'DE')) {
      germanTaxWithheld = germanTaxWithheld.plus(amount)
      continue
    }
    if (item.kind === 'dividend') {
      if (fund) etfPayouts = etfPayouts.plus(amount.times(1 - TAX_FREE[fund.kind]))
      else dividends = dividends.plus(amount)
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
  const shareResult = shareGains.minus(shareLosses).minus(before.shareLoss ?? 0)
  // Other losses, such as from ETFs, reduce all investment income.
  const income = Decimal.max(shareResult, 0)
    .plus(dividends)
    .plus(interest)
    .plus(etfSales)
    .plus(etfPayouts)
    .plus(etfYearlyAmount)
    .minus(before.otherLoss ?? 0)
  const tax = germanTax(income, settings, foreignTax)

  return {
    shareGains: cents(shareGains),
    shareLosses: cents(shareLosses),
    shareLossToCarry: cents(Decimal.max(shareResult.negated(), 0)),
    dividends: cents(dividends),
    foreignTax: cents(foreignTax),
    interest: cents(interest),
    etfSales: cents(etfSales),
    etfPayouts: cents(etfPayouts),
    etfYearlyAmount: cents(etfYearlyAmount),
    otherLossToCarry: cents(Decimal.max(income.negated(), 0)),
    germanTaxWithheld: cents(germanTaxWithheld),
    tax,
        leftToPay: cents(new Decimal(tax.total).minus(germanTaxWithheld)),
  }
}
