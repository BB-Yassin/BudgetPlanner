import BudgetCard from '../components/BudgetCard.jsx'
import ExpenseForm from '../components/ExpenseForm.jsx'
import ExpenseList from '../components/ExpenseList.jsx'
import CategoryChart from '../components/CategoryChart.jsx'
import SavingsPanel from '../components/SavingsPanel.jsx'
import { Card } from '../components/ui.jsx'

function breakdownForCycle(expenses, start, end) {
  const within = expenses.filter((e) => e.date >= start && e.date < end)
  const map = {}
  for (const e of within) {
    map[e.category] = (map[e.category] || 0) + Number(e.amount)
  }
  return {
    categories: Object.entries(map)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total),
  }
}

export default function Dashboard({
  current,
  expenses,
  savings,
  onSetBudget,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onAdjustSavings,
}) {
  const summary = breakdownForCycle(expenses, current.cycle_start, current.cycle_end)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 space-y-5">
        <BudgetCard data={current} onSetBudget={onSetBudget} />
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-3">
            Add expense
          </h2>
          <ExpenseForm onAdd={onAddExpense} />
        </Card>
        <ExpenseList
          expenses={expenses
            .filter((e) => e.date >= current.cycle_start && e.date < current.cycle_end)
            .slice(0, 10)}
          onUpdate={onUpdateExpense}
          onDelete={onDeleteExpense}
        />
      </div>
      <div className="space-y-5">
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-3">
            This cycle by category
          </h2>
          <CategoryChart data={summary} />
        </Card>
        <SavingsPanel balance={savings} onAdjust={onAdjustSavings} />
      </div>
    </div>
  )
}