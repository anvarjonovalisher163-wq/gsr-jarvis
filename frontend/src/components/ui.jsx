// Small building blocks shared by the screens (iOS-style grouped lists).

export function Icon({ children, bg = '#eef2ff' }) {
  return <span className="ico" style={{ background: bg }}>{children}</span>
}

export function Group({ title, subtitle, action, children }) {
  return (
    <section className="group">
      {(title || action) && (
        <div className="group-head">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p className="muted small">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="cell-list">{children}</div>
    </section>
  )
}

export function Cell({ icon, title, subtitle, badge, value, onClick, right, chevron = true }) {
  return (
    <div className="cell" role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick}
         onKeyDown={(e) => { if (onClick && e.key === 'Enter') onClick() }}>
      {icon}
      <span className="cell-body">
        <span className="cell-title">{title}{badge && <span className={`badge ${badge.toLowerCase()}`}>{badge}</span>}</span>
        {subtitle && <span className="cell-sub">{subtitle}</span>}
      </span>
      {value !== undefined && <span className="cell-value">{value}</span>}
      {right}
      {chevron && !right && onClick && <span className="chev">›</span>}
    </div>
  )
}

export function Screen({ title, onBack, children, className = '' }) {
  return (
    <div className={`screen ${className}`}>
      <header className="screen-head">
        <button className="round-btn" onClick={onBack} aria-label="Orqaga">‹</button>
        <b>{title}</b>
        <span className="round-btn ghost" />
      </header>
      <div className="screen-body">{children}</div>
    </div>
  )
}

export function Sheet({ onClose, children }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  )
}

const TAB_ICONS = {
  agent: <path d="M12 2.5l2.1 4.6 5-.6-2.9 4.1 2.9 4.1-5-.6L12 18.7l-2.1-4.6-5 .6 2.9-4.1-2.9-4.1 5 .6z" />,
  explore: <><circle cx="10.5" cy="10.5" r="6" fill="none" strokeWidth="2.4" /><path d="M15 15l5 5" strokeWidth="2.6" strokeLinecap="round" /></>,
  imagine: <><path d="M4 20L15 9" strokeWidth="2.6" strokeLinecap="round" /><path d="M16.5 3l1 2.5L20 6.5l-2.5 1-1 2.5-1-2.5L13 6.5l2.5-1z" /></>,
  settings: <><circle cx="12" cy="12" r="3.2" fill="none" strokeWidth="2.4" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1" strokeWidth="2.4" strokeLinecap="round" /></>,
}

export function TabIcon({ name }) {
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" stroke="currentColor" strokeWidth="0">{TAB_ICONS[name]}</svg>
}
