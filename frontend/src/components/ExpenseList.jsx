import { useState } from 'react'
import { Card, Button, EmptyState } from './ui.jsx'
import { fmtMoney } from '../api.js'

export default function ExpenseList({ expenses, onUpdate, onDelete, month }) {
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState({})
  const [busy, setBusy] = useState(false)

  function startEdit(x) {
    setEditingId(x.id)
    setDraft({ amount: x.amount, category: x.category, note: x.note, date: x.date })
  }

  async function save() {
    if (!editingId) return
    const val = parseFloat(draft.amount)
    if (!val || val <= 0) return
    setBusy(true)
    try {
      await onUpdate(editingId, draft)
      setEditingId(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
          {month ? `${month} transactions` : 'Recent transactions'}
        </h2>
        <span className="text-xs text-[var(--color-muted)]">{expenses.length}</span>
      </div>

      {expenses.length === 0 && <EmptyState text="No transactions yet — add your first expense above." />}

      <ul className="divide-y divide-gray-100">
        {expenses.map((x) => (
          <li key={x.id} className="py-2.5">
            {editingId === x.id ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  value={draft.amount}
                  onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
                  className="w-24 px-2 py-1.5 rounded-lg border border-gray-200 text-sm"
                />
                <select
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="px-2 py-1.5 rounded-lg border border-gray-200 text-sm"
                >
                  {['Food','Transport','Bills','Shopping','Entertainment','Other'].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  className="px-2 py-1.5 rounded-lg border border-gray-200 text-sm"
                />
                <input
                  placeholder="Note"
                  value={draft.note}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                  className="flex-1 min-w-[120px] px-2 py-1.5 rounded-lg border border-gray-200 text-sm"
                />
                <Button variant="primary" onClick={save} disabled={busy} className="px-3 py-1.5">
                  Save
                </Button>
                <Button variant="ghost" onClick={() => setEditingId(null)} className="px-3 py-1.5">
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3 group">
                <div className="h-9 w-9 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] flex items-center justify-center text-xs font-bold shrink-0">
                  {x.category.slice(0, 1)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {x.category}
                    {x.note ? (
                      <span className="text-[var(--color-muted)] font-normal"> · {x.note}</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">{x.date}</p>
                </div>
                <p className="text-base font-semibold">{fmtMoney(x.amount, true)}</p>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" onClick={() => startEdit(x)} className="px-2 py-1 text-xs">
                    Edit
                  </Button>
                  <Button variant="danger" onClick={() => onDelete(x.id)} className="px-2 py-1 text-xs">
                    Delete
                  </Button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}