import { useState } from 'react'
import { api, haptic } from '../api'
import { Check, Crown, Zap, Rocket, Bot } from 'lucide-react'
import { Icon, Sheet } from './ui'
import { toast } from './feedback'

const MODEL_ICON = { lite: Zap, pro: Rocket, max: Crown, gpt: Bot }
const MODEL_TONE = { lite: 'blue', pro: 'violet', max: 'orange', gpt: 'green' }

export default function ModelSheet({ me, setMe, openPro, onClose }) {
  const [busy, setBusy] = useState(false)
  const pick = async (m) => {
    if (m.locked) { onClose(); openPro(); return }
    setBusy(true)
    try { setMe(await api('/api/me', { method: 'PATCH', body: { model_key: m.key } })); haptic(); onClose() }
    catch (e) { toast(e.message, 'error') }
    setBusy(false)
  }
  return (
    <Sheet onClose={onClose}>
      <h3 className="sheet-title">Model</h3>
      <div className="cell-list">
        {me.models.map((m) => (
          <button key={m.key} className="cell tappable" disabled={busy} onClick={() => pick(m)}>
            <Icon as={MODEL_ICON[m.key] || Zap} tone={MODEL_TONE[m.key] || 'blue'} />
            <span className="cell-body">
              <span className="cell-title">{m.label}{m.locked && <span className="badge pro">PRO</span>}</span>
              <span className="cell-sub">{m.tagline} · {m.cost} kredit / xabar</span>
            </span>
            {m.key === me.model_key && <span className="check"><Check size={20} strokeWidth={3} /></span>}
          </button>
        ))}
      </div>
    </Sheet>
  )
}
