// Small UI icons (stroke only). No illustration is drawn in code: these are control glyphs.
export function BellIcon({ off = false }: { off?: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5c-3 0-5 2.3-5 5.4v3.6L5.4 16h13.2L17 12.5V8.9c0-3.1-2-5.4-5-5.4Z" />
      <path d="M10 18.6a2.1 2.1 0 0 0 4 0" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  )
}

export function ChevronIcon({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === 'left' ? <path d="M14.5 6l-6 6 6 6" /> : <path d="M9.5 6l6 6-6 6" />}
    </svg>
  )
}

export function CloseIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}
