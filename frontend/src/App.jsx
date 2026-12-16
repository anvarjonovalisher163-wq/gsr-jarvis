import { useCallback, useEffect, useState } from 'react'
import { api, tg } from './api'
import Home from './pages/Home'
import Chat from './pages/Chat'
import Studio from './pages/Studio'
import Projects from './pages/Projects'
import Profile from './pages/Profile'

const TABS = [
  { key: 'home', label: 'Asosiy', icon: '⌂' },
  { key: 'studio', label: 'Studiya', icon: '▶' },
  { key: 'projects', label: 'Loyihalar', icon: '◧' },
  { key: 'profile', label: 'Profil', icon: '◉' },
]

export default function App() {
  const [me, setMe] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('home')
  const [chat, setChat] = useState(null) // { dialogId, draft }

  const refresh = useCallback(async () => {
    try { setMe(await api('/api/me')) } catch (e) { setError(e.message) }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  // Telegram back button closes the chat view
  useEffect(() => {
    const back = tg?.BackButton
    if (!back) return
    const close = () => setChat(null)
    if (chat) { back.show(); back.onClick(close) } else back.hide()
    return () => back.offClick(close)
  }, [chat])

  if (error) {
    return (
      <div className="center-screen">
        <h2>Riko</h2>
        <p className="muted">{error}</p>
        <p className="muted small">Ilovani Telegram ichida, bot menyusidan oching.</p>
      </div>
    )
  }
  if (!me) return <div className="center-screen"><div className="spinner" /></div>

  const openChat = (dialogId = null, draft = '') => setChat({ dialogId, draft })

  if (chat) {
    return <Chat me={me} dialogId={chat.dialogId} draft={chat.draft} onMe={setMe} refreshMe={refresh}
                 onClose={() => { setChat(null); refresh() }} />
  }

  return (
    <div className="app">
      <main className="page">
        {tab === 'home' && <Home me={me} onMe={setMe} openChat={openChat} goto={setTab} />}
        {tab === 'studio' && <Studio me={me} refreshMe={refresh} />}
        {tab === 'projects' && <Projects me={me} refreshMe={refresh} openChat={openChat} />}
        {tab === 'profile' && <Profile me={me} onMe={setMe} refreshMe={refresh} />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
