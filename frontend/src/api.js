export const tg = window.Telegram?.WebApp
const devUser = import.meta.env.VITE_DEV_USER

function headers() {
  const h = { 'Content-Type': 'application/json' }
  if (tg?.initData) h['X-Telegram-Init-Data'] = tg.initData
  else if (devUser) h['X-Dev-User'] = devUser
  return h
}

function errorFrom(status, data) {
  const d = data?.detail
  const msg = typeof d === 'string' ? d : d?.message || 'Xatolik yuz berdi'
  const e = new Error(msg)
  e.status = status
  e.detail = d
  return e
}

export async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch(path, { method, headers: headers(), body: body ? JSON.stringify(body) : undefined })
  let data = null
  try { data = await r.json() } catch { /* empty body */ }
  if (!r.ok) throw errorFrom(r.status, data)
  return data
}

/** POST a chat message and call onEvent for each server-sent event. */
export async function streamChat(dialogId, text, onEvent) {
  const r = await fetch(`/api/dialogs/${dialogId}/send`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ text }),
  })
  if (!r.ok) {
    let data = null
    try { data = await r.json() } catch { /* ignore */ }
    throw errorFrom(r.status, data)
  }
  const reader = r.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    let i
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i)
      buf = buf.slice(i + 2)
      if (chunk.startsWith('data: ')) onEvent(JSON.parse(chunk.slice(6)))
    }
  }
}

export function haptic(type = 'light') {
  try { tg?.HapticFeedback?.impactOccurred(type) } catch { /* not in Telegram */ }
}

export function openLink(url) {
  if (url.startsWith('https://t.me/') && tg?.openTelegramLink) tg.openTelegramLink(url)
  else if (tg?.openLink) tg.openLink(url)
  else window.open(url, '_blank')
}

export function payStars(link) {
  return new Promise((resolve) => {
    if (tg?.openInvoice) tg.openInvoice(link, (status) => resolve(status))
    else { window.open(link, '_blank'); resolve('opened') }
  })
}
