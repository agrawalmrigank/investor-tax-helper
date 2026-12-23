import type { FundInfo } from './countries/germany/funds'
import type { GermanSettings } from './countries/germany/tax'
import { germanYear, type GermanYear } from './countries/germany/year'
import { usdRates } from './engine/ecb'
import { combine, ibkrAccount, tradeRepublicAccount, type Account } from './importers/accounts'

export type Files = { ibkr?: string; tradeRepublic?: string }

function check(account: Account, broker: string): Account {
  if (account.trades.length === 0 && account.cash.length === 0) {
    throw new Error('No trades found in the ' + broker + ' file. Is it the right file?')
  }
  return account
}

// Goes from the files to the tax result.
export function calculate(files: Files, year: number, settings: GermanSettings): GermanYear {
  const accounts: Record<string, Account> = {}
  if (files.ibkr) accounts.ibkr = check(ibkrAccount(files.ibkr), 'IBKR')
  if (files.tradeRepublic) {
    accounts.tradeRepublic = check(tradeRepublicAccount(files.tradeRepublic), 'Trade Republic')
  }
  const all = combine(accounts)

  // For now, every ETF counts as a share ETF.
  const funds: Record<string, FundInfo> = {}
  for (const symbol of all.etfs) funds[symbol] = { kind: 'share', years: {} }

  return germanYear(year, all.trades, all.cash, usdRates, settings, funds)
}
