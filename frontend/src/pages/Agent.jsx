import { useEffect, useState } from 'react'
import { api, haptic } from '../api'
import Mascot from '../components/Mascot'
import { Cell, Group, Icon } from '../components/ui'
import { SKILLS, skillBody } from '../skills'

const HIGHLIGHTS = [
  { icon: '💬', bg: '#e8f1ff', title: "Istalgan narsani so'rang", sub: 'Savol, maslahat, tarjima, matn', draft: '' },
  { icon: '⏰', bg: '#fff1e6', title: 'Eslatma qo\'yish', sub: 'O\'zim vaqtida yozaman', draft: 'Ertaga 9:00 da ' },
  { icon: '🌐', bg: '#e9f9ef', title: 'Sayt yasash', sub: "G'oyadan tayyor sahifagacha", badge: 'YANGI', draft: 'Menga bir sahifali sayt yasab ber: ' },
]

export default function Agent({ me, openChat, openPro, openModels, push }) {
  const [reminders, setReminders] = useState([])
  const [dialogs, setDialogs] = useState([])
  const [adding, setAdding] = useState('')
  const model = me.models.find((m) => m.key === me.model_key)

  useEffect(() => {
    api('/api/reminders').then(setReminders).catch(() => {})
    api('/api/dialogs').then(setDialogs).catch(() => {})
  }, [])

  const added = (s) => reminders.some((r) => r.text === s.text)
  const addSkill = async (s) => {
    if (added(s)) { push('reminders'); return }
    setAdding(s.key)
    try {
      await api('/api/reminders', { method: 'POST', body: skillBody(s) })
      setReminders(await api('/api/reminders'))
      haptic('medium')
    } catch (e) { alert(e.message) }
    setAdding('')
  }

  return (
    <div className="agent">
      <div className="hero-bg">
        <div className="hero-top">
          <button className="pill-btn glass" onClick={openModels}>{model?.label} <span className="caret">⌄</span></button>
          <button className="pill-btn pro" onClick={openPro}>⚡ Pro olish</button>
        </div>
        <div className="hero-center">
          <Mascot size={104} className="float" />
          <h1>Salom{me.first_name ? `, ${me.first_name}` : ''}!</h1>
        </div>
      </div>

      <div className="page overlap">
        <div className="cell-list raised">
          {HIGHLIGHTS.map((h) => (
            <Cell key={h.title} icon={<Icon bg={h.bg}>{h.icon}</Icon>} title={h.title} badge={h.badge}
                  subtitle={h.sub} onClick={() => openChat(h.draft)} />
          ))}
        </div>

        <button className="ask-bar" onClick={() => openChat('')}>
          <span>Riko'ga yozing…</span><span className="ask-send">↑</span>
        </button>

        <Group title="Ko'nikmalar" subtitle="Bir bosishda har kuni ishlaydigan vazifa">
          {SKILLS.map((s) => (
            <Cell key={s.key} icon={<Icon bg={s.bg}>{s.icon}</Icon>} title={s.title}
                  subtitle={<><span className="saves">⚡ {s.saves}</span> <span className="tag">{s.tag}</span></>}
                  onClick={() => addSkill(s)}
                  right={<span className={`plus ${added(s) ? 'on' : ''}`}>{adding === s.key ? '…' : added(s) ? '✓' : '+'}</span>} />
          ))}
        </Group>

        {dialogs.length > 0 && (
          <Group title="Suhbatlar" action={<button className="link" onClick={() => push('dialogs')}>Hammasi</button>}>
            {dialogs.slice(0, 3).map((d) => (
              <Cell key={d.id} icon={<Icon bg="#f0f1f5">{d.source === 'telegram' ? '✈️' : '💬'}</Icon>}
                    title={d.title} subtitle={d.source === 'telegram' ? 'Telegram chat' : 'Ilovada'}
                    onClick={() => openChat('', d.id)} />
            ))}
          </Group>
        )}
      </div>
    </div>
  )
}
