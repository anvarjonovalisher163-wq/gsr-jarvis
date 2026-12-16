// Toasts and a confirm sheet, replacing the browser's alert()/confirm(),
// which look foreign inside Telegram.
import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { haptic, tg } from '../api'

const listeners = new Set()
let seq = 0

export function toast(text, type = 'info') {
  const item = { id: ++seq, text, type }
  listeners.forEach((fn) => fn(item))
  try { tg?.HapticFeedback?.notificationOccurred(type === 'error' ? 'error' : type === 'success' ? 'success' : 'warning') } catch { /* outside Telegram */ }
}

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info }

export function Toaster() {
  const [items, setItems] = useState([])
  useEffect(() => {
    const add = (item) => {
      setItems((xs) => [...xs.slice(-2), item])
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== item.id)), 3200)
    }
    listeners.add(add)
    return () => listeners.delete(add)
  }, [])
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => {
        const I = ICONS[t.type] || Info
        return <div key={t.id} className={`toast ${t.type}`}><I size={18} />{t.text}</div>
      })}
    </div>
  )
}

const confirmListeners = new Set()

/** await confirmSheet({ title, text, ok: "O'chirish", danger: true }) -> true | false */
export function confirmSheet(opts) {
  return new Promise((resolve) => confirmListeners.forEach((fn) => fn({ ...opts, resolve })))
}

export function ConfirmHost() {
  const [req, setReq] = useState(null)
  useEffect(() => {
    const open = (r) => { setReq(r); haptic('light') }
    confirmListeners.add(open)
    return () => confirmListeners.delete(open)
  }, [])
  if (!req) return null
  const done = (v) => { req.resolve(v); setReq(null) }
  return (
    <div className="sheet-backdrop" onClick={() => done(false)}>
      <div className="sheet confirm" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>{req.title}</h3>
        {req.text && <p className="muted">{req.text}</p>}
        <button className={`btn wide big ${req.danger ? 'danger' : 'primary'}`} onClick={() => done(true)}>{req.ok || 'Ha'}</button>
        <button className="btn wide big ghost" onClick={() => done(false)}>Bekor qilish</button>
      </div>
    </div>
  )
}

export function Skeleton({ rows = 3 }) {
  return (
    <div className="cell-list" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="cell">
          <span className="sk sk-ico" />
          <span className="cell-body"><span className="sk sk-line" /><span className="sk sk-line short" /></span>
        </div>
      ))}
    </div>
  )
}
