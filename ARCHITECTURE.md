# SmartSpend AI — Architecture, File Reference & Feature Logic

## 1. Project Architecture

SmartSpend AI uses a **decoupled dual-stack architecture** inside [`SmartSpend-AI/`]:

1. **Active Client-Side SPA (Frontend):** A **React 19 + Vite + Tailwind CSS v4** single-page application where all UI rendering, routing, state management (`React Context + useReducer`), financial calculations, and persistence (`window.localStorage` under `smartspend:v2` and `smartspend:theme`) run in the browser.
2. **Parallel REST API Server (Backend):** A **Python FastAPI + Pydantic** server ([`backend/main.py`]) that mirrors the domain logic in [`backend/logic/`] and persists state to a flat JSON file (`backend/data.json`, created on first write).

```text
┌──────────────────────────────────────────────────────────────────────┐
│                        Browser (Active Runtime)                      │
│  index.html + style.css                                              │
│    └─▶ main.jsx (BrowserRouter + FinanceProvider)                    │
│          └─▶ App.jsx (Routes, Theme, ToastProvider, Modals/Drawers)  │
│                └─▶ Pages & Components (UI + Recharts)                │
│                      └─▶ useFinance.js ──▶ FinanceContext.jsx        │
│                                              ├─▶ src/utils/*.js      │
│                                              └─▶ useLocalStorage.js  │
│                                                   └─▶ localStorage   │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                  Python Backend (Parallel REST API)                  │
│  HTTP (/api/*) ──▶ FastAPI + Pydantic (backend/main.py)              │
│                      └─▶ backend/logic/*.py ──▶ backend/data.json    │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 2. File & Folder Architecture

```text
SmartSpend-AI/
├── .github/                  # GitHub templates & CI workflow
├── backend/                  # FastAPI REST API, Python logic & tests
│   ├── logic/                # Pure Python business logic modules
│   └── tests/                # Python unittest suites
├── public/                   # Static favicon assets
├── src/                      # React 19 frontend application
│   ├── components/           # Feature components
│   │   ├── layout/           # App shell navigation & headers
│   │   └── ui/               # Reusable UI primitives
│   ├── context/              # Global state (Context + useReducer)
│   ├── data/                 # Categories, slides, seed data
│   ├── hooks/                # Custom React hooks
│   ├── pages/                # Route-level page components
│   ├── styles/               # Tailwind CSS v4 & theme variables
│   └── utils/                # Pure JS business logic
└── tests/                    # Vitest unit & component tests
```

---

## 3. Purpose of Each File & Project Impact

### Root Configuration & CI
| File | Language | Purpose & Impact |
| :--- | :--- | :--- |
| `package.json` | JSON | Defines dependencies (`react`, `react-router-dom`, `recharts`, `lucide-react`, `tailwindcss`, `vite`, `vitest`) and scripts (`dev`, `build`, `lint`, `test`). |
| `package-lock.json` | JSON | Locks exact npm dependency versions for reproducible installs. |
| `vite.config.js` | JavaScript | Configures Vite with React + Tailwind plugins and Vitest (`jsdom`, `globals: true`, `setupFiles`). |
| `eslint.config.js` | JavaScript | Configures ESLint 10 with React Hooks and React Refresh rules. |
| `index.html` | HTML | Root HTML shell, loads `Plus Jakarta Sans` font and mounts `#root` via `/src/main.jsx`. |
| `.gitignore` | Text | Excludes `node_modules`, `dist`, logs, and editor files from Git. |
| `README.md` | Markdown | Project overview, scripts, and Git workflow documentation. |
| `.github/workflows/ci.yml` | YAML | GitHub Actions CI running `npm ci`, `npm run lint`, `npm test`, and `npm run build` on push/PR. |
| `.github/pull_request_template.md` | Markdown | Standardizes PR descriptions. |
| `.github/ISSUE_TEMPLATE/bug_report.md` | Markdown | Bug report issue template. |
| `.github/ISSUE_TEMPLATE/feature_request.md` | Markdown | Feature request issue template. |
| `public/favicon.svg`, `public/favicon.png` | SVG / PNG | App brand icons used in `index.html` and `Sidebar.jsx`. |

