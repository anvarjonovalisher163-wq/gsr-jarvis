import { AlarmClock, Brain, Check, Clapperboard, Coins, Globe, Rocket, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, haptic, payStars } from '../api'
import Mascot from '../components/Mascot'
import { BackButton, Icon } from '../components/ui'
import { toast } from '../components/feedback'

const FEATURES = {
  basic: [[Brain, 'blue', 'Riko Pro modeli va GPT'], [Coins, 'yellow', 'Har oy 300 kredit'], [Globe, 'green', 'Saytlar va botlar 24/7 ishlaydi'], [AlarmClock, 'orange', 'Cheksiz eslatmalar va ko\'nikmalar']],
  pro: [[Rocket, 'violet', 'Eng kuchli Riko Max modeli'], [Coins, 'yellow', 'Har oy 1200 kredit'], [Clapperboard, 'pink', 'Ko\'proq rasm va video'], [Globe, 'green', 'Saytlar va botlar 24/7 ishlaydi']],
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
        toast("To'lov qabul qilindi, rahmat!", 'success')
        setTimeout(refresh, 1500)
        setTimeout(refresh, 5000)
      }
    } catch (e) { toast(e.message, 'error') }
    setPaying('')
  }

  const p = catalog?.plans.find((x) => x.key === plan)
  const current = me.plan === plan && me.plan_active

  return (
    <div className="paywall">
      <header className="screen-head on-dark">
        <BackButton dark onClick={onBack} />
        <b />
        <span className="round-btn ghost" />
      </header>
      <div className="pw-hero">
        <Mascot mood="trophy" size={124} className="float" />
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
            <b className="plan-price"><Star className="star" size={22} />{p.stars}</b>
            <span className="small muted">≈ {Math.round(p.stars / p.days)} Stars / kun</span>
            <span className="check"><Check size={15} strokeWidth={3} /></span>
          </div>
        )}

        <h4 className="pw-sub">Nimalar ochiladi:</h4>
        <ul className="features">
          {(FEATURES[plan] || []).map(([I, tone, t]) => <li key={t}><Icon as={I} tone={tone} />{t}</li>)}
        </ul>

        <button className="btn violet wide big" disabled={!p || !!paying} onClick={() => buy(plan)}>
          {paying === plan ? 'Kutilmoqda…' : <><Star size={18} fill="currentColor" />{current ? `Uzaytirish · ${p?.stars}` : `Ulash · ${p?.stars ?? ''} / oy`}</>}
        </button>
        <p className="muted small center">Telegram Stars orqali. Avtomatik yechib olinmaydi.</p>
      </div>

      <div className="pw-card" id="packs">
        <h3>Kredit paketlari</h3>
        <p className="muted small">Rasm, video va saytlar uchun. Muddati tugamaydi. Hozir: {me.credits} kredit</p>
        <div className="packs">
          {catalog?.packs.map((x) => (
            <button key={x.key} className="pack" disabled={!!paying} onClick={() => buy(x.key)}>
              <b><Coins className="coin" size={18} />{x.credits.toLocaleString('uz')}</b>
              <span className="pack-price">{paying === x.key ? '…' : <><Star className="star" size={14} />{x.stars}</>}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
