import { useState } from 'react'
import { firstTheme, showTheme } from './theme'

export function ThemeButton() {
  const [theme, setTheme] = useState(firstTheme)
  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <button
      className="theme"
      aria-label={'Switch to ' + next + ' colours'}
      onClick={() => {
        localStorage.setItem('theme', next)
        showTheme(next)
        setTheme(next)
      }}
    >
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  )
}
