export type Rates = Record<string, number>

export function findRate(rates: Rates, date: string): number {
  const day = new Date(date)

  for (let tries = 0; tries < 7; tries++) {
    const rate = rates[day.toISOString().slice(0, 10)]
    if (rate) return rate
    day.setUTCDate(day.getUTCDate() - 1)
  }

  throw new Error('No exchange rate found for ' + date)
}
