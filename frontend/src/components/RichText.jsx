import { openLink } from '../api'

// Light markdown: paragraphs, headings, bullet/numbered lists, **bold**, `code`, links.
const TOKEN = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g

function inline(line, key) {
  return line.split(TOKEN).map((part, i) => {
    if (!part) return null
    if (part.startsWith('**') && part.endsWith('**')) return <b key={`${key}-${i}`}>{part.slice(2, -2)}</b>
    if (part.startsWith('`') && part.endsWith('`')) return <code key={`${key}-${i}`}>{part.slice(1, -1)}</code>
    if (/^https?:\/\//.test(part)) {
      return <a key={`${key}-${i}`} href={part} onClick={(e) => { e.preventDefault(); openLink(part) }}>{part}</a>
    }
    return part
  })
}

export default function RichText({ text }) {
  const out = []
  let list = null
  const flush = () => { if (list) { out.push(list.ordered ? <ol key={out.length}>{list.items}</ol> : <ul key={out.length}>{list.items}</ul>); list = null } }
  text.split('\n').forEach((line, i) => {
    const bullet = line.match(/^\s*[-*•]\s+(.*)/)
    const num = line.match(/^\s*\d+[.)]\s+(.*)/)
    if (bullet || num) {
      const ordered = !!num
      if (list && list.ordered !== ordered) flush()
      if (!list) list = { ordered, items: [] }
      list.items.push(<li key={i}>{inline((bullet || num)[1], i)}</li>)
      return
    }
    flush()
    const h = line.match(/^#+\s+(.*)/)
    if (h) out.push(<h4 key={i}>{inline(h[1], i)}</h4>)
    else out.push(<p key={i}>{line.trim() === '' ? ' ' : inline(line, i)}</p>)
  })
  flush()
  return <div className="rich">{out}</div>
}
