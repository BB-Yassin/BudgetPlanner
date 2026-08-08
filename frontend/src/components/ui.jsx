export function Card({ className = '', children, ...rest }) {
  return (
    <div
      className={`bg-surface rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_rgba(0,0,0,0.04)] p-5 ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}

export function Button({ variant = 'primary', className = '', children, ...rest }) {
  const styles = {
    primary:
      'bg-[var(--color-accent)] text-white hover:opacity-90 shadow-sm',
    ghost: 'text-[var(--color-muted)] hover:bg-gray-100 hover:text-[var(--color-ink)]',
    danger: 'text-red-500 hover:bg-red-50',
    muted:
      'bg-gray-100 text-[var(--color-ink)] hover:bg-gray-200',
  }[variant]
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${styles} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function SectionTitle({ children, right }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
        {children}
      </h2>
      {right}
    </div>
  )
}

export function EmptyState({ text }) {
  return (
    <p className="text-sm text-[var(--color-muted)] text-center py-6">
      {text}
    </p>
  )
}