import { useState } from 'react'
import { Card, Button } from './ui.jsx'
import { fmtMoney } from '../api.js'

export default function SavingsPanel({ balance, onAdjust }) {
  const [mode, setMode] = useState(null) // null | 'adjust' | 'spent'
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  function open(m) {
    setMode(m)
    setAmount('')
    setNote('')
    setError('')
  }

  function close() {
    setMode(null)
    setAmount('')
    setNote('')
    setError('')
  }

  async function apply(dir) {
    const val = parseFloat(amount)
    if (!val || val <= 0) {
      setError('Enter an amount')
      return
    }
    setError('')
    try {
      await onAdjust(val, dir)
      close()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
          Savings
        </h2>
        {!mode && (
          <div className="flex gap-1">
            <Button variant="ghost" onClick={() => open('spent')} className="text-xs px-2 py-1">
              Spent
            </Button>
            <Button variant="ghost" onClick={() => open('adjust')} className="text-xs px-2 py-1">
              Adjust
            </Button>
          </div>
        )}
      </div>
      <p className="text-2xl font-bold">{fmtMoney(balance, true)}</p>
      <p className="text-xs text-[var(--color-muted)]">
        Unspent budget rolls into savings when a cycle ends.
      </p>

      {mode === 'spent' && (
        <div className="mt-3 flex flex-col gap-2">
          <p className="text-xs font-medium text-[var(--color-muted)]">Record spending from savings</p>
          <input
            autoFocus
            inputMode="decimal"
            placeholder="Amount spent"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
          />
          <input
            placeholder="What did you spend it on? (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
          />
          <div className="flex gap-2">
            <Button onClick={() => apply('subtract')} className="flex-1 text-sm">
              Confirm Spent
            </Button>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
      )}

      {mode === 'adjust' && (
        <div className="mt-3 flex flex-col gap-2">
          <input
            autoFocus
            inputMode="decimal"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
          />
          <div className="flex gap-2">
            <Button onClick={() => apply('subtract')} variant="muted" className="flex-1 text-sm">
              Withdraw
            </Button>
            <Button onClick={() => apply('add')} className="flex-1 text-sm">
              Add
            </Button>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
      )}
    </Card>
  )
}