import {
  readIbkr,
  readIbkrCash,
  readSection,
  toNumber,
  type BrokerCash,
  type BrokerTrade,
} from './ibkr'
import { readIbkrEtfs } from './ibkr-funds'
import { checkPeriods } from './periods'
import { readTradeRepublic, readTradeRepublicCash, readTradeRepublicEtfs } from './trade-republic'

export type Account = {
  trades: BrokerTrade[]
  cash: BrokerCash[]
  etfs: string[]
}

// Interest IBKR pays on cash. Interest you pay for borrowing can't be taken off.
function readIbkrInterest(csv: string): BrokerCash[] {
  return readSection(csv, 'Interest')
    .filter((get) => get('Date') !== '' && get('Description').includes('Credit Interest'))
    .map((get) => ({
      kind: 'interest',
      symbol: 'cash',
      country: '',
      currency: get('Currency'),
      date: get('Date'),
      amount: toNumber(get('Amount')),
    }))
}

// The text can hold several files, one after the other.
export function ibkrAccount(csv: string): Account {
  checkPeriods(csv)
  return {
    trades: readIbkr(csv),
    cash: [...readIbkrCash(csv), ...readIbkrInterest(csv)],
    etfs: readIbkrEtfs(csv),
  }
}

export function tradeRepublicAccount(csv: string): Account {
  return {
    trades: readTradeRepublic(csv),
    cash: readTradeRepublicCash(csv),
    etfs: readTradeRepublicEtfs(csv),
  }
}

// Puts several accounts into one. Each symbol gets its account's name in front,
// so a sale at one broker is never matched to shares held at another.
export function combine(accounts: Record<string, Account>): Account {
  const all: Account = { trades: [], cash: [], etfs: [] }
  for (const [name, account] of Object.entries(accounts)) {
    const label = (symbol: string) => name + ':' + symbol
    all.trades.push(...account.trades.map((item) => ({ ...item, symbol: label(item.symbol) })))
    all.cash.push(...account.cash.map((item) => ({ ...item, symbol: label(item.symbol) })))
    all.etfs.push(...account.etfs.map(label))
  }
  return all
}
