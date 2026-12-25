import { useEffect, useState } from 'react'
import { About } from './About'
import { Germany } from './Germany'
import { Home } from './Home'
import { HowItWorks } from './HowItWorks'
import { NewZealand } from './NewZealand'
import { ThemeButton } from './ThemeButton'

const SCREENS = [
  { id: 'home', name: 'Home' },
  { id: 'tax', name: 'My tax' },
  { id: 'how', name: 'How it works' },
  { id: 'about', name: 'About' },
]

const COUNTRIES = [
  { id: 'germany', name: 'Germany' },
  { id: 'new-zealand', name: 'New Zealand' },
]

// The part of the address after #, such as #tax. It makes the back button work.
function screenFromAddress() {
  const id = window.location.hash.slice(1)
  return SCREENS.some((screen) => screen.id === id) ? id : 'home'
}

export default function App() {
  const [screen, setScreen] = useState(screenFromAddress)
  const [country, setCountry] = useState('germany')

  useEffect(() => {
    const change = () => {
      setScreen(screenFromAddress())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  return (
    <>

      <header className="top">
        <a className="brand" href="#home">
          <img src="./icon-192.png" alt="" width="32" height="32" />
          Investor Tax Helper
        </a>
        <nav>
          {SCREENS.map(({ id, name }) => (
            <a key={id} href={'#' + id} aria-current={screen === id ? 'page' : undefined}>
              {name}
            </a>
          ))}
        </nav>
        <ThemeButton />
      </header>

      <main>
        {screen === 'home' && <Home onCountry={setCountry} />}
        {screen === 'how' && <HowItWorks />}
        {screen === 'about' && <About />}

        {/* This screen and both countries stay on the page, so you don't lose your files. */}
        <div className="narrow" hidden={screen !== 'tax'}>
          <h1>My tax</h1>
          <div className="pills" role="group" aria-label="Where do you pay tax?">
            {COUNTRIES.map(({ id, name }) => (
              <button key={id} aria-pressed={country === id} onClick={() => setCountry(id)}>
                {name}
              </button>
            ))}
          </div>
          <div hidden={country !== 'germany'}>
            <Germany />
          </div>
          <div hidden={country !== 'new-zealand'}>
            <NewZealand />
          </div>
        </div>

        <p className="small foot">
          Your files stay on your computer. Nothing is uploaded. Beta: not yet tested on real
          accounts. This is an estimate, not tax advice.
        </p>
      </main>
    </>
  )
}
