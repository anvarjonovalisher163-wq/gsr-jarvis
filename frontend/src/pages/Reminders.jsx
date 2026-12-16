import { useEffect, useState } from 'react'
import { api } from '../api'
import { Cell, Group, Icon, Screen } from '../components/ui'

export default function Reminders({ onBack, openChat }) {
  const [items, setItems] = useState(null)
  const load = () => api('/api/reminders').then(setItems).catch(() => setItems([]))
  useEffect(() => { load() }, [])

  const cancel = async (r) => {
    if (!confirm(`«${r.text.slice(0, 40)}» o'chirilsinmi?`)) return
    await api(`/api/reminders/${r.id}`, { method: 'DELETE' }).catch((e) => alert(e.message))
    load()
  }

  return (
    <Screen title="Eslatmalar" onBack={onBack}>
      <button className="btn primary wide" onClick={() => openChat("Eslatib qo'y: ")}>+ Yangi eslatma</button>
      {items === null ? <div className="spinner" /> : items.length === 0 ? (
        <p className="muted center pad">Faol eslatma yo'q. Chatda «ertaga 9:00 da eslat» deb yozing yoki Agent sahifasida ko'nikma qo'shing.</p>
      ) : (
        <Group>
          {items.map((r) => (
            <Cell key={r.id} icon={<Icon bg={r.mode === 'agent' ? '#f1ecff' : '#fff1e6'}>{r.mode === 'agent' ? '✦' : '⏰'}</Icon>}
                  title={r.text.length > 60 ? `${r.text.slice(0, 60)}…` : r.text}
                  subtitle={`${r.next_run} · ${r.repeat}${r.mode === 'agent' ? ' · Riko bajaradi' : ''}`}
                  right={<button className="icon-btn" onClick={(e) => { e.stopPropagation(); cancel(r) }}>✕</button>} />
          ))}
        </Group>
      )}
    </Screen>
  )
}
