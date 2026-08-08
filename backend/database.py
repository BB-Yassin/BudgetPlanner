import os
import sqlite3
from pathlib import Path

_DEFAULT_CATEGORIES = [
    "Food",
    "Transport",
    "Bills",
    "Shopping",
    "Entertainment",
    "Other",
]

_CATS_SET = set(_DEFAULT_CATEGORIES)


def data_dir() -> Path:
    env = os.environ.get("BUDGET_DATA_DIR")
    if env:
        p = Path(env)
        p.mkdir(parents=True, exist_ok=True)
        return p
    home = Path.home()
    p = home / ".budgetplanner"
    p.mkdir(parents=True, exist_ok=True)
    return p


def db_path() -> Path:
    return data_dir() / "budget.db"


_conn: sqlite3.Connection | None = None


def get_conn() -> sqlite3.Connection:
    global _conn
    if _conn is None:
        _conn = sqlite3.connect(str(db_path()), check_same_thread=False)
        _conn.row_factory = sqlite3.Row
        _conn.execute("PRAGMA busy_timeout = 3000")
        init_db(_conn)
    return _conn


def init_db(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS expenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            note TEXT DEFAULT '',
            date TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS budgets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cycle_start TEXT NOT NULL UNIQUE,
            amount REAL NOT NULL,
            updated_at TEXT NOT NULL
        );
        """
    )
    conn.commit()


def get_setting(key: str, default: str | None = None):
    row = get_conn().execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
    if row is None:
        return default
    return row["value"]


def set_setting(key: str, value: str) -> None:
    get_conn().execute(
        "INSERT INTO settings (key, value) VALUES (?, ?) "
        "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        (key, value),
    )
    get_conn().commit()


def payday_day() -> int:
    raw = get_setting("payday_day", "1")
    try:
        return max(1, min(28, int(raw)))
    except (TypeError, ValueError):
        return 1


def savings_balance() -> float:
    raw = get_setting("savings_balance", "0")
    try:
        return float(raw)
    except (TypeError, ValueError):
        return 0.0


def set_savings(balance: float) -> None:
    set_setting("savings_balance", f"{balance:.2f}")


def categories() -> list[str]:
    return list(_DEFAULT_CATEGORIES)