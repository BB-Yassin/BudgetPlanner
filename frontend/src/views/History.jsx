import { useState } from 'react'
import { Card, EmptyState } from '../components/ui.jsx'
import { fmtMoney, fmtCycle } from '../api.js'

export default function History({ historyData }) {
  const [selected, setSelected] = useState(null)
  const cycles = historyData || []
  const active = cycles.find((c) => c.cycle_start === selected) || selected

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">History</h1>
          <p className="text-sm text-[var(--color-muted)]">
            Budgets vs actual spending, per payday cycle.
          </p>
        </div>
      </div>

      {cycles.length === 0 && <Card><EmptyState text="No budget cycles recorded yet." /></Card>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {cycles.map((c) => {
          const pct = c.budget > 0 ? Math.min(100, (c.spent / c.budget) * 100) : 0
          const barColor = pct < 70 ? 'bg-emerald-500' : pct <= 90 ? 'bg-amber-400' : 'bg-red-500'
          const isSel = c.cycle_start === active?.cycle_start
          return (
            <Card
              key={c.cycle_start}
              className={`cursor-pointer transition-shadow ${isSel ? 'ring-2 ring-[var(--color-accent)]' : 'hover:shadow-md'}`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold">
                  {c.cycle_start ? fmtCycle(c.cycle_start, c.cycle_end) : '—'}
                </p>
                <span className="text-xs text-[var(--color-muted)]">
                  {c.cycle_start}
                </span>
              </div>
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden mb-3">
                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div>
                  <p className="text-xs text-[var(--color-muted)]">Budget</p>
                  <p className="font-semibold">{fmtMoney(c.budget, true)}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-muted)]">Spent</p>
                  <p className="font-semibold">{fmtMoney(c.spent, true)}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-muted)]">Saved</p>
                  <p className="font-semibold text-emerald-600">{fmtMoney(c.savings, true)}</p>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}