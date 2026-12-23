import Decimal from 'decimal.js'
import type { BrokerCash, BrokerTrade } from '../../importers/ibkr'
import { toNzd } from './currency'
import type { SharePrices } from './fair-dividend'
import { fifIncome, type FifIncome } from './fif-income'
import { investmentTax } from './tax'
import { checkCost, type NzTrade } from './threshold'

export type NewZealandYear = {
  highestCost: number
  fifApplies: boolean
  // Empty when your shares cost 50,000 or less.
  fif?: FifIncome
  dividends: number
  shareIncome: number
  interest: number
  tax: number
  foreignTaxUsed: number
  leftToPay: number
}

// Most of New Zealand's tax treaties let you count up to 15% of a dividend.
const FOREIGN_TAX_LIMIT = 0.15

const cents = (value: Decimal) => value.toDecimalPlaces(2).toNumber()

// Turns a broker's trade into New Zealand dollars, with the fee included.
export function toNzTrade(trade: BrokerTrade): NzTrade {
  const value = toNzd(trade.price, trade.currency, trade.date).times(trade.shares)
  const fee = toNzd(trade.fee, trade.currency, trade.date)
  // A fee makes a purchase cost more and a sale bring in less.
    const total = trade.type === 'buy' ? value.plus(fee) : value.minus(fee)
  return {
    symbol: trade.symbol,
    date: trade.date,
    type: trade.type,
    shares: trade.shares,
    total: total.toNumber(),
  }
}

export function newZealandYear(
  taxYear: number,
  brokerTrades: BrokerTrade[],
  brokerCash: BrokerCash[],
  otherIncome: number,
  startPrices: SharePrices,
  endPrices: SharePrices,
): NewZealandYear {
  const start = taxYear - 1 + '-04-01'
  const end = taxYear + '-03-31'
  const trades = brokerTrades.map(toNzTrade)
  const cash = brokerCash
    .filter((item) => item.date >= start && item.date <= end)
    .map((item) => ({ ...item, amount: toNzd(item.amount, item.currency, item.date) }))

  let interest = new Decimal(0)
  let dividends = new Decimal(0)
  const companies: Record<string, { dividends: Decimal; tax: Decimal }> = {}
  for (const item of cash) {
    if (item.kind === 'interest') {
      interest = interest.plus(item.amount)
      continue
    }
    const company = (companies[item.symbol] ??= {
      dividends: new Decimal(0),
      tax: new Decimal(0),
    })
    if (item.kind === 'dividend') {
      dividends = dividends.plus(item.amount)
      company.dividends = company.dividends.plus(item.amount)
    } else company.tax = company.tax.plus(item.amount)
  }

  let foreignTax = new Decimal(0)
  for (const company of Object.values(companies)) {
    const limit = company.dividends.times(FOREIGN_TAX_LIMIT)
    foreignTax = foreignTax.plus(Decimal.max(0, Decimal.min(company.tax, limit)))
  }

  // Over the limit, the FIF rules decide the income. Otherwise it's your dividends.
  const check = checkCost(taxYear, trades)
  const nzDividends = cash
    .filter((item) => item.kind === 'dividend')
    .map((item) => ({ symbol: item.symbol, date: item.date, amount: item.amount.toNumber() }))
  const fif = check.fifApplies
    ? fifIncome(taxYear, trades, nzDividends, startPrices, endPrices)
    : undefined
  const shareIncome = fif ? new Decimal(fif.income) : dividends

  // Tax on interest is separate, because foreign dividend tax can't reduce it.
  const onInterest = investmentTax(interest, otherIncome, 0)
  const onShares = investmentTax(shareIncome, interest.plus(otherIncome), foreignTax)

  return {
    ...check,
    fif,
    dividends: cents(dividends),
    shareIncome: cents(shareIncome),
    interest: cents(interest),
    tax: cents(new Decimal(onInterest.tax).plus(onShares.tax)),
    foreignTaxUsed: onShares.foreignTaxUsed,
    leftToPay: cents(new Decimal(onInterest.leftToPay).plus(onShares.leftToPay)),
  }
}
