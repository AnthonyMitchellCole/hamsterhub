# HamsterHub Agent Instructions

## Quick Start
```bash
npm install
npm start
```
Server runs at `http://localhost:3000`

## Project Structure
```
hamsterhub/
├── data/                    # JSON database (human-readable)
│   ├── team.json           # Team members
│   ├── tasks.json          # Tasks with status/priority
│   ├── activities.json     # Activity log
│   ├── transactions.json   # Income/expense transactions
│   ├── budgets.json        # Budgets & financial goals
│   ├── settings.json       # Stats and chart data
│   └── user.json           # Current user profile
├── src/
│   ├── app.js              # Express server entry point
│   ├── routes/             # API endpoints
│   │   ├── team.js         # GET/POST/PUT/DELETE /api/team
│   │   ├── tasks.js        # GET/POST/PUT/DELETE /api/tasks
│   │   ├── transactions.js # GET/POST/PUT/DELETE /api/transactions
│   │   ├── budgets.js      # GET/POST/PUT/DELETE /api/budgets, /api/budgets/goals
│   │   ├── activities.js   # GET/POST /api/activities
│   │   ├── stats.js        # GET /api/stats, /api/stats/charts, /api/stats/finance
│   │   ├── user.js         # GET/PUT /api/user
│   │   └── export.js       # GET /api/export/excel, /api/export/csv-zip
│   ├── utils/
│   │   └── db.js           # JSON file read/write helpers
│   └── public/             # Frontend (served statically)
│       ├── app.html        # Main SPA
│       ├── scripts/
│       │   ├── classes/    # Singleton managers
│       │   │   ├── AppState.js
│       │   │   ├── SoundManager.js
│       │   │   ├── ThemeManager.js
│       │   │   └── GameTimeManager.js
│       │   ├── components/ # Feature UI modules
│       │   │   ├── navigation.js
│       │   │   ├── charts.js
│       │   │   ├── dashboard.js
│       │   │   ├── team.js
│       │   │   ├── tasks.js
│       │   │   ├── transactions.js
│       │   │   ├── finance.js
│       │   │   ├── settings.js
│       │   │   ├── notifications.js
│       │   │   └── search.js
│       │   ├── api.js      # Frontend API wrapper
│       │   └── main.js     # App initialization
│       └── styles/         # CSS files
└── package.json
```

## Key Commands
| Command | Description |
|---------|-------------|
| `npm install` | Install dependencies (express, cors) |
| `npm start` | Start server on port 3000 |
| `npm run dev` | Start with auto-reload (Node 18+) |

## API Endpoints
- `GET /api/team` - All team members
- `GET /api/tasks` - All tasks (supports `?status=done` filter)
- `GET /api/transactions` - All transactions (supports `?type=income&status=completed&startDate=&endDate=`)
- `GET /api/transactions/summary` - Revenue totals and stats for dashboard
- `GET /api/budgets` - All budgets with calculated spent amounts
- `GET /api/budgets/:id` - Single budget with spending breakdown
- `GET /api/budgets/goals/all` - All financial goals with progress
- `GET /api/budgets/goals/:id` - Single goal with progress
- `GET /api/stats` - Dashboard statistics (all data calculated from real database)
- `GET /api/stats/charts` - Task chart data (weekly progress, task distribution)
- `GET /api/stats/charts/transactions` - Transaction chart data (revenue trend, category breakdown)
- `GET /api/stats/finance` - Comprehensive financial summary (net income, savings rate, budget health, goals)
- `GET /api/activities?limit=10` - Recent activities
- `GET /api/user` - Current user profile
- `POST /api/team` - Add member `{name, role, email}`
- `POST /api/tasks` - Add task `{title, dueDate, assignedTo, priority}`
- `POST /api/transactions` - Add transaction `{type, category, amount, description, date, status, client, reference}`
- `POST /api/budgets` - Create budget `{name, type, category, amount, period, color, alertThreshold}`
- `POST /api/budgets/goals` - Create goal `{name, targetAmount, deadline, type, category, color}`
- `PUT /api/tasks/:id` - Update task (toggle status with `{status: "done"}`)
- `PUT /api/transactions/:id` - Update transaction
- `PUT /api/budgets/:id` - Update budget
- `PUT /api/budgets/goals/:id` - Update goal
- `DELETE /api/transactions/:id` - Delete transaction
- `DELETE /api/budgets/:id` - Delete budget
- `DELETE /api/budgets/goals/:id` - Delete goal
- `GET /api/export/excel` - Download Excel report (.xlsx) with all data
- `GET /api/export/csv-zip` - Download ZIP archive with CSV files

