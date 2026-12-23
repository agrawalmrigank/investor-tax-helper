import type { EtfAnswers, Files } from '../calculate'
import type { TypedAnswers } from '../countries/new-zealand/calculate'
import ibkr from './ibkr.csv?raw'
import newZealand from './new-zealand.csv?raw'
import tradeRepublic from './trade-republic.csv?raw'

export const demoFiles: Files = { ibkr, tradeRepublic }

// Made-up prices for the made-up ETF.
export const demoEtfs: EtfAnswers = {
  'tradeRepublic:IE00EXAMPLE1': {
    kind: 'share',
    years: { 2025: { start: '100', end: '110', paidOut: '0' } },
  },
}

export const demoNz = newZealand

// Made-up prices for the made-up share.
export const demoNzPrices: TypedAnswers = { ORCA: { start: '190', end: '230' } }
