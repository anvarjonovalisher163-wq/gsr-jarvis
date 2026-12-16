// Riko's character. To use the real artwork, put it in frontend/public/
// (e.g. mascot.png, transparent background) and change MASCOT_SRC.
export const MASCOT_SRC = '/mascot.svg'

export default function Mascot({ size = 96, className = '' }) {
  return <img className={`mascot ${className}`} src={MASCOT_SRC} width={size} height={size} alt="Riko" draggable="false" />
}
