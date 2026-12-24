import { readSection } from './ibkr'

// Stops if two files cover the same days, because those trades would count twice.
// A period looks like "January 1, 2025 - December 31, 2025".
export function checkPeriods(csv: string) {
  const periods = readSection(csv, 'Statement')
    .filter((get) => get('Field Name') === 'Period')
    .map((get) => {
      const [first, last = first] = get('Field Value').split(' - ')
      return { first: Date.parse(first), last: Date.parse(last) }
    })
    .sort((a, b) => a.first - b.first)

  for (let i = 1; i < periods.length; i++) {
    if (periods[i].first <= periods[i - 1].last) {
      throw new Error('Two of your IBKR files cover the same days. Choose files that don’t overlap.')
    }
  }
}
