import { Bot, Globe, Pencil, Presentation, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, haptic, openLink } from '../api'
import { Cell, Group, Icon, Screen } from '../components/ui'
import { Skeleton, confirmSheet, toast } from '../components/feedback'
import Mascot from '../components/Mascot'

const KIND = { site: [Globe, 'blue', 'Sayt'], presentation: [Presentation, 'yellow', 'Taqdimot'], bot: [Bot, 'green', 'Bot'] }

function BotForm({ onDone, onCancel }) {
  const [token, setToken] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try { onDone(await api('/api/projects/bot', { method: 'POST', body: { token: token.trim(), description } })) }
    catch (err) { toast(err.message, 'error') }
    setBusy(false)
  }

  return (
    <form className="card-form" onSubmit={submit}>
      <h3>Telegram bot yasash</h3>
      <ol className="muted small steps">
        <li>@BotFather ga yozing va <code>/newbot</code> bilan bot oching.</li>
        <li>U bergan tokenni pastga qo'ying. Token shifrlangan holda saqlanadi.</li>
        <li>Bot nima qilishini batafsil yozing: kimga xizmat qiladi, narxlar, ish vaqti, kontaktlar.</li>
      </ol>
      <input placeholder="123456789:AA..." value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" />
      <textarea rows={5} placeholder="Masalan: Bu bot mening gul do'konim yordamchisi. Guldastalar 150 000 so'mdan…"
                value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="row gap">
        <button type="button" className="btn" onClick={onCancel}>Bekor</button>
        <button className="btn primary grow" disabled={busy || token.length < 20 || description.length < 20}>
          {busy ? 'Ulanmoqda…' : 'Botni yaratish'}
        </button>
      </div>
      <p className="muted small">Bot har bir javob uchun 1 kredit sarflaydi va tarif faol bo'lganda ishlaydi.</p>
    </form>
  )
}

export default function Projects({ onBack, refresh, openChat }) {
  const [items, setItems] = useState(null)
  const [botForm, setBotForm] = useState(false)

  const load = () => api('/api/projects').then(setItems).catch(() => setItems([]))
  useEffect(() => { load() }, [])

  const remove = async (p) => {
    if (!(await confirmSheet({ title: `«${p.title}» o'chirilsinmi?`, text: "Sayt yoki bot darhol to'xtaydi.", ok: "O'chirish", danger: true }))) return
    await api(`/api/projects/${p.id}`, { method: 'DELETE' }).then(() => toast("O'chirildi", 'success')).catch((e) => toast(e.message, 'error'))
    load()
  }

  return (
    <Screen title="Loyihalarim" onBack={onBack}>
      <p className="muted small">Riko yasagan saytlar, taqdimotlar va botlar. Tarif faol ekan, ular 24/7 ishlaydi.</p>
      {botForm ? (
        <BotForm onCancel={() => setBotForm(false)}
                 onDone={() => { setBotForm(false); haptic('heavy'); load(); refresh() }} />
      ) : (
        <div className="new-grid">
          <button className="new-card" onClick={() => openChat('Menga bir sahifali sayt yasab ber: ')}><Icon as={Globe} tone="blue" />Sayt</button>
          <button className="new-card" onClick={() => openChat('Shu mavzuda taqdimot tayyorla: ')}><Icon as={Presentation} tone="yellow" />Taqdimot</button>
          <button className="new-card" onClick={() => setBotForm(true)}><Icon as={Bot} tone="green" />Bot</button>
        </div>
      )}
      {items === null ? <Skeleton rows={3} /> : items.length === 0 ? (
        <div className="empty"><Mascot mood="notes" size={110} />Hali loyiha yo'q. Yuqoridan birini tanlang.</div>
      ) : (
        <Group>
          {items.map((p) => {
            const [icon, tone, label] = KIND[p.kind]
            return (
              <Cell key={p.id} icon={<Icon as={icon} tone={tone} />} title={p.title}
                    subtitle={`${label} · ${p.kind === 'bot' ? `@${p.bot_username}` : p.url.replace(/^https?:\/\//, '')}`}
                    onClick={() => openLink(p.url)}
                    right={(
                      <span className="row">
                        {p.kind !== 'bot' && <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openChat(`#${p.id} raqamli «${p.title}» loyihasiga o'zgartirish: `) }} aria-label="Tahrirlash"><Pencil size={18} /></button>}
                        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); remove(p) }} aria-label="O'chirish"><Trash2 size={18} /></button>
                      </span>
                    )} />
            )
          })}
        </Group>
      )}
    </Screen>
  )
}
