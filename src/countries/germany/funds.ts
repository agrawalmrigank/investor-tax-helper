import Decimal from 'decimal.js'
import { toEur } from '../../engine/currency'
import { rateFor } from '../../engine/gains'
import type { Rates } from '../../engine/rates'
import type { BrokerTrade } from '../../importers/ibkr'

export type FundInfo = {
  // share: mostly shares. mixed: at least a quarter shares. other: such as bonds.
  kind: 'share' | 'mixed' | 'other'
  // For each year: the first price, the last price and the payouts, per unit in euros.
  years: Record<number, { start: number; end: number; paidOut: number }>
}

export type FundYear = {
  // Gains from selling, after taking off yearly tax amounts already counted.
  saleGain: Decimal
  // The yearly amount, which is taxed even if nothing is sold.
  yearlyAmount: Decimal
}

// The part of the income that is tax-free.
export const TAX_FREE = { share: 0.3, mixed: 0.15, other: 0 }

// Official base rates in percent. They were below zero for 2021 and 2022.
const BASE_RATES: Record<number, number> = {
  2018: 0.87,
  2019: 0.52,
  2020: 0.07,
  2021: 0,
  2022: 0,
  2023: 2.55,
  2024: 2.29,
  2025: 2.53,
  2026: 3.2,
}

// The yearly amount for one unit, called the Vorabpauschale in German.
export function yearlyAmountPerUnit(year: number, bought: string, fund: FundInfo): Decimal {
  const baseRate = BASE_RATES[year]
  if (baseRate === undefined) throw new Error('No base rate for ' + year)
  if (baseRate === 0) return new Decimal(0)

  const prices = fund.years[year]
  if (!prices) throw new Error('Missing ETF prices for ' + year)

  // 70% of the base rate, but never more than the ETF really earned.
  const target = new Decimal(prices.start).times(baseRate).dividedBy(100).times(0.7)
  const earned = new Decimal(prices.end).minus(prices.start).plus(prices.paidOut)
  const amount = Decimal.max(0, Decimal.min(target, earned).minus(prices.paidOut))

  // In the year of purchase, leave out the full months before buying.
  const [boughtYear, boughtMonth] = bought.split('-').map(Number)
  const months = boughtYear === year ? 13 - boughtMonth : 12
  return amount.times(months).dividedBy(12)
}

// Works out one ETF for one tax year. The trades must be oldest first.
export function fundYear(
  taxYear: number,
  trades: BrokerTrade[],
  fund: FundInfo,
  usdRates: Rates,
): FundYear {
  const lots: { bought: string; shares: Decimal; price: Decimal }[] = []
  let saleGain = new Decimal(0)
  let yearlyAmount = new Decimal(0)

  // The amount for last year counts as income at the start of this year.
  const addYearlyAmount = () => {
    for (const lot of lots) {
      const perUnit = yearlyAmountPerUnit(taxYear - 1, lot.bought, fund)
      yearlyAmount = yearlyAmount.plus(perUnit.times(lot.shares))
    }
  }

  let added = false
  for (const trade of trades) {
    const tradeYear = Number(trade.date.slice(0, 4))
    if (tradeYear > taxYear) break
    if (tradeYear === taxYear && !added) {
      addYearlyAmount()
      added = true
    }

    const rate = rateFor(trade.currency, trade.date, usdRates)
    const fee = toEur(trade.fee, rate).dividedBy(trade.shares)
    const price = toEur(trade.price, rate)

    if (trade.type === 'buy') {
      if (tradeYear < 2018) throw new Error('ETFs bought before 2018 are not supported yet')
      lots.push({ bought: trade.date, shares: new Decimal(trade.shares), price: price.plus(fee) })
      continue
    }

    let left = new Decimal(trade.shares)
    while (left.greaterThan(0)) {
      const oldest = lots[0]
      if (!oldest) throw new Error('Sold more shares than were bought')
      const used = Decimal.min(left, oldest.shares)

      if (tradeYear === taxYear) {
        let perUnit = price.minus(fee).minus(oldest.price)
        // Yearly amounts were taxed already, so they come off the gain.
        for (let year = Number(oldest.bought.slice(0, 4)); year < taxYear; year++) {
          perUnit = perUnit.minus(yearlyAmountPerUnit(year, oldest.bought, fund))
        }
        saleGain = saleGain.plus(perUnit.times(used))
      }

      left = left.minus(used)
      oldest.shares = oldest.shares.minus(used)
      if (oldest.shares.isZero()) lots.shift()
    }
  }
  if (!added) addYearlyAmount()

  return { saleGain, yearlyAmount }
}
