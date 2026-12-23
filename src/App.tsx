import { useState } from 'react'
import { Germany } from './Germany'
import { NewZealand } from './NewZealand'

export default function App() {
  const [country, setCountry] = useState('germany')

  return (
    <main>
      <h1>Investor Tax Helper</h1>
      <label className="country">
        Where do you pay tax?
        <select value={country} onChange={(event) => setCountry(event.target.value)}>
          <option value="germany">Germany</option>
          <option value="new-zealand">New Zealand</option>
        </select>
      </label>

      {/* Both stay on the page, so switching doesn't lose your files. */}
      <div hidden={country !== 'germany'}>
        <Germany />
      </div>
      <div hidden={country !== 'new-zealand'}>
        <NewZealand />
      </div>

      <p className="small">
        Your files stay on your computer. Nothing is uploaded. Beta: not yet tested on real
        accounts. This is an estimate, not tax advice.
      </p>
    </main>
  )
}
