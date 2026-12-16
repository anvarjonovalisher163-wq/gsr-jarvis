import { useEffect, useState } from 'react'
import { api, haptic, payStars } from '../api'
import Mascot from '../components/Mascot'

const FEATURES = {
  basic: [['🧠', 'Riko Pro modeli va GPT'], ['◉', 'Har oy 300 kredit'], ['🌐', 'Saytlar va botlar 24/7 ishlaydi'], ['⏰', 'Cheksiz eslatmalar va ko\'nikmalar']],
  pro: [['🚀', 'Eng kuchli Riko Max modeli'], ['◉', 'Har oy 1200 kredit'], ['🎬', 'Ko\'proq rasm va video'], ['🌐', 'Saytlar va botlar 24/7 ishlaydi']],
}

export default function Paywall({ me, onBack, refresh, section }) {
  const [catalog, setCatalog] = useState(null)
  const [plan, setPlan] = useState('pro')
  const [paying, setPaying] = useState('')

  useEffect(() => {
    api('/api/catalog').then(setCatalog).catch(() => {})
    if (section === 'packs') setTimeout(() => document.getElementById('packs')?.scrollIntoView({ behavior: 'smooth' }), 300)
  }, [section])

  const buy = async (product) => {
    setPaying(product)
    try {
      const { link } = await api('/api/pay/invoice', { method: 'POST', body: { product } })
      const status = await payStars(link)
      if (status === 'paid') {
        haptic('heavy')
        setTimeout(refresh, 1500)
        setTimeout(refresh, 5000)
      }
    } catch (e) { alert(e.message) }
    setPaying('')
  }

  const p = catalog?.plans.find((x) => x.key === plan)
  const current = me.plan === plan && me.plan_active

  return (
    <div className="paywall">
      <header className="screen-head on-dark">
        <button className="round-btn" onClick={onBack}>‹</button>
        <b />
        <span className="round-btn ghost" />
      </header>
      <div className="pw-hero">
        <Mascot size={92} className="float" />
        <h1>Har qanday vazifani bajaraman</h1>
      </div>

      <div className="pw-card">
        <div className="seg">
          {catalog?.plans.map((x) => (
            <button key={x.key} className={plan === x.key ? 'on' : ''} onClick={() => setPlan(x.key)}>{x.title}</button>
          ))}
        </div>

        {p && (
          <div className="plan-option picked">
            <span className="small muted">{p.days} kun</span>
            <b className="plan-price">⭐ {p.stars}</b>
            <span className="small muted">≈ {Math.round(p.stars / p.days)} ⭐ / kun</span>
            <span className="check">✓</span>
          </div>
        )}

        <h4 className="pw-sub">Nimalar ochiladi:</h4>
        <ul className="features">
          {(FEATURES[plan] || []).map(([i, t]) => <li key={t}><span>{i}</span>{t}</li>)}
        </ul>

        <button className="btn violet wide big" disabled={!p || !!paying} onClick={() => buy(plan)}>
          {paying === plan ? '…' : current ? `Uzaytirish · ⭐ ${p?.stars}` : `Ulash · ⭐ ${p?.stars ?? ''} / oy`}
        </button>
        <p className="muted small center">Telegram Stars orqali. Avtomatik yechib olinmaydi.</p>
      </div>

      <div className="pw-card" id="packs">
        <h3>Kredit paketlari</h3>
        <p className="muted small">Rasm, video va saytlar uchun. Muddati tugamaydi. Hozir: ◉ {me.credits}</p>
        <div className="packs">
          {catalog?.packs.map((x) => (
            <button key={x.key} className="pack" disabled={!!paying} onClick={() => buy(x.key)}>
              <b>◉ {x.credits.toLocaleString('uz')}</b>
              <span className="pack-price">{paying === x.key ? '…' : `⭐ ${x.stars}`}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
