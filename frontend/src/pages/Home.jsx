import { useEffect, useState } from 'react'
import { api, haptic } from '../api'
import Logo from '../components/Logo'
import ModelPicker from '../components/ModelPicker'

const QUEST_INFO = {
  site: { title: 'Sayt yasash', draft: "Menga bir sahifali sayt yasab ber: " },
  bot: { title: 'Telegram bot yasash', goto: 'projects' },
  presentation: { title: 'Taqdimot yasash', draft: 'Shu mavzuda taqdimot tayyorla: ' },
  image: { title: 'Rasm yaratish', draft: 'Rasm chizib ber: ' },
  video: { title: 'Video yaratish', goto: 'studio' },
}

const IDEAS = [
  'Ertaga 9:00 da dori ichishni eslat',
  'Har tong 8:00 da dollar va BTC kursini yubor',
  'Har 2 soatda suv ichishni eslatib tur',
  'Har kuni kechqurun kunim qanday o\'tganini so\'ra',
]

function relTime(iso) {
  const d = new Date(iso + 'Z')
  const mins = Math.round((Date.now() - d) / 60000)
  if (mins < 2) return 'hozir'
  if (mins < 60) return `${mins} daq oldin`
  if (mins < 1440) return `${Math.round(mins / 60)} soat oldin`
  return d.toLocaleDateString('uz')
}

export default function Home({ me, onMe, openChat, goto }) {
  const [dialogs, setDialogs] = useState([])
  const [text, setText] = useState('')
  const [claiming, setClaiming] = useState(false)
  const done = me.quests.filter((q) => q.done).length

  useEffect(() => { api('/api/dialogs').then(setDialogs).catch(() => {}) }, [])

  const start = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    haptic()
    openChat(null, text.trim())
  }

  const claim = async () => {
    setClaiming(true)
    try { const r = await api('/api/quests/claim', { method: 'POST' }); onMe(r.me); haptic('heavy') }
    catch (e) { alert(e.message) }
    setClaiming(false)
  }

  return (
    <div className="stack">
      <header className="hero">
        <div>
          <p className="muted">Salom, {me.first_name || "do'stim"}</p>
          <h1>Nima <em>qilamiz?</em></h1>
        </div>
        <Logo size={84} />
      </header>

      <form className="composer big" onSubmit={start}>
        <textarea rows={2} placeholder="Riko'ga vazifa yozing…" value={text}
                  onChange={(e) => setText(e.target.value)} />
        <button className="btn primary" disabled={!text.trim()}>Yuborish</button>
      </form>

      <div className="chips">
        {IDEAS.map((idea) => (
          <button key={idea} className="chip" onClick={() => openChat(null, idea)}>{idea}</button>
        ))}
      </div>

      {!me.quest_reward_claimed && (
        <section className="card">
          <div className="row between">
            <h3>Riko'ni sinab ko'ring</h3>
            <span className="muted">{done} / {me.quests.length}</span>
          </div>
          <ul className="list">
            {me.quests.map((q, i) => {
              const info = QUEST_INFO[q.key]
              return (
                <li key={q.key} className={q.done ? 'done' : ''}
                    onClick={() => (info.goto ? goto(info.goto) : openChat(null, info.draft))}>
                  <span className="num">{q.done ? '✓' : i + 1}</span>
                  <span className="grow">{info.title}</span>
                  <span className="chev">›</span>
                </li>
              )
            })}
          </ul>
          <button className="btn wide" disabled={done < me.quests.length || claiming} onClick={claim}>
            ✦ +{me.quest_reward} kredit olish
          </button>
        </section>
      )}

      <section className="card">
        <div className="row between">
          <h3>Kredit</h3>
          <span className="big-num">{me.credits}</span>
        </div>
        <p className="muted small">
          {me.plan_active ? `${me.plan_title} tarifi · ${me.days_left} kun qoldi` : 'Tarif faol emas'}
        </p>
      </section>

      <ModelPicker me={me} onMe={onMe} />

      {dialogs.length > 0 && (
        <section>
          <h3 className="section-title">Davom ettirish</h3>
          <ul className="list card">
            {dialogs.slice(0, 5).map((d) => (
              <li key={d.id} onClick={() => openChat(d.id)}>
                <span className="num">💬</span>
                <span className="grow">
                  {d.title}
                  <span className="muted small block">{d.source === 'telegram' ? 'Telegram chat · ' : ''}{relTime(d.updated_at)}</span>
                </span>
                <span className="chev">›</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
