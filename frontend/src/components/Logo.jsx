// Riko's mascot: a friendly speech bubble with a spark. Original artwork.
export default function Logo({ size = 72 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true">
      <defs>
        <linearGradient id="rk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c5cff" />
          <stop offset="1" stopColor="#ff6aa2" />
        </linearGradient>
      </defs>
      <path d="M48 10c22 0 38 14 38 32S70 74 48 74c-4 0-8-.5-11.6-1.5L20 82l3.6-14C14.8 61.6 10 52.4 10 42 10 24 26 10 48 10z" fill="url(#rk)" />
      <circle cx="36" cy="42" r="6" fill="#fff" />
      <circle cx="60" cy="42" r="6" fill="#fff" />
      <circle cx="37.5" cy="43" r="2.6" fill="#1b1430" />
      <circle cx="61.5" cy="43" r="2.6" fill="#1b1430" />
      <path d="M40 55c4 4 12 4 16 0" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <path d="M78 8l2.6 6.4L87 17l-6.4 2.6L78 26l-2.6-6.4L69 17l6.4-2.6z" fill="#ffd25a" />
    </svg>
  )
}
