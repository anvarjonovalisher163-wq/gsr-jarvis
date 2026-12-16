// Light/dark theme: follows Telegram's colour scheme, or the OS outside Telegram.
import { tg } from './api'

export function currentTheme() {
  if (tg?.colorScheme) return tg.colorScheme
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const listeners = new Set()
export function onThemeChange(fn) { listeners.add(fn); return () => listeners.delete(fn) }

function apply() {
  const t = currentTheme()
  document.documentElement.dataset.theme = t
  listeners.forEach((fn) => fn(t))
}

export function initTheme() {
  apply()
  tg?.onEvent?.('themeChanged', apply)
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', apply)
  // Telegram Bot API 8.0+: keep the app open on swipe-down inside scrollable lists
  try { tg?.disableVerticalSwipes?.() } catch { /* older clients */ }
}
