import { AlarmClock, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'
import { Cell, Group, Icon, Screen } from '../components/ui'
import { Skeleton, confirmSheet, toast } from '../components/feedback'
import Mascot from '../components/Mascot'

export default function Reminders({ onBack, openChat }) {
  const [items, setItems] = useState(null)
  const load = () => api('/api/reminders').then(setItems).catch(() => setItems([]))
  useEffect(() => { load() }, [])

  const cancel = async (r) => {
    if (!(await confirmSheet({ title: `«${r.text.slice(0, 40)}» o'chirilsinmi?`, ok: "O'chirish", danger: true }))) return
    await api(`/api/reminders/${r.id}`, { method: 'DELETE' }).then(() => toast("O'chirildi", 'success')).catch((e) => toast(e.message, 'error'))
    load()
  }

  return (
    <Screen title="Eslatmalar" onBack={onBack}>
      <button className="btn primary wide" onClick={() => openChat("Eslatib qo'y: ")}><Plus size={18} /> Yangi eslatma</button>
      {items === null ? <Skeleton rows={4} /> : items.length === 0 ? (
        <div className="empty"><Mascot mood="relax" size={110} />Faol eslatma yo'q. Chatda «ertaga 9:00 da eslat» deb yozing yoki Agent sahifasida ko'nikma qo'shing.</div>
      ) : (
        <Group>
          {items.map((r) => (
            <Cell key={r.id} icon={<Icon as={r.mode === 'agent' ? Sparkles : AlarmClock} tone={r.mode === 'agent' ? 'violet' : 'orange'} />}
                  title={r.text.length > 60 ? `${r.text.slice(0, 60)}…` : r.text}
                  subtitle={`${r.next_run} · ${r.repeat}${r.mode === 'agent' ? ' · Riko bajaradi' : ''}`}
                  right={<button className="icon-btn" onClick={(e) => { e.stopPropagation(); cancel(r) }} aria-label="O'chirish"><Trash2 size={18} /></button>} />
          ))}
        </Group>
      )}
    </Screen>
  )
}
