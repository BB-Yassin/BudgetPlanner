import { Card, EmptyState } from './ui.jsx'
import { fmtMoney } from '../api.js'

const COLORS = [
  'bg-[var(--color-accent)]',
  'bg-pink-400',
  'bg-amber-400',
  'bg-emerald-500',
  'bg-sky-500',
  'bg-purple-400',
]

export default function CategoryChart({ data }) {
  const items = data?.categories || []
  const total = items.reduce((s, c) => s + Number(c.total || 0), 0)

  if (items.length === 0) {
    return <EmptyState text="No spending this cycle yet." />
  }

  return (
    <div className="space-y-3">
      {items.map((c, i) => {
        const pct = total > 0 ? (Number(c.total) / total) * 100 : 0
        return (
          <div key={c.category}>
            <div className="flex justify-between text-sm mb-1">
              <span className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: COLORS[i % COLORS.length] }}
                />
                {c.category}
              </span>
              <span className="text-[var(--color-muted)]">{fmtMoney(c.total, true)}</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${pct}%`, background: COLORS[i % COLORS.length] }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}