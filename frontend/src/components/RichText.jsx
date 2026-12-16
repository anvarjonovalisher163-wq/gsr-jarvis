import { openLink } from '../api'

// Minimal formatting: paragraphs, **bold**, `code`, and clickable links.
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
  return (
    <div className="rich">
      {text.split('\n').map((line, i) => (
        <p key={i}>{line.trim() === '' ? ' ' : inline(line.replace(/^#+\s*/, ''), i)}</p>
      ))}
    </div>
  )
}
