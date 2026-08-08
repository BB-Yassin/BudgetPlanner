const BASE = 'http://127.0.0.1:8734'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    let detail = res.statusText
    try {
      const body = await res.json()
      detail = body?.detail ? JSON.stringify(body.detail) : detail
    } catch (_) {
      /* ignore */
    }
    throw new Error(detail)
  }
  return res.json()
}

const get = (p) => request(p)
const post = (p, body) => request(p, { method: 'POST', body: JSON.stringify(body) })
const put = (p, body) => request(p, { method: 'PUT', body: JSON.stringify(body) })
const del = (p) => request(p, { method: 'DELETE' })

export const api = {
  health: () => get('/health'),
  current: () => get('/budget/current'),
  setBudget: (amount) => post('/budget', { amount }),
  expenses: (month) => get(month ? `/expenses?month=${month}` : '/expenses'),
  addExpense: (payload) => post('/expenses', payload),
  updateExpense: (id, payload) => put(`/expenses/${id}`, payload),
  deleteExpense: (id) => del(`/expenses/${id}`),
  savings: () => get('/savings'),
  adjustSavings: (delta, direction) => post('/savings/adjust', { delta, direction }),
  settings: () => get('/settings'),
  updateSettings: (payday_day) => put('/settings', { payday_day }),
  history: () => get('/history'),
  summary: (month) => get(`/summary/${month}`),
  categories: () => get('/categories'),
}

export async function waitForBackend(timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      await api.health()
      return true
    } catch (_) {
      await new Promise((r) => setTimeout(r, 400))
    }
  }
  return false
}

export function fmtMoney(n, cents = false) {
  const v = Number(n) || 0
  const formatted = new Intl.NumberFormat('fr-TN', {
    minimumFractionDigits: cents ? 3 : 0,
    maximumFractionDigits: cents ? 3 : 0,
  }).format(v)
  return `${formatted} DT`
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
export function fmtCycle(startIso, endIso) {
  const s = new Date(startIso + 'T00:00:00')
  const e = new Date(endIso + 'T00:00:00')
  return `${MONTHS[s.getMonth()]} ${s.getDate()} – ${MONTHS[e.getMonth()]} ${e.getDate()}`
}