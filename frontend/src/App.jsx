import { useEffect, useCallback, useState } from 'react'
import { api, waitForBackend } from './api.js'
import Dashboard from './views/Dashboard.jsx'
import History from './views/History.jsx'
import { Card, Button } from './components/ui.jsx'

export default function App() {
  const [tab, setTab] = useState('dashboard')
  const [ready, setReady] = useState(false)
  const [connecting, setConnecting] = useState(true)
  const [current, setCurrent] = useState({})
  const [expenses, setExpenses] = useState([])
  const [savings, setSavings] = useState(0)
  const [history, setHistory] = useState([])
  const [settings, setSettings] = useState({ payday_day: 1 })
  const [showSettings, setShowSettings] = useState(false)
  const [paydayDraft, setPaydayDraft] = useState(1)
  const [busy, setBusy] = useState({})

  const load = useCallback(async () => {
    const [cur, exps, sav, hist, sett] = await Promise.all([
      api.current(),
      api.expenses(),
      api.savings(),
      api.history(),
      api.settings(),
    ])
    setCurrent(cur)
    setExpenses(exps)
    setSavings(sav.balance)
    setHistory(hist)
    setSettings(sett)
  }, [])

  useEffect(() => {
    let alive = true
    ;(async () => {
      const ok = await waitForBackend()
      if (!alive) return
      setConnecting(false)
      if (ok) {
        await load()
        setReady(true)
      }
    })()
    return () => {
      alive = false
    }
  }, [load])

  const refreshBudget = useCallback(async () => {
    const cur = await api.current()
    setCurrent(cur)
  }, [])

  async function setBudget(amount) {
    await api.setBudget(amount)
    await Promise.all([refreshBudget(), reloadHistory()])
  }

  const reloadHistory = useCallback(async () => {
    setHistory(await api.history())
  }, [])

  async function addExpense(payload) {
    await api.addExpense(payload)
    const [cur, exps, sav] = await Promise.all([
      api.current(),
      api.expenses(),
      api.savings(),
    ])
    setCurrent(cur)
    setExpenses(exps)
    setSavings(sav.balance)
  }

  async function updateExpense(id, payload) {
    await api.updateExpense(id, payload)
    await Promise.all([load(), refreshBudget(), reloadHistory()])
  }

  async function deleteExpense(id) {
    await api.deleteExpense(id)
    await Promise.all([load(), refreshBudget(), reloadHistory()])
  }

  async function adjustSavings(delta, direction) {
    const res = await api.adjustSavings(delta, direction)
    setSavings(res.balance)
  }

  async function saveSettings() {
    setBusy((b) => ({ ...b, settings: true }))
    try {
      const res = await api.updateSettings(paydayDraft)
      setSettings(res)
      await Promise.all([load(), reloadHistory()])
      setShowSettings(false)
    } finally {
      setBusy((b) => ({ ...b, settings: false }))
    }
  }

  if (connecting) {
    return (
      <div className="h-full grid place-items-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-[var(--color-accent)]" />
          <p className="mt-3 text-sm text-[var(--color-muted)]">Starting budget engine…</p>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="h-full grid place-items-center p-6">
        <div className="text-center max-w-sm">
          <h1 className="text-lg font-semibold">Couldn't connect</h1>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            The local backend did not start. Close and reopen the app.
          </p>
          <Button className="mt-4" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-full mx-auto max-w-5xl px-5 py-6 pb-16">
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-[var(--color-accent)] text-white grid place-items-center font-bold text-lg">
            B
          </div>
          <h1 className="text-lg font-bold tracking-tight">Budget Planner</h1>
        </div>
        <div className="flex bg-white rounded-xl p-1 shadow-sm">
          <button
            onClick={() => setTab('dashboard')}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${tab === 'dashboard' ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'}`}
          >
            Budget
          </button>
          <button
            onClick={() => setTab('history')}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${tab === 'history' ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'}`}
          >
            History
          </button>
        </div>
        <Button variant="muted" onClick={() => { setPaydayDraft(settings.payday_day); setShowSettings(true) }}>
          Settings
        </Button>
      </header>

      {tab === 'dashboard' ? (
        <Dashboard
          current={current}
          expenses={expenses}
          savings={savings}
          onSetBudget={setBudget}
          onAddExpense={addExpense}
          onUpdateExpense={updateExpense}
          onDeleteExpense={deleteExpense}
          onAdjustSavings={adjustSavings}
        />
      ) : (
        <History historyData={history} />
      )}

      {showSettings && (
        <div className="fixed inset-0 bg-black/30 grid place-items-center z-50 p-4" onClick={() => setShowSettings(false)}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold mb-4">Settings</h2>
            <label className="block text-sm font-medium text-[var(--color-muted)] mb-1">
              Payday day of the month
            </label>
            <select
              value={paydayDraft}
              onChange={(e) => setPaydayDraft(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 mb-1"
            >
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d} — {new Date(2020, 0, d).toLocaleDateString('en-US', { month: 'short' })} {d}
                </option>
              ))}
            </select>
            <p className="text-xs text-[var(--color-muted)] mb-4">
              Your budget cycle starts on each payday and runs 30 days. Unspent budget rolls into savings at the end of a cycle.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowSettings(false)}>
                Close
              </Button>
              <Button onClick={saveSettings} disabled={busy.settings}>
                {busy.settings ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}