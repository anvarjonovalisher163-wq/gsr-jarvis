import { useEffect, useState } from 'react'
import { api, haptic, openLink } from '../api'

const KIND = { site: '🌐 Sayt', presentation: '📊 Taqdimot', bot: '🤖 Bot' }

function BotForm({ onDone, onCancel }) {
  const [token, setToken] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try { onDone(await api('/api/projects/bot', { method: 'POST', body: { token: token.trim(), description } })) }
    catch (err) { alert(err.message) }
    setBusy(false)
  }

  return (
    <form className="card stack" onSubmit={submit}>
      <h3>Telegram bot yasash</h3>
      <ol className="muted small steps">
        <li>@BotFather ga yozing va <code>/newbot</code> buyrug'i bilan bot oching.</li>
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

export default function Projects({ refreshMe, openChat }) {
  const [items, setItems] = useState(null)
  const [botForm, setBotForm] = useState(false)

  const load = () => api('/api/projects').then(setItems).catch(() => setItems([]))
  useEffect(() => { load() }, [])

  const remove = async (p) => {
    if (!confirm(`«${p.title}» o'chirilsinmi?`)) return
    await api(`/api/projects/${p.id}`, { method: 'DELETE' }).catch((e) => alert(e.message))
    load()
  }

  return (
    <div className="stack">
      <h1>Loyihalar</h1>
      <p className="muted">Riko yasagan saytlar, taqdimotlar va botlar. Tarif faol ekan, ular 24/7 ishlaydi.</p>

      {botForm ? (
        <BotForm onCancel={() => setBotForm(false)}
                 onDone={() => { setBotForm(false); haptic('heavy'); load(); refreshMe() }} />
      ) : (
        <div className="new-grid">
          <button className="new-card" onClick={() => openChat(null, 'Menga bir sahifali sayt yasab ber: ')}>
            <span>🌐</span>Sayt
          </button>
          <button className="new-card" onClick={() => openChat(null, 'Shu mavzuda taqdimot tayyorla: ')}>
            <span>📊</span>Taqdimot
          </button>
          <button className="new-card" onClick={() => setBotForm(true)}><span>🤖</span>Telegram bot</button>
        </div>
      )}

      {items === null ? <div className="spinner" /> : items.length === 0 ? (
        <p className="muted center pad">Hali loyiha yo'q.</p>
      ) : (
        <ul className="list card">
          {items.map((p) => (
            <li key={p.id}>
              <span className="grow" onClick={() => openLink(p.url)}>
                {p.title}
                <span className="muted small block">{KIND[p.kind]} · {p.kind === 'bot' ? `@${p.bot_username}` : p.url.replace('https://', '')}</span>
              </span>
              {p.kind !== 'bot' && (
                <button className="icon-btn" title="O'zgartirish"
                        onClick={() => openChat(null, `#${p.id} raqamli «${p.title}» loyihasiga o'zgartirish: `)}>✎</button>
              )}
              <button className="icon-btn" title="O'chirish" onClick={() => remove(p)}>🗑</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