### `src/` — Bootstrap, Styles, State, Hooks & Data
| File | Language | Purpose & Impact |
| :--- | :--- | :--- |
| `src/main.jsx` | JS + JSX | Mounts React app, wraps `<App />` in `<BrowserRouter>` and `<FinanceProvider>`. |
| `src/App.jsx` | JS + JSX | Defines routes (`/dashboard`, `/transactions`, `/routine`, `/budgets`, `/goals`, `/installments`, `/profile`, `/about`), light/dark theme persistence (`smartspend:theme`), `<ToastProvider>`, `<QuickAddModal>`, and `<AIChatbotDrawer>`. |
| `src/styles/style.css` | CSS | Imports Tailwind v4, defines light/dark CSS variables (`--bg-page`, `--surface-card`, `--text-main`, `--border-subtle`), brand gradients, and `.fintech-card`. |
| `src/context/FinanceContext.jsx` | JS + JSX | Global state store (`useReducer`) managing `transactions`, `budgets`, `goals`, `routineExpenses`, `bankAccounts`, `installments`, and `profile`; auto-logs recurring monthly salary and syncs to `localStorage` (`smartspend:v2`). |
| `src/hooks/useFinance.js` | JavaScript | Custom hook exposing `FinanceContext` with a provider-boundary guard. |
| `src/hooks/useLocalStorage.js` | JavaScript | Syncs React state to `window.localStorage` with JSON parse/serialize error handling. |
| `src/data/categories.js` | JavaScript | Defines expense categories (`Food`, `Drinks`, `Transport`, `Shopping`, `Housing`, `Bills`, `Entertainment`, `Healthcare`, `Education`, `Travel`, `Other`) with Lucide icons and colors. |
| `src/data/seedData.js` | JavaScript | Sample transactions, budgets, goals, routines, and bank accounts (reference data). |
| `src/data/slides.json` | JSON | Pitch deck slides rendered on `AboutPage.jsx`. |

### `src/pages/` — Route Pages
| File | Language | Purpose & Impact |
| :--- | :--- | :--- |
| `src/pages/DashboardPage.jsx` | JS + JSX | Main overview: hero balance card, category donut chart, 3-month cashflow bar chart, smart tips, recent transactions, active budgets, goals, routine projection widget, and bank accounts. |
| `src/pages/TransactionsPage.jsx` | JS + JSX | Income/expense entry form, monthly summary cards, search/type/category/month/sort filters, transaction list, and delete confirmation with Undo toast. |
| `src/pages/BudgetsPage.jsx` | JS + JSX | Create, inline-edit, and delete monthly category budgets with 80%/100% alert banners. |
| `src/pages/GoalsPage.jsx` | JS + JSX | Create savings goals, deposit funds, track progress rings, and view overview totals. |
| `src/pages/InstallmentsPage.jsx` | JS + JSX | Create/edit/delete installments with **multi-select alert durations**, interactive calendar, overdue/near-to-pay/upcoming/paid cards, and **Mark Paid** with **Mark Unpaid** undo toast. |
| `src/pages/AboutPage.jsx` | JS + JSX | Renders project pitch banner and slides from `slides.json`. |

### `src/components/` — Feature, Layout & UI Components
| File | Language | Purpose & Impact |
| :--- | :--- | :--- |
| `src/components/RoutineExpensePlanner.jsx` | JS + JSX | Per-month routine planner with **Times per Day** & **Times Per Month** counters, weekday selector, **Apply to Months** multi-month creator, inline Edit (**This Month Only** / **Every Upcoming Month**), status badges/colors, Mark Paid toggle, and Delete + Undo toast. |
| `src/components/InstallmentCalendar.jsx` | JS + JSX | Interactive **Week / Month / Year** calendar with color-coded event pills, day agenda drawer, and inline Edit / Mark Paid actions. |
| `src/components/InstallmentCard.jsx` | JS + JSX | Displays installment amount, due date, multiple alert labels, color-coded status (`PAID`, `OVERDUE`, `DUE TODAY`, `NEAR TO PAY`, `UPCOMING`), and Mark Paid / Edit / Delete buttons. |
| `src/components/AIChatbotDrawer.jsx` | JS + JSX | Slide-over rule-based conversational assistant supporting balance queries, natural-language transaction add/delete, income updates, routine estimates, and bank account listing. |
| `src/components/ProfileBankManager.jsx` | JS + JSX | Manages user profile (name, recurring monthly income, currency), bank accounts, and a live Bank SMS Auto-Sync simulator. |
| `src/components/DashboardHero.jsx` | JS + JSX | Animated count-up balance, income, expenses, and savings rate hero card. |
| `src/components/CategoryChart.jsx` | JS + JSX | Recharts interactive donut chart breaking down monthly expenses by category. |
| `src/components/MonthlyBarChart.jsx` | JS + JSX | Recharts 3-month income vs. expenses bar chart. |
| `src/components/TransactionForm.jsx` | JS + JSX | Inline income/expense creation form. |
| `src/components/TransactionList.jsx` | JS + JSX | Scrollable, sorted transaction list with category icons and delete action. |
| `src/components/RecentTransactions.jsx` | JS + JSX | Dashboard widget showing the latest 5 transactions. |
| `src/components/QuickAddModal.jsx` | JS + JSX | Global modal for fast income/expense entry from anywhere in the app. |
| `src/components/BudgetBar.jsx` | JS + JSX | Category budget progress bar with inline limit editing. |
| `src/components/GoalCard.jsx` | JS + JSX | Savings goal card with progress ring, ETA, and deposit input. |
| `src/components/AlertBanner.jsx` | JS + JSX | Dismissible 80% warning / 100% danger budget alert banners. |
| `src/components/InsightList.jsx` | JS + JSX | Displays dismissible rule-based financial tips. |
| `src/components/Navbar.jsx`, `SummaryCards.jsx` | JS + JSX | Legacy Phase 1 components (kept for reference; replaced by `Sidebar` and `DashboardHero`). |
| `src/components/layout/Sidebar.jsx` | JS + JSX | Desktop sticky navigation sidebar with Quick Add, AI Assistant trigger, route links, and theme toggle. |
| `src/components/layout/BottomNav.jsx` | JS + JSX | Mobile bottom navigation bar with center Quick Add button. |
| `src/components/layout/PageHeader.jsx` | JS + JSX | Consistent page title, subtitle, and action slot header. |
| `src/components/ui/*` | JS + JSX | Reusable primitives: `Badge.jsx`, `Button.jsx`, `Card.jsx`, `EmptyState.jsx`, `IconBadge.jsx`, `Modal.jsx`, `ProgressBar.jsx`, `ProgressRing.jsx`, `ThemeToggle.jsx`, `Toast.jsx` (with Undo action support). |

