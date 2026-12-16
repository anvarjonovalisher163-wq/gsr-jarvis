import { Clapperboard, Coins, Image as ImageIcon, RectangleHorizontal, RectangleVertical, Sparkles, Square, WandSparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, haptic, openLink } from '../api'
import { Cell, Icon, Screen } from '../components/ui'
import { toast } from '../components/feedback'
import { TEMPLATES } from '../templates'
import Mascot from '../components/Mascot'

const ASPECTS = [['square', '1:1'], ['portrait', '2:3'], ['landscape', '3:2']]

export default function CreateMedia({ me, onBack, refresh, kind: initialKind = 'image', template }) {
  const [kind, setKind] = useState(initialKind)
  const [mode, setMode] = useState(template ? 'template' : 'custom')
  const [tpl, setTpl] = useState(template || null)
  const [prompt, setPrompt] = useState('')
  const [detail, setDetail] = useState('')
  const [aspect, setAspect] = useState('square')
  const [costs, setCosts] = useState({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => { api('/api/catalog').then((c) => setCosts(c.costs)).catch(() => {}) }, [])

  const list = TEMPLATES.filter((t) => t.kind === kind)
  const chosen = TEMPLATES.find((t) => t.key === tpl && t.kind === kind)
  const finalPrompt = mode === 'template'
    ? (chosen ? `${chosen.prompt}${chosen.fill ? ` ${detail}` : ''}` : '')
    : prompt.trim()
  const ready = finalPrompt.length >= 3 && (!chosen?.fill || mode !== 'template' || detail.trim())
  const cost = costs[kind]

  const create = async () => {
    setBusy(true)
    try {
      const g = await api('/api/studio', { method: 'POST', body: { kind, prompt: finalPrompt, aspect } })
      setResult(g)
      haptic('heavy')
      refresh()
    } catch (e) { toast(e.status === 402 ? `${e.message} Kredit to'ldiring.` : e.message, 'error') }
    setBusy(false)
  }

  return (
    <Screen title={kind === 'image' ? 'Rasm' : 'Video'} onBack={onBack}>
      <div className="row between">
        <div className="seg">
          <button className={kind === 'image' ? 'on' : ''} onClick={() => { setKind('image'); setResult(null) }}><ImageIcon size={16} /> Rasm</button>
          <button className={kind === 'video' ? 'on' : ''} onClick={() => { setKind('video'); setResult(null) }}><Clapperboard size={16} /> Video</button>
        </div>
        <span className="mini-balance"><span className="muted small">balans</span><b><Coins className="coin" size={15} />{me.credits}</b></span>
      </div>

      {result ? (
        <div className="result">
          {result.status === 'done' && <img src={result.url} alt="" onClick={() => openLink(result.url)} />}
          {result.status === 'pending' && (
            <div className="result-wait"><Mascot mood="coding_focus" size={110} className="float" />
              <p>Video tayyorlanmoqda (1-5 daqiqa).<br />Tayyor bo'lgach Studiyada chiqadi va Telegramga yuboraman.</p></div>
          )}
          <button className="btn wide" onClick={() => setResult(null)}>Yana yaratish</button>
        </div>
      ) : (
        <>
          <div className="seg soft">
            <button className={mode === 'template' ? 'on' : ''} onClick={() => setMode('template')}>Shablon tanlash</button>
            <button className={mode === 'custom' ? 'on' : ''} onClick={() => setMode('custom')}>O'z promptim</button>
          </div>

          {mode === 'template' ? (
            <>
              <div className="tpl-row">
                {list.map((t) => (
                  <button key={t.key} className={`tpl small ${tpl === t.key ? 'picked' : ''}`} onClick={() => setTpl(t.key)}
                          style={{ background: `linear-gradient(160deg, ${t.grad[0]}, ${t.grad[1]})` }}>
                    <span className="tpl-emoji"><t.emoji size={34} strokeWidth={1.6} /></span><span className="tpl-title">{t.title}</span>
                  </button>
                ))}
              </div>
              {chosen?.fill && <input placeholder={chosen.fill} value={detail} onChange={(e) => setDetail(e.target.value)} />}
            </>
          ) : (
            <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)}
                      placeholder={kind === 'image' ? "Nimani chizay? Masalan: qor ostidagi Xiva, kechqurun, iliq chiroqlar" : "Videoda nima bo'lsin?"} />
          )}

          <h3 className="section-label">Tafsilotlar</h3>
          <div className="cell-list">
            <Cell icon={<Icon as={Sparkles} tone="violet" />} title={kind === 'image' ? 'Tez va sifatli rasm' : "Qisqa video · 5 soniya"}
                  subtitle="Model" chevron={false} />
            {kind === 'image' && (
              <Cell icon={<Icon as={aspect === 'square' ? Square : aspect === 'portrait' ? RectangleVertical : RectangleHorizontal} tone="blue" />} subtitle="Tomonlar nisbati"
                    title={ASPECTS.find((a) => a[0] === aspect)[1]}
                    onClick={() => setAspect(ASPECTS[(ASPECTS.findIndex((a) => a[0] === aspect) + 1) % ASPECTS.length][0])} />
            )}
          </div>

          <button className="btn primary wide big sticky-cta" disabled={!ready || busy} onClick={create}>
            {busy ? 'Yaratilmoqda…' : ready ? <><WandSparkles size={19} /> Yaratish · {cost ?? ''} kredit</> : mode === 'template' ? 'Shablon tanlang' : 'Prompt yozing'}
          </button>
        </>
      )}
    </Screen>
  )
}