## Browser Testing
1. Navigate to `http://localhost:3000`
2. Wait for hamster loading animation to complete
3. **Dashboard**: Verify stats cards show data (revenue from transactions), chart carousel with Revenue/Tasks pages, activities list
4. **Team**: Click "Team" in sidebar, verify 8 member cards display with skills
5. **Tasks**: Click "Tasks", verify task list with checkboxes and progress bar
6. **Transactions**: Click "Transactions", verify transaction list with summary cards and category icons on each transaction
7. **Finance**: Click "Finance" in sidebar, verify:
   - Overview stats (Net Income, Savings Rate, Budget Health, Goal Progress)
   - Cash Flow chart showing income vs expenses
   - Budget cards with progress bars (click to view details)
   - Financial goals with progress indicators
   - Top spending categories list
8. **Add Budget**: On Finance page, click "New Budget", fill form (name, category, amount, period), select color - verify card appears
9. **Add Goal**: On Finance page, click "New Goal", select type, fill form - verify goal appears with progress bar
10. **Add Task**: Click "New Task", fill form, submit - verify it appears in list
11. **Add Transaction**: Click "Add Transaction", fill form (type, category, amount, description) - verify it appears and dashboard/finance updates
12. **Complete Task**: Click checkbox on a task - verify it toggles and persists on refresh
13. **Add Member**: Go to Team, click "Add Member", fill form - verify card appears
14. **Generate Report**: On Dashboard, click "Generate Report" in Quick Actions - select format (Excel or CSV ZIP), click Generate - verify file downloads

## Transaction Data Model
```json
{
  "id": "string",
  "type": "income | expense",
  "category": "sales | subscription | consulting | refund | salary | supplies | software | marketing | other",
  "amount": "number (always positive)",
  "description": "string",
  "reference": "string | null (Invoice #, PO #)",
  "date": "ISO date string",
  "status": "completed | pending | cancelled",
  "assignedTo": "team member id | null",
  "client": { "name": "string", "email": "string | null" } | null,
  "tags": ["string"],
  "createdAt": "ISO timestamp",
  "updatedAt": "ISO timestamp"
}
```

## Budget Data Model
```json
{
  "id": "string",
  "name": "Budget Name",
  "type": "category | custom",
  "category": "marketing | software | supplies | salary | other | null",
  "amount": "number (budget limit)",
  "period": "monthly | weekly | yearly",
  "startDate": "ISO date string",
  "color": "hsl(280, 60%, 55%)",
  "alertThreshold": "number 50-100 (percentage)",
  "isActive": "boolean",
  "createdAt": "ISO timestamp"
}
```

## Financial Goal Data Model
```json
{
  "id": "string",
  "name": "Goal Name",
  "targetAmount": "number",
  "currentAmount": "number (calculated dynamically)",
  "deadline": "ISO date string",
  "type": "income | savings | expense_reduction",
  "category": "string | null (for expense_reduction type)",
  "color": "hsl(150, 70%, 45%)",
  "isActive": "boolean",
  "createdAt": "ISO timestamp"
}
```

## Data Files
All data is stored as JSON in `/data`. Files can be directly edited when server is stopped.
- Changes persist automatically via API
- Backup by copying the `/data` folder

## Tech Stack
- **Backend**: Express.js, Node.js
- **Frontend**: jQuery, Chart.js, vanilla CSS
- **Database**: JSON files (no external DB required)
- **Font**: Nunito (Google Fonts CDN)

## CSS Guidelines

### File Size Limit
- **Maximum 500 lines per CSS file** - Split larger files into focused modules

### CSS File Structure
CSS files are loaded in order in `app.html`. Location: `/src/public/styles/`