### `src/utils/` & `tests/` — Client Business Logic & Tests
| File | Language | Purpose & Impact |
| :--- | :--- | :--- |
| `src/utils/calculations.js` | JavaScript | Pure math: totals, balance, category grouping, calendar stats (`workdays` vs `weekendDays`), `getRoutinesForMonth`, `calculateRecurringScheduleExpense` (`times` & `timesPerMonth`), and `getRoutineMonthSummary`. |
| `src/utils/budget.js` | JavaScript | Computes category spend, percent used, `ok`/`warning`/`danger` statuses, and alerts. |
| `src/utils/goals.js` | JavaScript | Computes goal completion %, `isGoalMet`, and months remaining. |
| `src/utils/insights.js` | JavaScript | Deterministic 4-rule insight engine (top category, small purchases `< 10`, overspend pace, budget alerts). |
| `src/utils/bankSmsParser.js` | JavaScript | Regex-based SMS parser extracting amount, type, merchant, card last-4 digits, and category (`Food`, `Drinks`, etc.). |
| `src/utils/formatters.js` | JavaScript | `Intl.NumberFormat` / `Intl.DateTimeFormat` helpers (default `EGP`). |
| `tests/*.test.js(x)` | JS / JSX | Vitest suites (`setup.js`, `bankSmsParser.test.js`, `budget.test.js`, `calculations.test.js`, `goals.test.js`, `insights.test.js`, `routinePlanner.test.jsx`, `installmentsPage.test.jsx`). |

### `backend/` — FastAPI Server, Python Logic & Tests
| File | Language | Purpose & Impact |
| :--- | :--- | :--- |
| `backend/main.py` | Python | FastAPI app with Pydantic schemas and REST routes (`/api/health`, `/api/state`, `/api/transactions`, `/api/budgets`, `/api/goals`, `/api/routines`, `/api/bank-accounts`, `/api/profile`, `/api/dashboard`, `/api/sms/parse`, `/api/installments*`) persisted to `data.json`. |
| `backend/requirements.txt` | Text | Python dependencies (`fastapi`, `uvicorn`, `pydantic`, `pytest`, `httpx`). |
| `backend/logic/*.py` | Python | Server-side equivalents: `__init__.py`, `calculations.py`, `budget.py`, `goals.py`, `insights.py`, `bank_sms_parser.py`, `formatters.py`, `installments.py`. |
| `backend/tests/*.py` | Python | Unit & API tests: `test_calculations.py`, `test_core.py`, `test_api.py`, `test_installments.py`. |

---

## 4. Features Added & Core Logic Explained

