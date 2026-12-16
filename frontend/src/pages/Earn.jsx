import { Bot, Check, Clapperboard, Gift, Globe, Palette, Presentation } from 'lucide-react'
import { useState } from 'react'
import { api, haptic } from '../api'
import { Icon, Screen } from '../components/ui'
import Mascot from '../components/Mascot'
import { toast } from '../components/feedback'

const INFO = {
  site: { icon: Globe, tone: 'blue', title: 'Sayt yasang', sub: 'Riko bir sahifali sayt yasab beradi', btn: 'Sayt yasash', draft: 'Menga bir sahifali sayt yasab ber: ' },
  presentation: { icon: Presentation, tone: 'yellow', title: 'Taqdimot tayyorlang', sub: 'Istalgan mavzuda slaydlar', btn: 'Taqdimot', draft: 'Shu mavzuda taqdimot tayyorla: ' },
  image: { icon: Palette, tone: 'pink', title: 'Rasm yarating', sub: 'Studiyada yoki chatda', btn: 'Rasm yaratish', create: 'image' },
  video: { icon: Clapperboard, tone: 'violet', title: 'Video yarating', sub: '5 soniyalik video', btn: 'Video yaratish', create: 'video' },
  bot: { icon: Bot, tone: 'green', title: 'Telegram bot ulang', sub: '@BotFather tokeni bilan', btn: 'Bot yasash', screen: 'projects' },
}

export default function Earn({ me, setMe, onBack, openChat, push }) {
  const [busy, setBusy] = useState(false)
  const done = me.quests.filter((q) => q.done).length

  const claim = async () => {
    setBusy(true)
    try { const r = await api('/api/quests/claim', { method: 'POST' }); setMe(r.me); haptic('heavy'); toast(`+${me.quest_reward} kredit qo'shildi`, 'success') }
    catch (e) { toast(e.message, 'error') }
    setBusy(false)
  }

  const go = (info) => (info.screen ? push(info.screen) : info.create ? push('create', { kind: info.create }) : openChat(info.draft))

  return (
    <Screen title="Kredit ishlash" onBack={onBack}>
      <div className="earn-head">
        <Mascot mood={me.quest_reward_claimed ? 'clapping' : 'celebration'} size={96} className="earn-mascot" />
        <b>+{me.quest_reward} kredit</b>
        <span className="muted small">Riko'ning 5 ta imkoniyatini sinab ko'ring · {done}/{me.quests.length}</span>
        <div className="progress"><i style={{ width: `${(done / me.quests.length) * 100}%` }} /></div>
        <button className="btn primary wide" disabled={busy || done < me.quests.length || me.quest_reward_claimed} onClick={claim}>
          {me.quest_reward_claimed ? <><Check size={18} /> Olingan</> : <><Gift size={18} /> Mukofotni olish</>}
        </button>
      </div>
      {me.quests.map((q) => {
        const info = INFO[q.key]
        return (
          <div key={q.key} className="task-card">
            <div className="row gap">
              <Icon as={info.icon} tone={info.tone} />
              <span className="grow"><b>{info.title}</b><span className="muted small block">{info.sub}</span></span>
            </div>
            <button className={`btn wide ${q.done ? '' : 'primary'}`} disabled={q.done} onClick={() => go(info)}>
              {q.done ? <><Check size={18} /> Bajarildi</> : info.btn}
            </button>
          </div>
        )
      })}
    </Screen>
  )
}
