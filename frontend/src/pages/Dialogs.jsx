import { useEffect, useState } from 'react'
import { api } from '../api'
import { Cell, Group, Icon, Screen } from '../components/ui'

export default function Dialogs({ onBack, openChat }) {
  const [items, setItems] = useState(null)
  const load = () => api('/api/dialogs').then(setItems).catch(() => setItems([]))
  useEffect(() => { load() }, [])

  const remove = async (d) => {
    if (!confirm(`«${d.title}» o'chirilsinmi?`)) return
    await api(`/api/dialogs/${d.id}`, { method: 'DELETE' }).catch((e) => alert(e.message))
    load()
  }

  return (
    <Screen title="Suhbatlar" onBack={onBack}>
      <button className="btn primary wide" onClick={() => openChat('')}>+ Yangi suhbat</button>
      {items === null ? <div className="spinner" /> : items.length === 0 ? <p className="muted center pad">Hali suhbat yo'q.</p> : (
        <Group>
          {items.map((d) => (
            <Cell key={d.id} icon={<Icon bg="#f0f1f5">{d.source === 'telegram' ? '✈️' : '💬'}</Icon>} title={d.title}
                  subtitle={new Date(d.updated_at + 'Z').toLocaleString('uz', { dateStyle: 'medium', timeStyle: 'short' })}
                  onClick={() => openChat('', d.id)}
                  right={<button className="icon-btn" onClick={(e) => { e.stopPropagation(); remove(d) }}>✕</button>} />
          ))}
        </Group>
      )}
    </Screen>
  )
}