1. **Routine Expense Planner (`RoutineExpensePlanner.jsx` & `calculations.js`):**
   - **Per-Month Scoping:** Routines store `{ year, month }`. `getRoutinesForMonth()` filters items by the selected month/year dropdown, and the month dropdown displays item counts (e.g., `December (3)`).
   - **Times per Day & Times Per Month:** Two side-by-side counters (`times` and `timesPerMonth`). Total occurrences for a month are calculated as:
     $$\text{occurrences} = (\text{selectedWeekdayCount} \times \text{timesPerDay}) + \text{timesPerMonth}$$
   - **Multi-Month Creation:** Selecting multiple months (`Jan`–`Dec`, `This Month`, `Rest of Year`, `All 12 Months`) dispatches `ADD_ROUTINE_EXPENSES` with a shared `seriesId`.
   - **Edit Scope (`This Month Only` vs `Every Upcoming Month`):** Editing can update just the current month (`UPDATE_ROUTINE_EXPENSE`) or propagate changes to the current and all future months sharing the `seriesId` (or matching `title` + `category`) via `UPDATE_ROUTINE_EXPENSES_UPCOMING`.
   - **Status Colors & Paid Toggle:** Must-pay categories (`Bills`, `Housing`, `Healthcare`, `Education`) show **Overdue / Due This Month** (Red) and **Near to Pay** (Amber); habit routines (`Food`, `Drinks`, `Transport`, etc.) show **Active** (Blue), **Upcoming** (Violet), **Past Month** (Slate), or **Paid** (Emerald).
   - **Delete + Undo Toast:** Deleting dispatches `DELETE_ROUTINE_EXPENSE` and triggers a toast with an **Undo** button (`RESTORE_ROUTINE_EXPENSE`).

2. **Installments & Calendar (`InstallmentsPage.jsx`, `InstallmentCalendar.jsx`, `InstallmentCard.jsx`):**
   - **Multiple Alerts:** Users can toggle multiple alert windows (`1 day`, `3 days`, `1 week`, `2 weeks`, `1 month` before due date), stored in `alertDaysList` with `alertDays` set to the maximum window.
   - **Week / Month / Year Calendar:** Switches between a 7-day week strip, a full month grid, and a 12-month year summary grid.
   - **Paid → Salary/Balance Deduction & Mark Unpaid Undo:** `MARK_INSTALLMENT_PAID` automatically inserts a linked `Bills` expense transaction (`installmentId`) to decrement the installment amount from salary/balance, and shows a toast with **Mark Unpaid** (`MARK_INSTALLMENT_UNPAID`) which reverts the status and removes the linked transaction.

3. **Categories (`categories.js`):**
   - Standardized `Food & Dining` → **`Food`** and `Coffee & Drinks` → **`Drinks`** across UI, SMS parsers, seed data, and tests.

---

## 5. Skills & Upgrades to Add Next

1. **AI Chatbot Skill (LLM-Powered Assistant):**
   - Upgrade [`AIChatbotDrawer.jsx`](file:///D:/Downloads/NU/Software%20Engineer/Project/SpendSmart-backup/SmartSpend-AI/src/components/AIChatbotDrawer.jsx) from regex/keyword matching to a structured **Gemini API** tool-calling assistant (using `gemini-api-dev` / function calling) that can query live budgets/installments, explain spending trends, and execute confirmed `ADD_TRANSACTION` / `ADD_BUDGET` actions.
2. **Voice-to-Text Skill (Speech Input):**
   - Add microphone voice input to `AIChatbotDrawer.jsx` and `QuickAddModal.jsx` using the browser **Web Speech API** (`SpeechRecognition` / `webkitSpeechRecognition`) or **Gemini Live / Audio Transcription**, allowing hands-free expense logging (e.g., *"Spent 120 EGP on Food"*).
3. **Compatibilty To Export & Use On Mobile For SMS Banking Feature:**
4. **Professional UI Components (`21st.dev`):**
   - Upgrade visual polish using modern React + Tailwind components from [21st.dev Community Components](https://21st.dev/community/components) (e.g., animated bento cards, command-palette quick search, glassmorphic drawers, and interactive metric cards) while preserving the existing `--bg-page` / `--surface-card` theme tokens.

4. **Compatibility to Export & Use on Mobile for SMS Banking Feature:**
   - **Mobile Wrapper / Native Bridge (Capacitor or React Native):** Package the React SPA with Capacitor (or share [`src/utils/bankSmsParser.js`](file:///D:/Downloads/NU/Software%20Engineer/Project/SpendSmart-backup/SmartSpend-AI/src/utils/bankSmsParser.js) with React Native) so Android can register `RECEIVE_SMS` / `READ_SMS` permissions and a background `BroadcastReceiver` to intercept bank debit/credit alerts automatically.
   - **Unified SMS-to-Ledger Pipeline:** Feed intercepted SMS text directly into `parseBankSms()` (or `POST /api/sms/parse`) to extract amount, merchant, card suffix, and category (`Food`, `Drinks`, `Transport`, etc.), then dispatch `ADD_TRANSACTION` and update the matching `bankAccounts` balance automatically.
   - **Data Export & Sync:** Add JSON/CSV export & import (or sync with `backend/main.py`) so users can back up their `smartspend:v2` ledger from the web app and restore it seamlessly on mobile.
