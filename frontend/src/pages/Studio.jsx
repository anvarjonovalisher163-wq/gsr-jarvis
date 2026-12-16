import { useEffect, useState } from 'react'
import { api, haptic, openLink } from '../api'

export default function Studio({ me, refreshMe }) {
  const [items, setItems] = useState([])
  const [kind, setKind] = useState('image')
  const [aspect, setAspect] = useState('square')
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [costs, setCosts] = useState({})

  const load = () => api('/api/studio').then(setItems).catch(() => {})
  useEffect(() => {
    load()
    api('/api/catalog').then((c) => setCosts(c.costs)).catch(() => {})
  }, [])
  // poll while a video is cooking
  useEffect(() => {
    if (!items.some((g) => g.status === 'pending')) return
    const t = setInterval(load, 8000)
    return () => clearInterval(t)
  }, [items])

  const create = async (e) => {
    e.preventDefault()
    if (prompt.trim().length < 3) return
    setBusy(true)
    try {
      const g = await api('/api/studio', { method: 'POST', body: { kind, prompt: prompt.trim(), aspect } })
      setItems((x) => [g, ...x])
      setPrompt('')
      haptic('medium')
      refreshMe()
    } catch (err) { alert(err.message) }
    setBusy(false)
  }

  return (
    <div className="stack">
      <header className="row between">
        <h1>Studiya</h1>
        <span className="pill">✦ {me.credits}</span>
      </header>

      <div className="grid">
        {items.length === 0 && <p className="muted center pad wide-cell">Bu yerda rasm va videolaringiz chiqadi — chatda yaratilganlari ham.</p>}
        {items.map((g) => (
          <div key={g.id} className="tile" onClick={() => g.url && openLink(g.url)}>
            {g.status === 'done' && g.kind === 'image' && <img src={g.url} alt={g.prompt} loading="lazy" />}
            {g.status === 'done' && g.kind === 'video' && <video src={g.url} muted playsInline loop autoPlay />}
            {g.status === 'pending' && <div className="tile-wait"><div className="spinner" /><span className="small">Tayyorlanmoqda</span></div>}
            {g.status === 'failed' && <div className="tile-wait"><span className="small">⚠ Yaratilmadi</span></div>}
          </div>
        ))}
      </div>

      <form className="card studio-form" onSubmit={create}>
        <div className="seg">
          <button type="button" className={kind === 'image' ? 'on' : ''} onClick={() => setKind('image')}>Rasm</button>
          <button type="button" className={kind === 'video' ? 'on' : ''} onClick={() => setKind('video')}>Video</button>
        </div>
        <textarea rows={3} placeholder={kind === 'image' ? 'Nimani chizay?' : 'Videoda nima bo\'lsin?'}
                  value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        {kind === 'image' && (
          <div className="seg small">
            {[['square', '1:1'], ['portrait', '2:3'], ['landscape', '3:2']].map(([k, l]) => (
              <button type="button" key={k} className={aspect === k ? 'on' : ''} onClick={() => setAspect(k)}>{l}</button>
            ))}
          </div>
        )}
        <button className="btn primary wide" disabled={busy || prompt.trim().length < 3}>
          {busy ? 'Yaratilmoqda…' : `Yaratish · ${costs[kind] ?? ''} kredit`}
        </button>
      </form>
    </div>
  )
}
