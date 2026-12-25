export type Theme = 'light' | 'dark'

// Uses your last choice. The first time, it follows your computer.
export function firstTheme(): Theme {
  const saved = localStorage.getItem('theme')
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function showTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
}
