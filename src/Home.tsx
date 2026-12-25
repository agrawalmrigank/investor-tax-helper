import { MarketChart } from './MarketChart'
import { TaxReceipt } from './TaxReceipt'
const COUNTRIES = [
  {
    id: 'germany',
    name: 'Germany',
    money: '€',
    text: 'Joins Interactive Brokers and Trade Republic into one result, with the lines for your tax form.',
    years: 'Tax years 2025 and 2026',
  },
  {
    id: 'new-zealand',
    name: 'New Zealand',
    money: 'NZ$',
    text: 'Checks the NZ$50,000 limit for Interactive Brokers, and uses the lower of two methods.',
    years: 'Tax year 2026',
  },
]

export function Home(props: { onCountry: (country: string) => void }) {
  return (
    <>
      <section className="hero">
        <div>
          <h1>
            Know the tax on your <em>foreign shares.</em>
          </h1>
          <p>Add the files from your broker. See what you owe, or what you could get back.</p>
          <div className="actions">
            <a className="button" href="#tax">
              Work out my tax →
            </a>
            <a className="button quiet" href="#how">
              How it works
            </a>
          </div>
        </div>
        <MarketChart /><TaxReceipt />
      </section>

      <h2 className="label">Choose your country</h2>
      <div className="grid">
        {COUNTRIES.map((country) => (
          <a
            className="card link"
            key={country.id}
            href="#tax"
            onClick={() => props.onCountry(country.id)}
          >
            <span className="money">{country.money}</span>
            <h3>{country.name}</h3>
            <p>{country.text}</p>
            <p className="small">{country.years}</p>
          </a>
        ))}
      </div>
    </>
  )
}
