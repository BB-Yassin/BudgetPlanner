import logging
import os
import sys
from datetime import date, datetime, timedelta
from logging.handlers import RotatingFileHandler

import uvicorn
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

import database as db
from schemas import BudgetIn, ExpenseIn, ExpenseUpdate, SavingsAdjustIn, SettingsIn

_LOG_DIR = db.data_dir()
_LOG_DIR.mkdir(parents=True, exist_ok=True)

_fh = RotatingFileHandler(
    _LOG_DIR / "backend.log",
    maxBytes=1_000_000,
    backupCount=1,
    encoding="utf-8",
)
_fh.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(name)s: %(message)s"))
logging.getLogger().addHandler(_fh)
logging.getLogger().setLevel(logging.INFO)
logging.getLogger("uvicorn.error").addHandler(_fh)
logging.getLogger("uvicorn.access").addHandler(_fh)

app = FastAPI(title="Budget Planner Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def log_uncaught_exception(request, exc):
    logging.getLogger("uvicorn.error").exception(
        "Unhandled error on %s %s", request.method, request.url.path
    )
    return __import__("fastapi.responses", fromlist=["JSONResponse"]).JSONResponse(
        status_code=500, content={"detail": "Internal server error"}
    )


# ---------------------------------------------------------------------------
# Cycle helpers
# ---------------------------------------------------------------------------

def cycle_start_for(d: date) -> date:
    pd = db.payday_day()
    if d.day >= pd:
        return date(d.year, d.month, pd)
    if d.month == 1:
        return date(d.year - 1, 12, pd)
    return date(d.year, d.month - 1, pd)


def cycle_end(cs: date) -> date:
    return cs + timedelta(days=30)


def current_cycle() -> tuple[date, date]:
    return cycle_start_for(date.today()), cycle_end(cycle_start_for(date.today()))


def _expense_row(row) -> dict:
    return {
        "id": row["id"],
        "amount": row["amount"],
        "category": row["category"],
        "note": row["note"] or "",
        "date": row["date"],
        "created_at": row["created_at"],
    }


def spent_between(start: date, end: date) -> float:
    row = db.get_conn().execute(
        "SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE date >= ? AND date < ?",
        (start.isoformat(), end.isoformat()),
    ).fetchone()
    return float(row["total"])


def get_budget(cs: date) -> float | None:
    row = db.get_conn().execute(
        "SELECT amount FROM budgets WHERE cycle_start = ?", (cs.isoformat(),)
    ).fetchone()
    return float(row["amount"]) if row else None


def ensure_rollover() -> None:
    cur = cycle_start_for(date.today())
    last = db.get_setting("last_cycle_start")
    if last and last != cur.isoformat():
        try:
            prev = datetime.strptime(last, "%Y-%m-%d").date()
        except ValueError:
            prev = None
        if prev is not None:
            budget = get_budget(prev)
            if budget is not None:
                unspent = budget - spent_between(prev, cycle_end(prev))
                if unspent > 0:
                    db.set_savings(db.savings_balance() + unspent)
    db.set_setting("last_cycle_start", cur.isoformat())


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

@app.get("/health")
def health():
    return {"status": "ok"}


# ---------------------------------------------------------------------------
# Budget
# ---------------------------------------------------------------------------

@app.post("/budget")
def set_budget(payload: BudgetIn):
    ensure_rollover()
    cs, _ = current_cycle()
    now = datetime.utcnow().isoformat()
    db.get_conn().execute(
        "INSERT INTO budgets (cycle_start, amount, updated_at) VALUES (?, ?, ?) "
        "ON CONFLICT(cycle_start) DO UPDATE SET amount = excluded.amount, updated_at = excluded.updated_at",
        (cs.isoformat(), payload.amount, now),
    )
    db.get_conn().commit()
    return budget_current()


@app.get("/budget/current")
def budget_current():
    ensure_rollover()
    cs, ce = current_cycle()
    budget = get_budget(cs)
    spent = spent_between(cs, ce)
    budget_val = budget or 0.0
    return {
        "cycle_start": cs.isoformat(),
        "cycle_end": ce.isoformat(),
        "payday_day": db.payday_day(),
        "budget": budget_val,
        "budget_set": budget is not None,
        "spent": spent,
        "remaining": round(budget_val - spent, 2),
    }


@app.get("/history")
def history():
    ensure_rollover()
    rows = db.get_conn().execute(
        "SELECT cycle_start, amount FROM budgets ORDER BY cycle_start DESC"
    ).fetchall()
    result = []
    for r in rows:
        cs = datetime.strptime(r["cycle_start"], "%Y-%m-%d").date()
        ce = cycle_end(cs)
        spent = spent_between(cs, ce)
        budget = float(r["amount"])
        result.append(
            {
                "cycle_start": cs.isoformat(),
                "cycle_end": ce.isoformat(),
                "budget": budget,
                "spent": spent,
                "remaining": round(budget - spent, 2),
                "savings": round(max(0.0, budget - spent), 2),
            }
        )
    cur = cycle_start_for(date.today()).isoformat()
    # Ensure current cycle appears even before a budget is set
    if not any(x["cycle_start"] == cur for x in result):
        cs, ce = current_cycle()
        result.insert(
            0,
            {
                "cycle_start": cs.isoformat(),
                "cycle_end": ce.isoformat(),
                "budget": 0.0,
                "spent": spent_between(cs, ce),
                "remaining": -spent_between(cs, ce),
                "savings": 0.0,
            },
        )
    return result


# ---------------------------------------------------------------------------
# Expenses
# ---------------------------------------------------------------------------

@app.post("/expenses")
def add_expense(payload: ExpenseIn):
    ensure_rollover()
    d = payload.date if payload.date else date.today()
    now = datetime.utcnow().isoformat()
    cur = db.get_conn().execute(
        "INSERT INTO expenses (amount, category, note, date, created_at) VALUES (?, ?, ?, ?, ?)",
        (payload.amount, payload.category, payload.note, d.isoformat(), now),
    )
    db.get_conn().commit()
    row = db.get_conn().execute(
        "SELECT * FROM expenses WHERE id = ?", (cur.lastrowid,)
    ).fetchone()
    return _expense_row(row)


@app.get("/expenses")
def list_expenses(month: str | None = Query(default=None)):
    ensure_rollover()
    conn = db.get_conn()
    if month:
        rows = conn.execute(
            "SELECT * FROM expenses WHERE date LIKE ? ORDER BY date DESC, id DESC",
            (f"{month}%",),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM expenses ORDER BY date DESC, id DESC"
        ).fetchall()
    return [_expense_row(r) for r in rows]


@app.delete("/expenses/{expense_id}")
def delete_expense(expense_id: int):
    conn = db.get_conn()
    cur = conn.execute("DELETE FROM expenses WHERE id = ?", (expense_id,))
    conn.commit()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    return {"ok": True}


@app.put("/expenses/{expense_id}")
def edit_expense(expense_id: int, payload: ExpenseUpdate):
    conn = db.get_conn()
    row = conn.execute("SELECT * FROM expenses WHERE id = ?", (expense_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Expense not found")
    amount = payload.amount if payload.amount is not None else row["amount"]
    category = payload.category if payload.category is not None else row["category"]
    note = payload.note if payload.note is not None else row["note"]
    d = payload.date.isoformat() if payload.date is not None else row["date"]
    conn.execute(
        "UPDATE expenses SET amount = ?, category = ?, note = ?, date = ? WHERE id = ?",
        (amount, category, note, d, expense_id),
    )
    conn.commit()
    updated = conn.execute("SELECT * FROM expenses WHERE id = ?", (expense_id,)).fetchone()
    return _expense_row(updated)


# ---------------------------------------------------------------------------
# Summary / Savings / Settings
# ---------------------------------------------------------------------------

@app.get("/summary/{month}")
def summary(month: str):
    ensure_rollover()
    conn = db.get_conn()
    rows = conn.execute(
        "SELECT category, SUM(amount) AS total FROM expenses WHERE date LIKE ? "
        "GROUP BY category ORDER BY total DESC",
        (f"{month}%",),
    ).fetchall()
    total = sum(float(r["total"]) for r in rows)
    return {
        "month": month,
        "total": total,
        "categories": [
            {"category": r["category"], "total": float(r["total"])} for r in rows
        ],
    }


@app.get("/savings")
def get_savings():
    ensure_rollover()
    return {"balance": db.savings_balance()}


@app.post("/savings/adjust")
def adjust_savings(payload: SavingsAdjustIn):
    cur = db.savings_balance()
    if payload.direction == "subtract":
        cur = max(0.0, cur - payload.delta)
    else:
        cur += payload.delta
    db.set_savings(cur)
    return {"balance": cur}


@app.get("/settings")
def get_settings():
    return {"payday_day": db.payday_day()}


@app.put("/settings")
def update_settings(payload: SettingsIn):
    db.set_setting("payday_day", str(payload.payday_day))
    return {"payday_day": db.payday_day()}


@app.get("/categories")
def get_categories():
    return db.categories()


@app.get("/")
def index():
    return {"name": "Budget Planner", "status": "up"}


def main():
    port = int(os.environ.get("BUDGET_PORT", "8734"))
    uvicorn.run(
        app,
        host="127.0.0.1",
        port=port,
        log_level="info",
        log_config=None,
        access_log=True,
    )


if __name__ == "__main__":
    main()