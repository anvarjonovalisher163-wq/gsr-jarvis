import { useState } from 'react'
import { api, haptic } from '../api'
import { Sheet } from './ui'

export default function ModelSheet({ me, setMe, openPro, onClose }) {
  const [busy, setBusy] = useState(false)
  const pick = async (m) => {
    if (m.locked) { onClose(); openPro(); return }
    setBusy(true)
    try { setMe(await api('/api/me', { method: 'PATCH', body: { model_key: m.key } })); haptic(); onClose() }
    catch (e) { alert(e.message) }
    setBusy(false)
  }
  return (
    <Sheet onClose={onClose}>
      <h3 className="sheet-title">Model</h3>
      <div className="cell-list">
        {me.models.map((m) => (
          <button key={m.key} className="cell" disabled={busy} onClick={() => pick(m)}>
            <span className="cell-body">
              <span className="cell-title">{m.label}{m.locked && <span className="badge pro">PRO</span>}</span>
              <span className="cell-sub">{m.tagline} · {m.cost} kredit / xabar</span>
            </span>
            {m.key === me.model_key && <span className="check">✓</span>}
          </button>
        ))}
      </div>
    </Sheet>
  )
}
