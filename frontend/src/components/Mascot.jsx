// Riko's character: 32 sticker poses in public/riko/<mood>.webp (512x512, transparent).
// Pick the pose that fits the moment; see DESIGN.md for which screen uses which.
export const MOODS = [
  'like', 'thinking', 'coding', 'reading', 'coffee', 'idea', 'analytics', 'cool', 'stress', 'sleep', 'celebration',
  'headphones_coding', 'checklist', 'applause', 'investigation', 'relax', 'hello', 'clapping', 'thanks', 'trophy',
  'angry', 'love', 'surprise', 'cool_like', 'facepalm', 'coding_focus', 'notes', 'meditation', 'music', 'goodbye',
  'hot_drink', 'rain',
]

export const mascotSrc = (mood = 'hello') => `/riko/${MOODS.includes(mood) ? mood : 'hello'}.webp`

/** Greeting pose by time of day. */
export function timeMood(h = new Date().getHours()) {
  return h < 5 ? 'sleep' : h < 11 ? 'coffee' : h < 18 ? 'hello' : 'hot_drink'
}

export default function Mascot({ mood = 'hello', size = 96, className = '' }) {
  return (
    <img className={`mascot ${className}`} src={mascotSrc(mood)} width={size} height={size}
         alt="Riko" draggable="false" decoding="async" />
  )
}
