import { useEffect, useState } from 'react'
import { api, haptic, payStars } from '../api'

const ZONES = ['Asia/Tashkent', 'Asia/Samarkand', 'Europe/Moscow', 'Asia/Almaty', 'Asia/Bishkek',
  'Asia/Dushanbe', 'Europe/Istanbul', 'Asia/Dubai', 'Asia/Seoul', 'Europe/London', 'America/New_York']

export default function Profile({ me, onMe, refreshMe }) {
  const [catalog, setCatalog] = useState(null)
  const [reminders, setReminders] = useState([])
  const [paying, setPaying] = useState('')

  const loadReminders = () => api('/api/reminders').then(setReminders).catch(() => {})
  useEffect(() => {
    api('/api/catalog').then(setCatalog).catch(() => {})
    loadReminders()
  }, [])

  const buy = async (product) => {
    setPaying(product)
    try {
      const { link } = await api('/api/pay/invoice', { method: 'POST', body: { product } })
      const status = await payStars(link)
      if (status === 'paid') {
        haptic('heavy')
        // the bot credits the account when Telegram confirms the payment
        setTimeout(refreshMe, 1500)
        setTimeout(refreshMe, 5000)
      }
    } catch (e) { alert(e.message) }
    setPaying('')
  }

  const cancelReminder = async (r) => {
    await api(`/api/reminders/${r.id}`, { method: 'DELETE' }).catch((e) => alert(e.message))
    loadReminders()
  }

  const setZone = async (tz) => {
    try { onMe(await api('/api/me', { method: 'PATCH', body: { timezone: tz } })) } catch (e) { alert(e.message) }
  }

  return (
    <div className="stack">
      <header className="row gap">
        <div className="avatar">{(me.first_name || '?')[0]}</div>
        <div>
          <h2>{me.first_name}</h2>
          <span className="muted small">{me.plan_title}{me.plan_until ? ` · ${new Date(me.plan_until + 'Z').toLocaleDateString('uz')} gacha` : ''}</span>
        </div>
      </header>

      <section className="card">
        <div className="row between"><h3>Kreditlar</h3><span className="big-num">{me.credits}</span></div>
        <p className="muted small">Tarifdan: {me.plan_credits} · Sotib olingan: {me.extra_credits}</p>
        {catalog && (
          <ul className="list">
            {catalog.packs.map((p) => (
              <li key={p.key}>
                <span className="grow">✦ {p.credits.toLocaleString('uz')}</span>
                <button className="btn small" disabled={!!paying} onClick={() => buy(p.key)}>
                  {paying === p.key ? '…' : `⭐ ${p.stars}`}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {catalog && catalog.plans.map((p) => (
        <section key={p.key} className={`card plan ${me.plan === p.key && me.plan_active ? 'current' : ''}`}>
          <div className="row between">
            <h3>{p.title}</h3>
            <span><b className="big-num">⭐ {p.stars}</b><span className="muted small"> / {p.days} kun</span></span>
          </div>
          <ul className="muted small bullets">
            <li>Har oy {p.credits} kredit</li>
            <li>Modellar: {p.models.map((k) => me.models.find((m) => m.key === k)?.label).filter(Boolean).join(', ')}</li>
            <li>Saytlar va botlar 24/7 ishlaydi</li>
          </ul>
          <button className="btn primary wide" disabled={!!paying} onClick={() => buy(p.key)}>
            {me.plan === p.key && me.plan_active ? 'Uzaytirish' : 'Ulash'}
          </button>
        </section>
      ))}

      <section className="card">
        <h3>Eslatmalar</h3>
        {reminders.length === 0 ? <p className="muted small">Faol eslatma yo'q. Chatda «ertaga 9:00 da eslat» deb yozing.</p> : (
          <ul className="list">
            {reminders.map((r) => (
              <li key={r.id}>
                <span className="grow">{r.text}<span className="muted small block">{r.next_run} · {r.repeat}{r.mode === 'agent' ? ' · Riko bajaradi' : ''}</span></span>
                <button className="icon-btn" onClick={() => cancelReminder(r)}>✕</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h3>Sozlamalar</h3>
        <label className="row between">
          <span>Vaqt mintaqasi</span>
          <select value={me.timezone} onChange={(e) => setZone(e.target.value)}>
            {[...new Set([me.timezone, ...ZONES])].map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </label>
      </section>
    </div>
  )
}
