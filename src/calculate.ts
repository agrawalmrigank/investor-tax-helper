import { foreignBrokerLines, type FormLine } from './countries/germany/form'
import { yearlyAmountPerUnit, type FundInfo } from './countries/germany/funds'
import type { GermanSettings } from './countries/germany/tax'
import { germanYear, type GermanYear } from './countries/germany/year'
import { usdRates } from './engine/ecb'
import { combine, ibkrAccount, tradeRepublicAccount, type Account } from './importers/accounts'
import type { BrokerTrade } from './importers/ibkr'

export type Files = { ibkr?: string; tradeRepublic?: string }

// What the person typed for one ETF. Prices are text until we check them.
export type EtfPrices = { start: string; end: string; paidOut: string }
export type EtfAnswer = { kind: FundInfo['kind']; years: Record<number, EtfPrices> }
export type EtfAnswers = Record<string, EtfAnswer>

export type EtfQuestion = { symbol: string; years: number[] }

export type Losses = { shareLoss: number; otherLoss: number }

export type Answer = {
  // The ETFs we need details for.
  etfs: EtfQuestion[]
  // Empty until all the ETF prices are filled in.
  result?: GermanYear
  lines: FormLine[]
  notes: string[]
}

function check(account: Account, broker: string): Account {
  if (account.trades.length === 0 && account.cash.length === 0) {
    throw new Error('No trades found in the ' + broker + ' file. Is it the right file?')
  }
  return account
}

// The years an ETF needs prices for: every full year-end since the oldest units
// still held at the start of the tax year were bought.
export function yearsNeeded(taxYear: number, trades: BrokerTrade[]): number[] {
  const lots: { year: number; shares: number }[] = []
  for (const trade of trades) {
    const year = Number(trade.date.slice(0, 4))
    if (year >= taxYear) break
    if (trade.type === 'buy') {
      lots.push({ year, shares: trade.shares })
      continue
    }
    let left = trade.shares
    while (left > 1e-9 && lots.length > 0) {
      const used = Math.min(left, lots[0].shares)
      left -= used
      lots[0].shares -= used
      if (lots[0].shares < 1e-9) lots.shift()
    }
  }
  if (lots.length === 0) return []

  const years: number[] = []
  for (let year = Math.max(lots[0].year, 2018); year < taxYear; year++) {
    // Some years had no yearly tax, so they need no prices.
    const test: FundInfo = { kind: 'share', years: { [year]: { start: 100, end: 200, paidOut: 0 } } }
    if (yearlyAmountPerUnit(year, '2018-01-01', test).greaterThan(0)) years.push(year)
  }
  return years
}

// Turns the typed answer into numbers. Gives nothing back if a price is missing.
function toFund(question: EtfQuestion, answer?: EtfAnswer): FundInfo | undefined {
  const fund: FundInfo = { kind: answer?.kind ?? 'share', years: {} }
  for (const year of question.years) {
    const typed = answer?.years[year]
    const start = Number(typed?.start)
    const end = Number(typed?.end)
    const paidOut = Number(typed?.paidOut || 0)
    if (!(start > 0) || !(end > 0) || !(paidOut >= 0)) return undefined
    fund.years[year] = { start, end, paidOut }
  }
  return fund
}

// Goes from the files and answers to the tax result.
export function calculate(
  files: Files,
  year: number,
  settings: GermanSettings,
  etfAnswers: EtfAnswers,
  before: Losses,
): Answer {
  const accounts: Record<string, Account> = {}
  if (files.ibkr) accounts.ibkr = check(ibkrAccount(files.ibkr), 'IBKR')
  if (files.tradeRepublic) {
    accounts.tradeRepublic = check(tradeRepublicAccount(files.tradeRepublic), 'Trade Republic')
  }
  const all = combine(accounts)

  const etfs = all.etfs
    .map((symbol) => ({ symbol, trades: all.trades.filter((item) => item.symbol === symbol) }))
    .filter((etf) => etf.trades.some((item) => Number(item.date.slice(0, 4)) <= year))
    .map((etf) => ({ symbol: etf.symbol, years: yearsNeeded(year, etf.trades) }))

  const funds: Record<string, FundInfo> = {}
  for (const symbol of all.etfs) funds[symbol] = { kind: 'share', years: {} }
  for (const etf of etfs) {
    const fund = toFund(etf, etfAnswers[etf.symbol])
    if (!fund) return { etfs, lines: [], notes: [] }
    funds[etf.symbol] = fund
  }

  const notes: string[] = []
  let lines: FormLine[] = []
  if (accounts.ibkr) {
    const ibkr = combine({ ibkr: accounts.ibkr })
    const ibkrFunds = Object.fromEntries(ibkr.etfs.map((symbol) => [symbol, funds[symbol]]))
    lines = foreignBrokerLines(year, ibkr, usdRates, ibkrFunds)
    if (ibkr.cash.some((item) => item.country === 'DE' && item.date.startsWith(year + '-'))) {
      notes.push(
        'You got dividends from a German company through IBKR. They are in the tax result, but not in these lines, because they go in a different part of the form.',
      )
    }
  }
  if (accounts.tradeRepublic) {
    notes.push(
      'For Trade Republic, copy the numbers from the yearly tax certificate it sends you.',
      'Trade Republic only certifies a loss if you ask by 15 December. Otherwise it keeps the loss for next year, and you can’t use it against IBKR gains.',
    )
  }

  return {
    etfs,
    result: germanYear(year, all.trades, all.cash, usdRates, settings, funds, before),
    lines,
    notes,
  }
}
