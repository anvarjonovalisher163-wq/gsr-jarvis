import { AlarmClock, Coins, Folder, Gift, Globe, Languages, MessageCircle, Sparkles } from 'lucide-react'
import { api } from '../api'
import Mascot from '../components/Mascot'
import { Cell, Group, Icon } from '../components/ui'
import { toast } from '../components/feedback'

const ZONES = ['Asia/Tashkent', 'Asia/Samarkand', 'Europe/Moscow', 'Asia/Almaty', 'Asia/Bishkek',
  'Asia/Dushanbe', 'Europe/Istanbul', 'Asia/Dubai', 'Asia/Seoul', 'Europe/London', 'America/New_York']

export default function Settings({ me, setMe, push, openPro, openModels }) {
  const model = me.models.find((m) => m.key === me.model_key)
  const questsLeft = me.quests.filter((q) => !q.done).length

  const setZone = async (tz) => {
    try { setMe(await api('/api/me', { method: 'PATCH', body: { timezone: tz } })); toast('Vaqt mintaqasi saqlandi', 'success') } catch (e) { toast(e.message, 'error') }
  }

  return (
    <div className="page">
      <div className="profile-head">
        <div className="avatar">{(me.first_name || '?')[0]}</div>
        <div>
          <h2>{me.first_name || 'Foydalanuvchi'}</h2>
          <span className="muted small">
            {me.plan_active ? `${me.plan_title} · ${me.days_left} kun qoldi` : 'Tarif faol emas'}
          </span>
        </div>
      </div>

      {me.plan !== 'pro' && (
        <button className="promo" onClick={openPro}>
          <span>
            <b>Riko Pro</b>
            <span className="small">Kuchli modellar, ko'proq kredit, saytlar va botlar 24/7</span>
            <span className="promo-btn">Pro'ni ulash</span>
          </span>
          <Mascot mood="cool_like" size={96} />
        </button>
      )}

      <Group title="Riko">
        <Cell icon={<Icon as={Folder} tone="blue" />} title="Loyihalarim" subtitle="Saytlar, taqdimotlar, botlar" onClick={() => push('projects')} />
        <Cell icon={<Icon as={AlarmClock} tone="orange" />} title="Eslatmalar va ko'nikmalar" onClick={() => push('reminders')} />
        <Cell icon={<Icon as={MessageCircle} tone="gray" />} title="Suhbatlar" onClick={() => push('dialogs')} />
      </Group>

      <Group title="Profil">
        <Cell icon={<Icon as={Coins} tone="yellow" />} title="Kreditlarim" value={me.credits}
              onClick={() => push('paywall', { section: 'packs' })} />
        {!me.quest_reward_claimed && (
          <Cell icon={<Icon as={Gift} tone="pink" />} title="Kredit ishlash"
                subtitle={questsLeft ? `${questsLeft} ta vazifa qoldi · +${me.quest_reward}` : 'Mukofotni oling!'}
                onClick={() => push('earn')} />
        )}
      </Group>

      <Group title="Ilova">
        <Cell icon={<Icon as={Sparkles} tone="violet" />} title="Model" value={model?.label} onClick={openModels} />
        <Cell icon={<Icon as={Globe} tone="cyan" />} title="Vaqt mintaqasi" chevron={false}
              right={(
                <select value={me.timezone} onChange={(e) => setZone(e.target.value)}>
                  {[...new Set([me.timezone, ...ZONES])].map((z) => <option key={z} value={z}>{z.split('/')[1].replace('_', ' ')}</option>)}
                </select>
              )} />
        <Cell icon={<Icon as={Languages} tone="indigo" />} title="Til" value="O'zbekcha" chevron={false} />
      </Group>
    </div>
  )
}
