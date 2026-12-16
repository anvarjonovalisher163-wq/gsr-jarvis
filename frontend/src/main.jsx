import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { initTheme } from './theme'
import './styles.css'

const tg = window.Telegram?.WebApp
tg?.ready()
tg?.expand()
initTheme()

createRoot(document.getElementById('root')).render(<App />)