| File | Purpose | ~Lines |
|------|---------|--------|
| `variables.css` | CSS custom properties, dark/light themes | 95 |
| `style.css` | Reset & base styles | 75 |
| `spinner.css` | Loading overlay & hamster animation | 274 |
| `app.css` | Layout (sidebar, header, main content) | 325 |
| `cards.css` | Cards, stats, activity feed, quick actions | 160 |
| `buttons.css` | Buttons, charts section & chart carousel | 210 |
| `team.css` | Team grid & cards | 110 |
| `tasks.css` | Tasks list, cards, filters, progress | 190 |
| `transactions.css` | Transaction list & cards with category icons | 185 |
| `forms.css` | Form inputs, toggles, volume control | 290 |
| `settings.css` | Settings page layout | 95 |
| `modals.css` | Modal base & team member modal | 345 |
| `modal-transaction.css` | Transaction view modal | 420 |
| `modal-export.css` | Export report modal | 280 |
| `finance.css` | Finance page, budget cards, goal bars | 350 |
| `modal-budget.css` | Budget & goal modals | 300 |
| `notifications.css` | Notification drawer | 310 |
| `search.css` | Global search dropdown | 340 |
| `gametime.css` | Game time controls | 160 |
| `toast.css` | Toast notification system | 220 |
| `activities.css` | Activities page styles | ~100 |
| `theme-toggle.css` | Theme toggle switch | ~100 |
| `ai-generate.css` | AI generation button styles | ~100 |
| `empty-states.css` | Empty state illustrations & animations | 280 |
| `dark-mode.css` | Dark theme overrides (includes finance) | 990 |
| `responsive.css` | Media queries | 115 |

### Organization Principles
1. **One component/feature per file** - Keep styles focused
2. **Dark mode in separate file** - All `[data-theme="dark"]` overrides in `dark-mode.css`
3. **Responsive styles separate** - All `@media` queries in `responsive.css`
4. **Shared animations** - Keyframes can be duplicated across files if only used locally; common ones go in the file where first defined

### When Adding New CSS
1. Identify the appropriate existing file, or create a new focused file
2. If a file approaches 500 lines, split it by sub-component
3. Add new files to `app.html` in logical order (before dark-mode.css and responsive.css)
4. Update this table when adding new CSS files

## JavaScript Guidelines

### File Size Limit
- **Maximum 500 lines per JS file** - Split larger files into focused modules

### JavaScript File Structure
JS files are loaded in order in `app.html`. Location: `/src/public/scripts/`

| Folder | File | Purpose | ~Lines |
|--------|------|---------|--------|
| classes/ | AppState.js | Global state & shared utilities | 95 |
| classes/ | SoundManager.js | Audio playback manager | 70 |
| classes/ | ThemeManager.js | Dark/light theme handling | 55 |
| classes/ | GameTimeManager.js | Game time & Socket.IO | 160 |
| components/ | navigation.js | Sidebar, page nav, escape handlers | 165 |
| components/ | charts.js | Chart.js rendering & carousel | 320 |
| components/ | dashboard.js | Dashboard stats, activities, quick actions, export | 290 |
| components/ | team.js | Team grid & member modal | 220 |
| components/ | tasks.js | Task list & add task modal | 240 |
| components/ | transactions.js | Transactions list, modals & category icons | 420 |
| components/ | finance.js | Finance page, budgets, goals, charts | 480 |
| components/ | settings.js | User settings & preferences | 195 |
| components/ | notifications.js | Notification drawer | 280 |
| components/ | search.js | Global search functionality | 340 |
| - | api.js | API wrapper (HamsterAPI) with budgets/goals | 370 |
| - | main.js | App initialization coordinator | 60 |

### Organization Principles
1. **Classes folder** - Singleton managers exposed on `window` (e.g., `window.SoundManager`)
2. **Components folder** - Feature-specific UI modules with `init()` and `load()` methods
3. **Each module exposes itself on `window`** for cross-module access
4. **Shared utilities** in `AppState` (e.g., `AppState.getTimeAgo()`, `AppState.formatDate()`)

### When Adding New JavaScript
1. Identify the appropriate existing file, or create a new focused file
2. If a file approaches 500 lines, split it by sub-component
3. Add new files to `app.html` in the correct load order (classes before components, components before main.js)
4. Update this table when adding new JS files
5. Expose modules on `window` for cross-module communication

## Notes
- Port configurable via `PORT` env variable
- CORS enabled for all origins
- Static files served from `/src/public`
- Activity logging automatic on task/member changes
- Dashboard stats and charts are calculated dynamically from real database data
- Dashboard has paginated charts: Page 1 = Revenue charts (income/expense trend, category breakdown), Page 2 = Task charts (weekly progress, task distribution)
- Finance page provides budgets with automatic spending tracking based on transaction categories
- Budget spending is calculated in real-time from transaction data for the current period (weekly/monthly/yearly)
- Financial goals track progress automatically: income goals sum all income, savings goals calculate net (income - expenses), expense reduction goals track category spending vs target

