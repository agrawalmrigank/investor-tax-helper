import { ibkrAccount } from '../../importers/accounts'
import { sharesOn, type SharePrices } from './fair-dividend'
import { checkCost } from './threshold'
import { newZealandYear, toNzTrade, type NewZealandYear } from './year'

// What the person typed for one share. Prices are text until we check them.
export type TypedPrices = { start: string; end: string }
export type TypedAnswers = Record<string, TypedPrices>

// A share we need prices for, and the days we need them on.
export type PriceQuestion = {
  symbol: string
  currency: string
  start: boolean
  end: boolean
}

export type NzAnswer = {
  questions: PriceQuestion[]
  // Empty until all the prices are filled in.
  result?: NewZealandYear
}

// Goes from the IBKR file and the typed answers to the tax result.
export function calculateNewZealand(
  csv: string,
  taxYear: number,
  otherIncome: number,
  typed: TypedAnswers,
): NzAnswer {
  const account = ibkrAccount(csv)
  if (account.trades.length === 0 && account.cash.length === 0) {
    throw new Error('No trades found in the IBKR file. Is it the right file?')
  }

  // Anything after the tax year doesn't matter yet.
  const trades = account.trades.filter((item) => item.date <= taxYear + '-03-31')
  const nzTrades = trades.map(toNzTrade)
  const startPrices: SharePrices = {}
  const endPrices: SharePrices = {}
  const questions: PriceQuestion[] = []

  // Prices are needed only when the FIF rules apply.
  if (checkCost(taxYear, nzTrades).fifApplies) {
    const atStart = sharesOn(taxYear - 1 + '-03-31', nzTrades)
    const atEnd = sharesOn(taxYear + '-03-31', nzTrades)
    for (const symbol of Object.keys(atEnd)) {
      const start = !!atStart[symbol]?.greaterThan(0)
      const end = atEnd[symbol].greaterThan(0)
      const currency = trades.find((item) => item.symbol === symbol)?.currency ?? 'USD'
      if (start || end) questions.push({ symbol, currency, start, end })
      if (start) startPrices[symbol] = { price: Number(typed[symbol]?.start), currency }
      if (end) endPrices[symbol] = { price: Number(typed[symbol]?.end), currency }
    }
  }

  const prices = [...Object.values(startPrices), ...Object.values(endPrices)]
  if (prices.some((item) => !(item.price > 0))) return { questions }

  return {
    questions,
    result: newZealandYear(taxYear, trades, account.cash, otherIncome, startPrices, endPrices),
  }
}
