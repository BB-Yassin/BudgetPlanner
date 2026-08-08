Build a DESKTOP finance/budget tracking app (not a web app) with the following specs:

IMPORTANT: This must run as a native desktop application, packaged into a Windows .exe. 
Use Tauri to wrap the app — do not build this as a browser-only web app.

STACK:
- Frontend: React + Vite + TailwindCSS
- Backend: FastAPI (Python) with SQLite for storage
- Desktop shell: Tauri (Rust) — FastAPI backend runs as a bundled sidecar process, 
  Tauri spawns it on app startup and shuts it down on app close
- Final build target: standalone .exe via `tauri build`

CORE FEATURES:
1. Monthly Budget Setup
   - User can set a total budget amount for the current month
   - Budget can be edited/updated at any time
   - App should auto-detect month changes and prompt for a new budget (carry over unspent or reset — ask me before implementing)

2. Expense Entry
   - Simple form: amount, category (dropdown: Food, Transport, Bills, Shopping, Entertainment, Other), optional note, date (defaults to today)
   - Fast entry flow — should take under 5 seconds to log an expense
   - List of today's/recent expenses shown right below the entry form

3. Dashboard (main screen)
   - Big, clear "Remaining budget" number at the top (Budget - Total Spent)
   - Progress bar showing % of budget used, with color states (green <70%, yellow 70-90%, red >90%)
   - Small breakdown by category (simple bar or donut chart)
   - Recent transactions list (last 10), editable/deletable inline

4. History
   - View past months' budgets vs actual spending
   - Simple month picker

DESIGN REQUIREMENTS:
- Minimal, clean, intuitive — no clutter, no unnecessary steps
- Large readable numbers for money amounts
- Whitespace-heavy layout, soft shadows, rounded corners
- Neutral color palette with one accent color for actions/highlights
- Should feel usable without any onboarding or instructions
- Native desktop window (not a browser tab) — use Tauri's window config for title bar, fixed min-size, etc.

DATA:
- Store everything locally in SQLite via FastAPI
- No auth needed — single user, local desktop app
- Data persists on disk between app restarts (store the SQLite file in the app's local data directory, not a temp folder)

BACKEND API (FastAPI):
- POST /budget — set/update monthly budget
- GET /budget/current — get current month budget + spent total
- POST /expenses — add expense
- GET /expenses — list expenses (with optional month filter)
- DELETE /expenses/{id} — delete expense
- PUT /expenses/{id} — edit expense
- GET /summary/{month} — category breakdown + totals for a given month

PROJECT STRUCTURE:
- /frontend — React app (built and served as static files inside Tauri)
- /backend — FastAPI app (packaged with PyInstaller as the Tauri sidecar binary)
- /src-tauri — Tauri config, sidecar binary reference, window settings
- Keep components small and reusable (BudgetCard, ExpenseForm, ExpenseList, CategoryChart)

BUILD STEPS TO SET UP:
1. Scaffold Tauri + React project (`npm create tauri-app`)
2. Build FastAPI backend with SQLite models
3. Package FastAPI backend into a standalone binary with PyInstaller
4. Configure the PyInstaller binary as a Tauri sidecar in tauri.conf.json
5. Build frontend screens starting with the Dashboard
6. Verify `tauri dev` runs the full app locally, then `tauri build` produces the final .exe

Start with step 1 and 2, confirm the backend works standalone, then move to sidecar integration before building out the UI.