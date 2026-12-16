import { useEffect, useRef, useState } from 'react'
import { api, haptic, openLink, streamChat } from '../api'
import RichText from '../components/RichText'
import Mascot from '../components/Mascot'

function Attachment({ a }) {
  if (a.kind === 'image') return <img className="att-img" src={a.url} alt="" onClick={() => openLink(a.url)} />
  if (a.kind === 'video') return <video className="att-img" src={a.url} controls playsInline />
  return (
    <button className="att-site" onClick={() => openLink(a.url)}>
      <span>🌐</span><span className="grow">{a.title || 'Sayt'}<span className="muted small block">{a.url}</span></span>›
    </button>
  )
}

export default function Chat({ me, dialogId: initialId, draft, onBack, refresh, openModels }) {
  const [dialogId, setDialogId] = useState(initialId)
  const [title, setTitle] = useState('Yangi suhbat')
  const [messages, setMessages] = useState([])
  const [text, setText] = useState(draft || '')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const bottom = useRef(null)
  const sentDraft = useRef(false)

  useEffect(() => {
    if (!initialId) return
    api(`/api/dialogs/${initialId}/messages`).then((r) => {
      setTitle(r.dialog.title)
      setMessages(r.messages)
    }).catch((e) => alert(e.message))
  }, [initialId])

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, status])

  const send = async (value) => {
    const body = (value ?? text).trim()
    if (!body || busy) return
    setBusy(true)
    setText('')
    haptic()
    let id = dialogId
    try {
      if (!id) { id = (await api('/api/dialogs', { method: 'POST' })).id; setDialogId(id) }
    } catch (e) { alert(e.message); setBusy(false); return }

    setMessages((m) => [...m, { id: `u${Date.now()}`, role: 'user', text: body, attachments: [] },
                              { id: 'live', role: 'assistant', text: '', attachments: [], live: true }])
    const patchLive = (fn) => setMessages((m) => m.map((x) => (x.id === 'live' ? fn(x) : x)))
    try {
      await streamChat(id, body, (ev) => {
        if (ev.type === 'text') { setStatus(''); patchLive((x) => ({ ...x, text: x.text + ev.delta })) }
        else if (ev.type === 'tool') setStatus(ev.status === 'start' ? `${ev.label}…` : ev.status === 'error' ? `⚠ ${ev.label}` : '')
        else if (ev.type === 'attachment') patchLive((x) => ({ ...x, attachments: [...x.attachments, ev] }))
        else if (ev.type === 'error') patchLive((x) => ({ ...x, text: x.text ? `${x.text}\n\n⚠ ${ev.message}` : `⚠ ${ev.message}` }))
      })
    } catch (e) {
      patchLive((x) => ({ ...x, text: `⚠ ${e.message}` }))
    }
    setMessages((m) => m.map((x) => (x.id === 'live' ? { ...x, id: `a${Date.now()}`, live: false } : x)))
    setStatus('')
    setBusy(false)
    if (title === 'Yangi suhbat') setTitle(body.slice(0, 60))
    refresh()
  }

  // a draft coming from the home screen is sent right away
  useEffect(() => {
    if (draft && !initialId && !sentDraft.current && !draft.endsWith(' ')) {
      sentDraft.current = true
      send(draft)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="chat">
      <header className="chat-head">
        <button className="round-btn" onClick={onBack}>‹</button>
        <div className="grow center">
          <b className="ellipsis">{title}</b>
          <button className="model-link" onClick={openModels}>
            {me.models.find((m) => m.key === me.model_key)?.label} ⌄ · ◉ {me.credits}
          </button>
        </div>
        <span className="round-btn ghost" />
      </header>
      <div className="messages">
        {messages.length === 0 && (
          <div className="chat-empty">
            <Mascot size={88} className="float" />
            <p className="muted center">Vazifangizni yozing: eslatma, rasm, sayt, taqdimot yoki istalgan savol.</p>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`bubble ${m.role}`}>
            {m.text ? <RichText text={m.text} /> : m.live && !status ? <span className="typing"><i /><i /><i /></span> : null}
            {m.attachments?.map((a, i) => <Attachment key={i} a={a} />)}
          </div>
        ))}
        {status && <div className="status-pill">{status}</div>}
        <div ref={bottom} />
      </div>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send() }}>
        <textarea rows={1} placeholder="Xabar…" value={text} onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); send() } }} />
        <button className="btn primary round" disabled={busy || !text.trim()}>↑</button>
      </form>
    </div>
  )
}
