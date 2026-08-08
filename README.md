# Budget Planner

A fast, minimal **desktop budget tracking app** for Windows. Set a monthly budget, log expenses in seconds, and watch your remaining money at a glance.

Built as a native Windows `.exe` using **Tauri** — a React + Vite frontend wrapped in a lightweight Rust shell, with a **FastAPI (Python + SQLite)** backend running as a bundled sidecar process.

## Features

- **Monthly budget** — set and edit your budget for the current cycle, anytime.
- **Payday-based cycles** — budget runs payday-to-payday (30 days); configurable payday day. Unspent budget rolls over into savings automatically.
- **Quick expense entry** — amount, category, optional note, defaulted to today. Under 5 seconds to log.
- **Dashboard** — big remaining-budget number, colored progress bar (green < 70%, yellow 70–90%, red > 90%), category breakdown, and recent transactions editable/deletable inline.
- **History** — view past cycles' budget vs. actual spending.
- **Savings** — manually add to / subtract from your savings balance.
- **Fully local** — no accounts, no cloud. All data stored in SQLite on your disk.

## Tech Stack

| Layer     | Technology                                    |
|-----------|-----------------------------------------------|
| Desktop   | [Tauri](https://tauri.app/) (Rust shell)      |
| Frontend  | React 19, Vite, Tailwind CSS 4                |
| Backend   | FastAPI, Uvicorn, Pydantic, SQLite            |
| Packaging | PyInstaller (sidecar) + Tauri NSIS installer  |

## Project Structure

```
budgetplanner/
├── frontend/          # React + Vite + Tailwind UI
│   └── src/
│       ├── components/  # BudgetCard, ExpenseForm, ExpenseList, CategoryChart, SavingsPanel
│       ├── views/       # Dashboard, History
│       └── api.js       # Backend HTTP client
├── backend/           # FastAPI + SQLite backend
│   ├── main.py          # API routes
│   ├── database.py      # SQLite connection + schema
│   ├── schemas.py       # Pydantic models
│   └── requirements.txt # Python dependencies
├── src-tauri/         # Tauri config, sidecar wiring, window settings
├── requirements.txt   # Root Python requirements (backend + build tooling)
└── package.json       # Root npm scripts (frontend + Tauri)
```

## Requirements

- Node.js 18+ and npm
- Python 3.10+
- Rust (only when building the desktop app)

## Getting Started

### 1. Install dependencies

```bash
npm install
pip install -r requirements.txt
```

### 2. Run the backend (standalone)

```bash
cd backend
uvicorn main:app --port 8734
```

### 3. Run the frontend (Vite dev server)

```bash
npm --prefix frontend run dev
```

Open `http://localhost:1420` in a browser, or run the whole desktop app with:

```bash
npm run tauri dev
```

`tauri dev` spawns the FastAPI backend as a sidecar on startup and shuts it down on close.

## Building the .exe

```bash
# 1. Package the backend into a sidecar binary (PyInstaller)
#    using backend/budget-backend.spec -> outputs to src-tauri/binaries/

# 2. Build the full desktop installer
npm run tauri build
```

The NSIS installer is produced in `src-tauri/target/release/bundle/`.

## API Overview

| Method | Endpoint                | Description                          |
|--------|-------------------------|--------------------------------------|
| POST   | `/budget`               | Set/update monthly budget            |
| GET    | `/budget/current`       | Current cycle budget + spent total   |
| GET    | `/history`              | Past cycles budget vs actual         |
| POST   | `/expenses`             | Add expense                          |
| GET    | `/expenses`             | List expenses (optional `?month=`)   |
| PUT    | `/expenses/{id}`        | Edit expense                         |
| DELETE | `/expenses/{id}`        | Delete expense                       |
| GET    | `/summary/{month}`      | Category breakdown + totals          |
| GET    | `/savings`              | Savings balance                      |
| POST   | `/savings/adjust`       | Add/subtract savings                 |
| GET/PUT| `/settings`             | Read/update payday day               |
| GET    | `/categories`           | Expense categories                   |

## Data Storage

SQLite database (`budget.db`) lives in the app's data directory:
- **Dev / standalone backend:** `~/.budgetplanner/`
- **Packaged app:** next to the executable (`budget-planner-data/`), so no data is lost between installs.
