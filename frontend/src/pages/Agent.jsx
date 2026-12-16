import { useEffect, useState } from 'react'
import { AlarmClock, ArrowUp, Check, ChevronDown, Globe, MessageCircle, Plus, Send, Zap } from 'lucide-react'
import { api, haptic } from '../api'
import Mascot, { timeMood } from '../components/Mascot'
import { Cell, Group, Icon } from '../components/ui'
import { Skeleton, toast } from '../components/feedback'
import { SKILLS, skillBody } from '../skills'

const HIGHLIGHTS = [
  { icon: MessageCircle, tone: 'blue', title: "Istalgan narsani so'rang", sub: 'Savol, maslahat, tarjima, matn', draft: '' },
  { icon: AlarmClock, tone: 'orange', title: "Eslatma qo'yish", sub: "O'zim vaqtida yozaman", draft: 'Ertaga 9:00 da ' },
  { icon: Globe, tone: 'green', title: 'Sayt yasash', sub: "G'oyadan tayyor sahifagacha", badge: 'YANGI', draft: 'Menga bir sahifali sayt yasab ber: ' },
]

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Xayrli tun' : h < 12 ? 'Xayrli tong' : h < 18 ? 'Xayrli kun' : 'Xayrli kech'
}

export default function Agent({ me, openChat, openPro, openModels, push }) {
  const [reminders, setReminders] = useState(null)
  const [dialogs, setDialogs] = useState([])
  const [adding, setAdding] = useState('')
  const model = me.models.find((m) => m.key === me.model_key)

  useEffect(() => {
    api('/api/reminders').then(setReminders).catch(() => setReminders([]))
    api('/api/dialogs').then(setDialogs).catch(() => {})
  }, [])

  const added = (s) => reminders?.some((r) => r.text === s.text)
  const addSkill = async (s) => {
    if (added(s)) { push('reminders'); return }
    setAdding(s.key)
    try {
      await api('/api/reminders', { method: 'POST', body: skillBody(s) })
      setReminders(await api('/api/reminders'))
      haptic('medium')
      toast(`«${s.title}» yoqildi`, 'success')
    } catch (e) { toast(e.message, 'error') }
    setAdding('')
  }

  return (
    <div className="agent">
      <div className="hero-bg">
        <div className="hero-top">
          <button className="pill-btn frost" onClick={openModels}>{model?.label} <ChevronDown size={16} /></button>
          {me.plan !== 'pro' && <button className="pill-btn pro" onClick={openPro}><Zap size={15} fill="currentColor" /> Pro olish</button>}
        </div>
        <div className="hero-center">
          <Mascot mood={timeMood()} size={128} className="float" />
          <h1>{greeting()}{me.first_name ? `, ${me.first_name}` : ''}!</h1>
          <p>Bugun nima qilamiz?</p>
        </div>
      </div>

      <div className="page overlap">
        <div className="cell-list raised">
          {HIGHLIGHTS.map((h) => (
            <Cell key={h.title} icon={<Icon as={h.icon} tone={h.tone} />} title={h.title} badge={h.badge}
                  subtitle={h.sub} onClick={() => openChat(h.draft)} />
          ))}
        </div>

        <button className="ask-bar" onClick={() => openChat('')}>
          <span>Riko'ga yozing…</span><span className="ask-send"><ArrowUp size={20} strokeWidth={2.5} /></span>
        </button>

        <Group title="Ko'nikmalar" subtitle="Bir bosishda har kuni ishlaydigan vazifa">
          {reminders === null ? <Skeleton rows={5} /> : SKILLS.map((s) => (
            <Cell key={s.key} icon={<Icon as={s.icon} tone={s.tone} />} title={s.title}
                  subtitle={<><span className="saves"><Zap size={12} fill="currentColor" />{s.saves}</span><span className="tag">{s.tag}</span></>}
                  onClick={() => addSkill(s)}
                  right={(
                    <span className={`plus ${added(s) ? 'on' : ''}`} aria-label={added(s) ? 'Yoqilgan' : "Qo'shish"}>
                      {adding === s.key ? <span className="spinner" style={{ width: 14, height: 14, margin: 0, borderWidth: 2 }} />
                        : added(s) ? <Check size={16} strokeWidth={3} /> : <Plus size={18} />}
                    </span>
                  )} />
          ))}
        </Group>

        {dialogs.length > 0 && (
          <Group title="Suhbatlar" action={<button className="link" onClick={() => push('dialogs')}>Hammasi</button>}>
            {dialogs.slice(0, 3).map((d) => (
              <Cell key={d.id} icon={<Icon as={d.source === 'telegram' ? Send : MessageCircle} tone="gray" />}
                    title={d.title} subtitle={d.source === 'telegram' ? 'Telegram chat' : 'Ilovada'}
                    onClick={() => openChat('', d.id)} />
            ))}
          </Group>
        )}
      </div>
    </div>
  )
}
