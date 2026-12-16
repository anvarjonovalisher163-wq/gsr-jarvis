import { useEffect, useState } from 'react'
import { api, openLink } from '../api'
import { Cell, Icon } from '../components/ui'
import { TEMPLATES } from '../templates'

export function TemplateCard({ t, onClick, tall }) {
  return (
    <button className={`tpl ${tall ? 'tall' : ''}`} onClick={onClick}
            style={{ background: `linear-gradient(160deg, ${t.grad[0]}, ${t.grad[1]})` }}>
      <span className="tpl-emoji">{t.emoji}</span>
      {t.kind === 'video' && <span className="tpl-kind">▶</span>}
      <span className="tpl-title">{t.title}</span>
    </button>
  )
}

export default function Imagine({ me, push }) {
  const [items, setItems] = useState([])

  useEffect(() => {
    const load = () => api('/api/studio').then(setItems).catch(() => {})
    load()
    const t = setInterval(() => { if (document.visibilityState === 'visible') load() }, 10000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="page">
      <div className="balance-card">
        <div>
          <span className="muted small">Kreditlarim</span>
          <b className="balance">◉ {me.credits}</b>
        </div>
        <button className="btn primary small" onClick={() => push('paywall', { section: 'packs' })}>To'ldirish</button>
      </div>

      <div className="cell-list">
        <Cell icon={<Icon bg="#e8f1ff">🖼️</Icon>} title="Rasm yaratish" onClick={() => push('create', { kind: 'image' })} />
        <Cell icon={<Icon bg="#f1ecff">🎬</Icon>} title="Video yaratish" onClick={() => push('create', { kind: 'video' })} />
      </div>

      <div className="group-head"><h3>Shablonlar</h3></div>
      <div className="tpl-grid">
        {TEMPLATES.map((t, i) => (
          <TemplateCard key={t.key} t={t} tall={i % 5 === 3 || i % 5 === 4}
                        onClick={() => push('create', { kind: t.kind, template: t.key })} />
        ))}
      </div>

      {items.length > 0 && (
        <>
          <div className="group-head"><h3>Mening ishlarim</h3></div>
          <div className="gallery">
            {items.map((g) => (
              <div key={g.id} className="tile" onClick={() => g.url && openLink(g.url)}>
                {g.status === 'done' && g.kind === 'image' && <img src={g.url} alt={g.prompt} loading="lazy" />}
                {g.status === 'done' && g.kind === 'video' && <video src={g.url} muted playsInline loop autoPlay />}
                {g.status === 'pending' && <div className="tile-wait"><div className="spinner" /><span className="small">Tayyorlanmoqda</span></div>}
                {g.status === 'failed' && <div className="tile-wait"><span className="small">⚠ Yaratilmadi</span></div>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
