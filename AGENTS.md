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
│   ├── settings.json       # Stats and chart data
│   └── user.json           # Current user profile
├── src/
│   ├── app.js              # Express server entry point
│   ├── routes/             # API endpoints
│   │   ├── team.js         # GET/POST/PUT/DELETE /api/team
│   │   ├── tasks.js        # GET/POST/PUT/DELETE /api/tasks
│   │   ├── transactions.js # GET/POST/PUT/DELETE /api/transactions
│   │   ├── activities.js   # GET/POST /api/activities
│   │   ├── stats.js        # GET /api/stats, /api/stats/charts, /api/stats/charts/transactions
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
- `GET /api/stats` - Dashboard statistics (all data calculated from real database)
- `GET /api/stats/charts` - Task chart data (weekly progress, task distribution)
- `GET /api/stats/charts/transactions` - Transaction chart data (revenue trend, category breakdown)
- `GET /api/activities?limit=10` - Recent activities
- `GET /api/user` - Current user profile
- `POST /api/team` - Add member `{name, role, email}`
- `POST /api/tasks` - Add task `{title, dueDate, assignedTo, priority}`
- `POST /api/transactions` - Add transaction `{type, category, amount, description, date, status, client, reference}`
- `PUT /api/tasks/:id` - Update task (toggle status with `{status: "done"}`)
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `GET /api/export/excel` - Download Excel report (.xlsx) with all data
- `GET /api/export/csv-zip` - Download ZIP archive with CSV files

## Browser Testing
1. Navigate to `http://localhost:3000`
2. Wait for hamster loading animation to complete
3. **Dashboard**: Verify stats cards show data (revenue from transactions), chart carousel with Revenue/Tasks pages, activities list
4. **Team**: Click "Team" in sidebar, verify 8 member cards display with skills
5. **Tasks**: Click "Tasks", verify task list with checkboxes and progress bar
6. **Transactions**: Click "Transactions", verify transaction list with summary cards (Total Revenue, Income, Expenses, Pending)
7. **Add Task**: Click "New Task", fill form, submit - verify it appears in list
8. **Add Transaction**: Click "Add Transaction", fill form (type, category, amount, description) - verify it appears and dashboard updates
9. **Complete Task**: Click checkbox on a task - verify it toggles and persists on refresh
10. **Add Member**: Go to Team, click "Add Member", fill form - verify card appears
11. **Generate Report**: On Dashboard, click "Generate Report" in Quick Actions - select format (Excel or CSV ZIP), click Generate - verify file downloads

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
| `transactions.css` | Transaction list & cards | 145 |
| `forms.css` | Form inputs, toggles, volume control | 290 |
| `settings.css` | Settings page layout | 95 |
| `modals.css` | Modal base & team member modal | 345 |
| `modal-transaction.css` | Transaction view modal | 420 |
| `modal-export.css` | Export report modal | 280 |
| `notifications.css` | Notification drawer | 310 |
| `search.css` | Global search dropdown | 340 |
| `gametime.css` | Game time controls | 160 |
| `dark-mode.css` | Dark theme overrides | 290 |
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
| components/ | navigation.js | Sidebar, page nav, escape handlers | 120 |
| components/ | charts.js | Chart.js rendering & carousel | 320 |
| components/ | dashboard.js | Dashboard stats, activities, quick actions, export | 290 |
| components/ | team.js | Team grid & member modal | 220 |
| components/ | tasks.js | Task list & add task modal | 240 |
| components/ | transactions.js | Transactions list & both modals | 340 |
| components/ | settings.js | User settings & preferences | 195 |
| components/ | notifications.js | Notification drawer | 280 |
| components/ | search.js | Global search functionality | 340 |
| - | api.js | API wrapper (HamsterAPI) | 294 |
| - | main.js | App initialization coordinator | 55 |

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

