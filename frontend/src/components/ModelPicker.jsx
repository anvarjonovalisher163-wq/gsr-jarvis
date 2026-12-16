import { useState } from 'react'
import { api, haptic } from '../api'

export default function ModelPicker({ me, onMe }) {
  const [busy, setBusy] = useState(false)

  const pick = async (m) => {
    if (m.locked) { alert(`${m.label} yuqoriroq tarifda ochiladi. Profil bo'limiga o'ting.`); return }
    if (m.key === me.model_key) return
    setBusy(true)
    try { onMe(await api('/api/me', { method: 'PATCH', body: { model_key: m.key } })); haptic() }
    catch (e) { alert(e.message) }
    setBusy(false)
  }

  return (
    <section>
      <h3 className="section-title">Model</h3>
      <div className="models">
        {me.models.map((m) => (
          <button key={m.key} disabled={busy}
                  className={`model ${m.key === me.model_key ? 'selected' : ''} ${m.locked ? 'locked' : ''}`}
                  onClick={() => pick(m)}>
            <span className="model-top">
              <span className="muted small">{m.cost} kr / xabar</span>
              {m.locked ? <span className="tag">🔒 Pro</span> : m.key === me.model_key && <span className="tick">✓</span>}
            </span>
            <b>{m.label}</b>
            <span className="muted small">{m.tagline}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
