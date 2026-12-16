import { MessageCircle, Plus, Send, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'
import { Cell, Group, Icon, Screen } from '../components/ui'
import { Skeleton, confirmSheet, toast } from '../components/feedback'
import Mascot from '../components/Mascot'

const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek']
function when(iso) {
  const d = new Date(`${iso}Z`)
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  if (d.toDateString() === new Date().toDateString()) return `Bugun, ${hm}`
  return `${d.getDate()}-${MONTHS[d.getMonth()]}, ${hm}`
}

export default function Dialogs({ onBack, openChat }) {
  const [items, setItems] = useState(null)
  const load = () => api('/api/dialogs').then(setItems).catch(() => setItems([]))
  useEffect(() => { load() }, [])

  const remove = async (d) => {
    if (!(await confirmSheet({ title: `«${d.title}» o'chirilsinmi?`, ok: "O'chirish", danger: true }))) return
    await api(`/api/dialogs/${d.id}`, { method: 'DELETE' }).then(() => toast("O'chirildi", 'success')).catch((e) => toast(e.message, 'error'))
    load()
  }

  return (
    <Screen title="Suhbatlar" onBack={onBack}>
      <button className="btn primary wide" onClick={() => openChat('')}><Plus size={18} /> Yangi suhbat</button>
      {items === null ? <Skeleton rows={4} /> : items.length === 0 ? <div className="empty"><Mascot mood="hello" size={110} />Hali suhbat yo'q.</div> : (
        <Group>
          {items.map((d) => (
            <Cell key={d.id} icon={<Icon as={d.source === 'telegram' ? Send : MessageCircle} tone="gray" />} title={d.title}
                  subtitle={when(d.updated_at)}
                  onClick={() => openChat('', d.id)}
                  right={<button className="icon-btn" onClick={(e) => { e.stopPropagation(); remove(d) }} aria-label="O'chirish"><Trash2 size={18} /></button>} />
          ))}
        </Group>
      )}
    </Screen>
  )
}
