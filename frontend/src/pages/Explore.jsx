import { useState } from 'react'
import { api, haptic } from '../api'
import { Cell, Group, Icon } from '../components/ui'
import { SKILLS, skillBody } from '../skills'

// Each item opens the chat with a starting prompt (ending with a space = user finishes it).
const SECTIONS = [
  {
    title: 'Asosiy',
    items: [
      { icon: '🔎', bg: '#e8f1ff', title: "Istalgan narsani so'rang", sub: 'Internetdan ham qidiraman', draft: '' },
      { icon: '⏰', bg: '#fff1e6', title: 'Eslatma qo\'yish', sub: 'Kerakli paytda yozaman', draft: 'Eslatib qo\'y: ' },
      { icon: '📰', bg: '#e9f9ef', title: 'Kunlik yangiliklar', sub: 'Qiziqishlaringiz bo\'yicha', skill: 'briefing' },
      { icon: '🌐', bg: '#e6f7ff', title: 'Tarjima', sub: "O'zbek, rus, ingliz va boshqa tillar", draft: 'Tarjima qil: ' },
    ],
  },
  {
    title: 'Yaratish',
    items: [
      { icon: '🖥️', bg: '#eef0ff', title: 'Sayt yasash', sub: 'Biznesingiz uchun bir sahifali sayt', badge: 'YANGI', draft: 'Menga bir sahifali sayt yasab ber: ' },
      { icon: '📊', bg: '#fff6e0', title: 'Taqdimot', sub: 'Slaydlar bir necha daqiqada', draft: 'Shu mavzuda taqdimot tayyorla: ' },
      { icon: '🤖', bg: '#e9f9ef', title: 'Telegram bot', sub: "Do'koningiz yoki kanalingiz uchun", screen: 'projects' },
      { icon: '🎨', bg: '#ffe9f1', title: 'Rasm chizish', sub: 'Matndan rasm', create: 'image' },
      { icon: '🎬', bg: '#f1ecff', title: 'Video yaratish', sub: '5 soniyalik video', create: 'video' },
    ],
  },
  {
    title: 'Ish va o\'qish',
    items: [
      { icon: '✍️', bg: '#f0f1f5', title: 'Post yozish', sub: 'Instagram va Telegram uchun', draft: 'Shu mavzuda post yozib ber: ' },
      { icon: '📧', bg: '#e8f1ff', title: 'Rasmiy xat', sub: 'Ariza, xat, rezyume', draft: 'Menga rasmiy xat yozib ber: ' },
      { icon: '💡', bg: '#fff6e0', title: "Biznes g'oya", sub: 'Tahlil va reja', draft: "Shu biznes g'oyani tahlil qil: " },
      { icon: '🇬🇧', bg: '#e6f7ff', title: 'Ingliz tili mashqi', sub: 'Suhbat orqali o\'rganing', draft: 'Keling, ingliz tilida suhbatlashamiz. Xatolarimni tuzatib bor.' },
    ],
  },
  {
    title: 'Moliya',
    items: [
      { icon: '💵', bg: '#e9f9ef', title: 'Valyuta kursi', sub: 'Har tong yuboraman', skill: 'rates' },
      { icon: '₿', bg: '#fff1e6', title: 'Kripto narxlari', sub: 'BTC, ETH, TON hozir', draft: 'BTC, ETH va TON hozirgi narxi qancha?' },
    ],
  },
  {
    title: "Ko'ngilochar",
    items: [
      { icon: '🔮', bg: '#f1ecff', title: 'Kunlik bashorat', sub: 'O\'yin uchun, jiddiy emas', draft: 'Bugun uchun hazil aralash qisqa kunlik bashorat ayt.' },
      { icon: '🎂', bg: '#ffe9f1', title: "Tug'ilgan kun tabrigi", sub: 'Do\'stingiz uchun', draft: "Do'stimga tug'ilgan kun tabrigi yozib ber, ismi: " },
      { icon: '🍲', bg: '#fff6e0', title: 'Retsept', sub: 'Uyda bor mahsulotlardan', draft: 'Uyda shular bor, nima pishirsam bo\'ladi: ' },
    ],
  },
]

export default function Explore({ openChat, push }) {
  const [done, setDone] = useState({})

  const run = async (item) => {
    if (item.screen) return push(item.screen)
    if (item.create) return push('create', { kind: item.create })
    if (item.skill) {
      const s = SKILLS.find((x) => x.key === item.skill)
      try {
        await api('/api/reminders', { method: 'POST', body: skillBody(s) })
        haptic('medium')
        setDone((d) => ({ ...d, [item.skill]: true }))
        alert(`«${s.title}» yoqildi. Birinchi xabar: ${s.time === 'next-hour' ? 'bir soatdan keyin' : s.time}.`)
      } catch (e) { alert(e.message) }
      return
    }
    openChat(item.draft)
  }

  return (
    <div className="page">
      <h1 className="page-title">Imkoniyatlar</h1>
      {SECTIONS.map((sec) => (
        <Group key={sec.title} title={sec.title}>
          {sec.items.map((it) => (
            <Cell key={it.title} icon={<Icon bg={it.bg}>{it.icon}</Icon>} title={it.title} badge={it.badge}
                  subtitle={it.sub} onClick={() => run(it)}
                  right={it.skill ? <span className={`plus ${done[it.skill] ? 'on' : ''}`}>{done[it.skill] ? '✓' : '+'}</span> : undefined} />
          ))}
        </Group>
      ))}
    </div>
  )
}
