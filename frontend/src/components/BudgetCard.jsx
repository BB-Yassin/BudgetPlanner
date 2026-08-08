import { useState } from 'react'
import { Button } from './ui.jsx'
import { fmtMoney, fmtCycle } from '../api.js'

export default function BudgetCard({ data, onSetBudget }) {
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)

  const budget = data.budget || 0
  const spent = data.spent || 0
  const remaining = data.remaining ?? budget - spent
  const pct = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0
  const barColor = pct < 70 ? 'bg-emerald-500' : pct <= 90 ? 'bg-amber-400' : 'bg-red-500'
  const over = spent > budget

  async function save() {
    const val = parseFloat(amount)
    if (!val || val <= 0) return
    setBusy(true)
    try {
      await onSetBudget(val)
      setEditing(false)
      setAmount('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bg-surface rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_rgba(0,0,0,0.04)] p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
            Remaining budget
          </p>
          <p className="mt-1 text-5xl font-bold tracking-tight">
            {over ? '-' : ''}
            {fmtMoney(Math.abs(remaining), true)}
          </p>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            {data.cycle_start ? fmtCycle(data.cycle_start, data.cycle_end) : ''} cycle
          </p>
        </div>
        {!editing && (
          <Button
            variant="muted"
            onClick={() => setEditing(true)}
            className="text-xs px-3 py-1.5"
          >
            {data.budget_set ? 'Edit budget' : 'Set budget'}
          </Button>
        )}
      </div>

      {editing ? (
        <div className="mt-4 flex items-center gap-2">
          <input
            autoFocus
            inputMode="decimal"
            placeholder="Budget amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] text-lg font-semibold"
          />
          <Button onClick={save} disabled={busy} className="px-4">
            {busy ? 'Saving…' : data.budget_set ? 'Save' : 'Start'}
          </Button>
          <Button variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="mt-5">
          <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-sm text-[var(--color-muted)]">
            <span>Spent {fmtMoney(spent, true)}</span>
            <span>of {fmtMoney(budget, true)}</span>
          </div>
        </div>
      )}
    </div>
  )
}