# HamsterHub Feature Enhancement Checklist

> **Version:** 1.0  
> **Created:** December 8, 2025  
> **Status:** In Progress

This document tracks all planned feature enhancements for HamsterHub. Check off items as they are completed.

---

## Table of Contents
1. [Phase 1: Quick Wins (UI Polish)](#phase-1-quick-wins-ui-polish)
2. [Phase 2: Interconnectedness](#phase-2-interconnectedness)
3. [Phase 3: Major Features](#phase-3-major-features)
4. [Phase 4: Advanced Features](#phase-4-advanced-features)
5. [Files Reference](#files-reference)

---

## Phase 1: Quick Wins (UI Polish)
*Estimated: 1-2 days each*

### 1.1 Toast Notification System
Replace all browser `alert()` calls with sleek toast notifications.

- [x] **Create ToastManager class**
  - [x] Create `src/public/scripts/classes/ToastManager.js`
  - [x] Implement `show(message, type, duration)` method
  - [x] Add icon mapping for types: `success`, `error`, `info`, `warning`
  - [x] Add auto-dismiss with configurable duration (default 3000ms)
  - [x] Add exit animation before removal

- [x] **Create toast styles**
  - [x] Create `src/public/styles/toast.css`
  - [x] Style `.toast-container` (fixed position, bottom-right)
  - [x] Style `.toast` base with slide-in animation
  - [x] Add colored left border for each type:
    - [x] `.toast.success` - green (`hsl(150, 70%, 45%)`)
    - [x] `.toast.error` - red (`hsl(0, 70%, 55%)`)
    - [x] `.toast.info` - blue (`hsl(220, 70%, 55%)`)
    - [x] `.toast.warning` - amber (`hsl(45, 90%, 50%)`)
  - [x] Add exit animation (`.toast.exiting`)

- [x] **Add toast container to HTML**
  - [x] Add `<div class="toast-container"></div>` to `app.html`
  - [x] Link `toast.css` in `app.html`
  - [x] Link `ToastManager.js` in `app.html`

- [x] **Replace all alerts**
  - [x] Replace alert in `TeamModule.handleSubmitMember()`
  - [x] Replace alert in `TasksModule.handleAddTask()`
  - [x] Replace alert in `TransactionsModule.handleAddTransaction()`
  - [x] Replace alert in `FinanceModule.handleAddBudget()`
  - [x] Replace alert in `FinanceModule.handleAddGoal()`
  - [x] Replace alert in `SettingsModule.handleSaveProfile()`
  - [ ] Replace confirm dialogs with custom modal (optional)

---

### 1.2 Skeleton Loading States SKIP
Replace loading spinner with content placeholder skeletons.

- [ ] **Create skeleton base styles**
  - [ ] Add skeleton styles to `src/public/styles/style.css` or create new file
  - [ ] Create `.skeleton` base class with shimmer animation
  - [ ] Create `@keyframes skeletonShimmer` animation
  - [ ] Create utility classes:
    - [ ] `.skeleton-card` - card placeholder
    - [ ] `.skeleton-text` - text line placeholder
    - [ ] `.skeleton-text-sm` - smaller text
    - [ ] `.skeleton-avatar` - circular avatar placeholder
    - [ ] `.skeleton-chart` - chart area placeholder

- [ ] **Add skeleton templates to HTML**
  - [ ] Team page skeleton (grid of card placeholders)
  - [ ] Tasks page skeleton (list of task card placeholders)
  - [ ] Transactions page skeleton (summary cards + list)
  - [ ] Dashboard skeleton (stats cards + charts + activities)
  - [ ] Finance page skeleton (overview + budgets + goals)

- [ ] **Implement skeleton show/hide logic**
  - [ ] `TeamModule.load()` - show skeleton, hide on data load
  - [ ] `TasksModule.load()` - show skeleton, hide on data load
  - [ ] `TransactionsModule.load()` - show skeleton, hide on data load
  - [ ] `Dashboard.load()` - show skeleton, hide on data load
  - [ ] `FinanceModule.load()` - show skeleton, hide on data load

---

### 1.3 Empty States with Illustrations
Create friendly empty states with hamster-themed illustrations.

- [x] **Design empty state component**
  - [x] Create `.empty-state` container styles
  - [x] Create `.empty-state-illustration` with bounce animation
  - [x] Create `.empty-state-title` styling
  - [x] Create `.empty-state-desc` styling
  - [x] Add call-to-action button styling

- [x] **Create/find hamster SVG illustrations**
  - [x] Empty tasks - hamster on wheel
  - [x] Empty team - lonely hamster
  - [x] Empty transactions - hamster with empty wallet
  - [x] Empty notifications - sleeping hamster
  - [x] Empty search results - hamster with magnifying glass

- [x] **Add empty states to pages**
  - [x] Tasks page - "No tasks yet! Create your first task to get the wheels spinning"
  - [x] Team page - "No team members yet! Add your first furry colleague"
  - [x] Transactions page - "No transactions recorded. Start tracking your finances"
  - [x] Notifications - "All caught up! No new notifications"
  - [x] Search results - "No results found. Try a different search term"
  - [x] Finance budgets - "No budgets created. Set up your first budget"
  - [x] Finance goals - "No goals yet. Define your financial targets"

---

### 1.4 Micro-Interactions Consistency
Standardize hover, active, and focus states across all components.

- [ ] **Add CSS custom properties for interactions**
  - [ ] Add to `variables.css`:
    ```css
    --hover-lift: translateY(-2px);
    --hover-scale: scale(1.02);
    --active-scale: scale(0.98);
    --focus-ring: 0 0 0 3px hsla(30, 90%, 55%, 0.3);
    ```

- [ ] **Update card hover states**
  - [ ] `.team-card:hover` - add lift + shadow
  - [ ] `.task-card:hover` - add lift + shadow
  - [ ] `.transaction-card:hover` - add lift + shadow
  - [ ] `.budget-card:hover` - add lift + shadow
  - [ ] `.goal-card:hover` - add lift + shadow
  - [ ] `.stat-card:hover` - add subtle lift
  - [ ] `.activity-item:hover` - add background highlight

- [ ] **Update button states**
  - [ ] `.btn:hover` - add scale or lift
  - [ ] `.btn:active` - add `var(--active-scale)`
  - [ ] `.btn:focus-visible` - add `var(--focus-ring)`
  - [ ] `.btn-icon:hover` - add rotation or scale

- [ ] **Update form input states**
  - [ ] `.form-input:focus` - already has styling, verify consistency
  - [ ] `.form-input:focus-visible` - add focus ring
  - [ ] `.form-select:focus-visible` - add focus ring
  - [ ] Toggle switches - verify smooth transitions

- [ ] **Update navigation states**
  - [ ] `.nav-link:hover` - verify smooth background transition
  - [ ] `.nav-link.active` - verify clear active state
  - [ ] Sidebar collapse animation - verify smoothness

---

### 1.5 Additional Keyboard Shortcuts
Extend keyboard navigation beyond Escape.

- [ ] **Implement global keyboard handler**
  - [ ] Create keyboard shortcut registry in `AppState` or new file
  - [ ] Add `Cmd/Ctrl + K` - Open command palette (Phase 3)
  - [ ] Add `Cmd/Ctrl + /` - Focus search
  - [ ] Add `N` then `T` - New task (when not in input)
  - [ ] Add `N` then `M` - New team member
  - [ ] Add `N` then `R` - New transaction
  - [ ] Add `G` then `D` - Go to Dashboard
  - [ ] Add `G` then `T` - Go to Tasks
  - [ ] Add `G` then `E` - Go to Team
  - [ ] Add `G` then `F` - Go to Finance
  - [ ] Add `?` - Show keyboard shortcuts help modal

- [ ] **Create keyboard shortcuts help modal**
  - [ ] Design shortcuts modal layout
  - [ ] Group shortcuts by category
  - [ ] Style with consistent modal design

---

## Phase 2: Interconnectedness
*Estimated: 3-5 days each*

### 2.1 Smart Notifications for Budgets & Goals
Automatically trigger notifications based on financial thresholds.

- [ ] **Extend notification types**
  - [ ] Add to `notifications.css`:
    - [ ] `budget_warning` style (amber icon/background)
    - [ ] `budget_over` style (red with pulse animation)
    - [ ] `goal_milestone` style (celebration style)
    - [ ] `goal_completed` style (green with star)
    - [ ] `task_overdue` style (urgent red)

- [ ] **Add notification icons to NotificationsModule**
  - [ ] Add SVG icons for new notification types
  - [ ] Update `iconMap` in `render()` method

- [ ] **Backend: Budget threshold notifications**
  - [ ] Modify `src/routes/budgets.js`
  - [ ] In budget spending calculation, check against `alertThreshold`
  - [ ] Create notification when threshold exceeded (first time only)
  - [ ] Create notification when budget goes over 100%
  - [ ] Add `lastAlertSent` field to budget to prevent duplicate alerts

- [ ] **Backend: Goal milestone notifications**
  - [ ] Modify `src/routes/budgets.js` (goals section)
  - [ ] Track milestone progress: 25%, 50%, 75%, 100%
  - [ ] Create notification at each milestone (first time only)
  - [ ] Add `milestonesReached` array to goal data

- [ ] **Backend: Task overdue notifications**
  - [ ] Create scheduled check (or check on page load)
  - [ ] Find tasks past `dueDate` with status !== 'done'
  - [ ] Create notification for overdue tasks
  - [ ] Add `overdueNotified` flag to prevent duplicates

- [ ] **Confetti celebration for goal completion**
  - [ ] Add canvas-confetti library (CDN or npm)
  - [ ] Create `ConfettiManager.js` class
  - [ ] Trigger confetti when goal reaches 100%
  - [ ] Trigger confetti when all tasks completed (optional)

---

### 2.2 Team Workload Visualization
Show task distribution and capacity per team member.

- [ ] **Create workload API endpoint**
  - [ ] Add `GET /api/team/:id/workload` route
  - [ ] Calculate:
    - [ ] `activeTasks` - count of non-done tasks assigned
    - [ ] `completedThisWeek` - tasks completed in last 7 days
    - [ ] `upcomingDeadlines` - tasks due in next 7 days
    - [ ] `capacityPercent` - based on configurable max tasks

- [ ] **Add workload section to member modal**
  - [ ] Create `.member-workload` section in modal HTML
  - [ ] Add workload progress bar (capacity visualization)
  - [ ] Add task stats (active, completed this week, upcoming)
  - [ ] Style with consistent modal design

- [ ] **Add workload indicator to team cards**
  - [ ] Small capacity bar below skills or status
  - [ ] Color-coded: green (< 70%), amber (70-90%), red (> 90%)
  - [ ] Tooltip showing task count

- [ ] **Update task assignment dropdown**
  - [ ] Show member workload next to name in dropdown
  - [ ] Sort by availability (least busy first)
  - [ ] Add visual indicator for overloaded members

---

### 2.3 Billable Tasks & Time Tracking
Connect tasks to transactions for invoicing.

- [ ] **Extend task data model**
  - [ ] Add fields to `data/tasks.json` schema:
    - [ ] `isBillable` (boolean)
    - [ ] `hourlyRate` (number, nullable)
    - [ ] `hoursLogged` (number, default 0)
    - [ ] `timeEntries` (array of { date, hours, note })
    - [ ] `linkedTransactionId` (string, nullable)
    - [ ] `clientId` (string, nullable)

- [ ] **Update task form modal**
  - [ ] Add "Billable" toggle switch
  - [ ] Add "Hourly Rate" input (shown when billable)
  - [ ] Add "Client" dropdown (populated from transactions clients)

- [ ] **Create time entry modal**
  - [ ] Design time entry modal UI
  - [ ] Date picker for entry date
  - [ ] Hours input (number, supports decimals)
  - [ ] Optional note field
  - [ ] Save to task's `timeEntries` array

- [ ] **Add "Log Time" button to task cards**
  - [ ] Show only on billable tasks
  - [ ] Opens time entry modal
  - [ ] Show total hours logged on card

- [ ] **Create "Generate Invoice" action**
  - [ ] Available for billable tasks with logged time
  - [ ] Calculate total: `hoursLogged * hourlyRate`
  - [ ] Create new transaction with:
    - [ ] Type: `income`
    - [ ] Category: `consulting` or `sales`
    - [ ] Amount: calculated total
    - [ ] Description: task title + hours
    - [ ] Reference: auto-generated invoice number
    - [ ] Client: from task's client
  - [ ] Link transaction to task (`linkedTransactionId`)
  - [ ] Show success toast with invoice details

---

### 2.4 Client Management Module
Promote clients to first-class entities.

- [ ] **Create client data model**
  - [ ] Create `data/clients.json`:
    ```json
    {
      "clients": [{
        "id": "client-1",
        "name": "Acme Corporation",
        "email": "billing@acme.com",
        "phone": null,
        "company": "Acme Corporation",
        "color": "hsl(220, 70%, 55%)",
        "notes": "",
        "createdAt": "2025-12-01T09:00:00Z"
      }]
    }
    ```

- [ ] **Create backend routes**
  - [ ] Create `src/routes/clients.js`
  - [ ] `GET /api/clients` - list all clients
  - [ ] `GET /api/clients/:id` - get client with related data
  - [ ] `POST /api/clients` - create client
  - [ ] `PUT /api/clients/:id` - update client
  - [ ] `DELETE /api/clients/:id` - delete client
  - [ ] Register routes in `src/app.js`

- [ ] **Add clients API to frontend**
  - [ ] Add `clients` section to `api.js`
  - [ ] Implement `getAll()`, `getById()`, `create()`, `update()`, `delete()`

- [ ] **Create Clients page**
  - [ ] Add "Clients" nav item to sidebar (between Team and Transactions)
  - [ ] Create `#page-clients` section in `app.html`
  - [ ] Create `src/public/scripts/components/clients.js`
  - [ ] Create `src/public/styles/clients.css`

- [ ] **Design client cards**
  - [ ] Similar layout to team cards
  - [ ] Company initial/logo avatar
  - [ ] Name, email, company display
  - [ ] Total revenue indicator
  - [ ] Outstanding balance indicator

- [ ] **Create client detail modal**
  - [ ] Header with avatar, name, contact info
  - [ ] Tabs: Transactions | Tasks | Notes
  - [ ] Transaction list with totals (income, pending)
  - [ ] Tasks list (assigned to this client)
  - [ ] Notes/edit section

- [ ] **Link existing data to clients**
  - [ ] Update transaction form to use client dropdown
  - [ ] Migrate existing `transaction.client` objects to client records
  - [ ] Update task form with client selection

---

## Phase 3: Major Features
*Estimated: 1-2 weeks each*

### 3.1 Kanban Board View
Alternative task visualization with drag-and-drop.

- [ ] **Create Kanban data structure**
  - [ ] Define columns: `backlog`, `todo`, `in_progress`, `review`, `done`
  - [ ] Map existing task statuses to columns
  - [ ] Consider adding `status: 'review'` option

- [ ] **Create Kanban component**
  - [ ] Create `src/public/scripts/components/kanban.js`
  - [ ] Implement `init()`, `load()`, `render()` methods
  - [ ] Create column rendering logic
  - [ ] Create card rendering within columns

- [ ] **Create Kanban styles**
  - [ ] Create `src/public/styles/kanban.css`
  - [ ] `.kanban-board` - horizontal scrollable container
  - [ ] `.kanban-column` - fixed width column
  - [ ] `.kanban-column-header` - column title + count
  - [ ] `.kanban-card` - draggable task card
  - [ ] Column color coding by status

- [ ] **Implement drag-and-drop**
  - [ ] Use HTML5 Drag and Drop API or library (Sortable.js)
  - [ ] Add `draggable="true"` to cards
  - [ ] Handle `dragstart`, `dragover`, `drop` events
  - [ ] Visual feedback during drag (ghost card, drop zone highlight)
  - [ ] Card rotation animation while dragging
  - [ ] Smooth card movement animation on drop

- [ ] **Update task status on drop**
  - [ ] Map drop column to task status
  - [ ] Call `HamsterAPI.tasks.update()` with new status
  - [ ] Update local state
  - [ ] Show toast on success/error

- [ ] **Add view toggle to Tasks page**
  - [ ] Add toggle button group: List | Kanban
  - [ ] Save preference to localStorage or user prefs
  - [ ] Smooth transition between views

---

### 3.2 Calendar View
Monthly/weekly calendar showing tasks and deadlines.

- [ ] **Create Calendar component**
  - [ ] Create `src/public/scripts/components/calendar.js`
  - [ ] Implement month navigation (prev/next)
  - [ ] Implement week/month view toggle
  - [ ] Calculate days grid for current month

- [ ] **Create Calendar styles**
  - [ ] Create `src/public/styles/calendar.css`
  - [ ] `.calendar-container` - main wrapper
  - [ ] `.calendar-header` - month title + navigation
  - [ ] `.calendar-weekdays` - day labels row
  - [ ] `.calendar-grid` - 7-column grid
  - [ ] `.calendar-day` - individual day cell
  - [ ] `.calendar-day.today` - highlight today
  - [ ] `.calendar-day.other-month` - grayed out
  - [ ] `.calendar-event` - task/event pill

- [ ] **Populate calendar with tasks**
  - [ ] Filter tasks by date range (visible month)
  - [ ] Group tasks by `dueDate`
  - [ ] Render task pills in day cells
  - [ ] Color-code by priority or project
  - [ ] Handle overflow ("+3 more" indicator)

- [ ] **Add interactivity**
  - [ ] Click day to view all tasks for that day
  - [ ] Click task pill to open task detail/edit
  - [ ] Drag task to reschedule (optional, advanced)
  - [ ] Click empty day to create task with that due date

- [ ] **Add Calendar page/view**
  - [ ] Option A: New "Calendar" nav item
  - [ ] Option B: View toggle on Tasks page (List | Kanban | Calendar)
  - [ ] Mini calendar widget in sidebar (optional)

---

### 3.3 Projects Module
Group tasks and transactions under projects.

- [ ] **Create project data model**
  - [ ] Create `data/projects.json`:
    ```json
    {
      "projects": [{
        "id": "proj-1",
        "name": "Website Redesign",
        "description": "",
        "color": "hsl(280, 60%, 55%)",
        "clientId": "client-1",
        "status": "active",
        "budget": 15000,
        "deadline": "2025-02-28",
        "createdAt": "2025-12-01T09:00:00Z"
      }]
    }
    ```

- [ ] **Create backend routes**
  - [ ] Create `src/routes/projects.js`
  - [ ] CRUD endpoints for projects
  - [ ] Endpoint to get project with tasks/transactions
  - [ ] Register routes in `src/app.js`

- [ ] **Add projects API to frontend**
  - [ ] Add `projects` section to `api.js`

- [ ] **Update task/transaction models**
  - [ ] Add `projectId` field to tasks
  - [ ] Add `projectId` field to transactions
  - [ ] Update forms with project dropdown

- [ ] **Create Projects page**
  - [ ] Add "Projects" nav item to sidebar
  - [ ] Create `#page-projects` section
  - [ ] Create `src/public/scripts/components/projects.js`
  - [ ] Create `src/public/styles/projects.css`

- [ ] **Design project cards**
  - [ ] Project name and color indicator
  - [ ] Progress ring (tasks completed / total)
  - [ ] Budget usage bar
  - [ ] Deadline countdown
  - [ ] Client name

- [ ] **Create project detail modal/page**
  - [ ] Header with project info and edit
  - [ ] Task list filtered by project
  - [ ] Transaction list filtered by project
  - [ ] Budget tracking chart
  - [ ] Timeline/Gantt view (optional, advanced)

- [ ] **Add project filter to Tasks/Transactions**
  - [ ] Filter dropdown on tasks page
  - [ ] Filter dropdown on transactions page
  - [ ] Project badge on cards

---

### 3.4 Command Palette
Keyboard-driven navigation and quick actions.

- [ ] **Create CommandPalette component**
  - [ ] Create `src/public/scripts/classes/CommandPalette.js`
  - [ ] Define command registry structure
  - [ ] Implement open/close methods
  - [ ] Implement search/filter logic
  - [ ] Implement keyboard navigation (up/down/enter/escape)

- [ ] **Define commands**
  - [ ] Navigation commands:
    - [ ] Go to Dashboard
    - [ ] Go to Tasks
    - [ ] Go to Team
    - [ ] Go to Transactions
    - [ ] Go to Finance
    - [ ] Go to Settings
  - [ ] Action commands:
    - [ ] New Task
    - [ ] New Team Member
    - [ ] New Transaction
    - [ ] New Budget
    - [ ] New Goal
    - [ ] Generate Report
  - [ ] Utility commands:
    - [ ] Toggle Dark Mode
    - [ ] Focus Search
    - [ ] Show Keyboard Shortcuts

- [ ] **Create Command Palette styles**
  - [ ] Create `src/public/styles/command-palette.css`
  - [ ] `.command-palette-overlay` - backdrop
  - [ ] `.command-palette` - centered modal
  - [ ] `.command-palette-input` - search input
  - [ ] `.command-palette-results` - scrollable list
  - [ ] `.command-item` - individual command
  - [ ] `.command-item.selected` - keyboard selected
  - [ ] `.command-shortcut` - shortcut badge

- [ ] **Add HTML structure**
  - [ ] Add command palette modal to `app.html`
  - [ ] Link CSS and JS files

- [ ] **Implement global keyboard trigger**
  - [ ] Listen for `Cmd/Ctrl + K`
  - [ ] Prevent default browser behavior
  - [ ] Open command palette
  - [ ] Focus search input

- [ ] **Add fuzzy search (optional)**
  - [ ] Implement simple fuzzy matching
  - [ ] Or use library like Fuse.js

---

### 3.5 Recurring Tasks
Tasks that auto-regenerate on schedule.

- [ ] **Extend task data model**
  - [ ] Add fields:
    - [ ] `isRecurring` (boolean)
    - [ ] `recurrence` (object):
      - [ ] `frequency`: daily | weekly | monthly | yearly
      - [ ] `interval`: number (every X frequency)
      - [ ] `daysOfWeek`: array for weekly (0-6)
      - [ ] `dayOfMonth`: number for monthly
      - [ ] `endDate`: optional end date
    - [ ] `parentTaskId` (for generated instances)
    - [ ] `occurrenceDate` (for generated instances)

- [ ] **Update task form modal**
  - [ ] Add "Recurring" toggle switch
  - [ ] Show recurrence options when enabled:
    - [ ] Frequency dropdown
    - [ ] Interval input
    - [ ] Day selection (for weekly)
    - [ ] End date (optional)

- [ ] **Backend: Recurring task generation**
  - [ ] Create service to generate upcoming occurrences
  - [ ] Run on server start or scheduled interval
  - [ ] Generate next N occurrences (e.g., next 30 days)
  - [ ] Link generated tasks to parent

- [ ] **Frontend: Display recurring tasks**
  - [ ] Add recurring icon to task cards
  - [ ] Show recurrence info in task detail
  - [ ] "Skip this occurrence" option
  - [ ] "Edit series" vs "Edit this occurrence"

- [ ] **Handle recurring task completion**
  - [ ] Mark instance as done (not series)
  - [ ] Generate next occurrence if needed

---

## Phase 4: Advanced Features
*Estimated: 2-3 weeks each*

### 4.1 Time Tracking System
Detailed time logging with reports.

- [ ] Create dedicated time tracking page/widget
- [ ] Timer functionality (start/stop/pause)
- [ ] Time entry history view
- [ ] Time reports by:
  - [ ] Team member
  - [ ] Project
  - [ ] Client
  - [ ] Date range
- [ ] Export time reports

### 4.2 Invoice Generation
Create professional invoices from billable work.

- [ ] Invoice template design
- [ ] Invoice numbering system
- [ ] Line items from time entries
- [ ] Tax calculation
- [ ] PDF export
- [ ] Email invoice option
- [ ] Invoice status tracking (draft, sent, paid)

### 4.3 Dashboard Customization
User-configurable dashboard widgets.

- [ ] Widget system architecture
- [ ] Drag-and-drop widget placement
- [ ] Widget resize functionality
- [ ] Widget settings/preferences
- [ ] Save layout to user preferences
- [ ] Available widgets:
  - [ ] Stats cards (existing)
  - [ ] Charts (existing)
  - [ ] Activities (existing)
  - [ ] Quick actions (existing)
  - [ ] Upcoming deadlines
  - [ ] Team workload
  - [ ] Budget overview
  - [ ] Goal progress

### 4.4 Activity Heatmap
GitHub-style contribution graph.

- [ ] Design heatmap component
- [ ] Calculate activity by day
- [ ] Color intensity mapping
- [ ] Tooltip with day details
- [ ] Filter by activity type
- [ ] Add to Dashboard or Team page

---

## Files Reference

### New Files to Create

| File | Purpose | Est. Lines |
|------|---------|------------|
| `src/public/scripts/classes/ToastManager.js` | Toast notification system | ~80 |
| `src/public/scripts/classes/CommandPalette.js` | Command palette | ~150 |
| `src/public/scripts/classes/ConfettiManager.js` | Celebration effects | ~50 |
| `src/public/scripts/components/kanban.js` | Kanban board | ~400 |
| `src/public/scripts/components/calendar.js` | Calendar view | ~350 |
| `src/public/scripts/components/clients.js` | Clients module | ~300 |
| `src/public/scripts/components/projects.js` | Projects module | ~350 |
| `src/public/styles/toast.css` | Toast styles | ~100 |
| `src/public/styles/command-palette.css` | Command palette styles | ~120 |
| `src/public/styles/kanban.css` | Kanban board styles | ~200 |
| `src/public/styles/calendar.css` | Calendar styles | ~250 |
| `src/public/styles/clients.css` | Clients page styles | ~180 |
| `src/public/styles/projects.css` | Projects page styles | ~200 |
| `src/public/styles/skeleton.css` | Skeleton loading | ~80 |
| `src/public/styles/empty-states.css` | Empty state styles | ~100 |
| `src/routes/clients.js` | Clients API routes | ~150 |
| `src/routes/projects.js` | Projects API routes | ~180 |
| `data/clients.json` | Client data | - |
| `data/projects.json` | Project data | - |

### Files to Modify

| File | Changes |
|------|---------|
| `src/public/app.html` | Add new pages, modals, link new CSS/JS |
| `src/public/scripts/api.js` | Add clients, projects APIs |
| `src/public/scripts/main.js` | Initialize new modules |
| `src/public/styles/variables.css` | Add micro-interaction properties |
| `src/app.js` | Register new routes |
| `src/routes/budgets.js` | Add notification triggers |
| `src/routes/tasks.js` | Add billable, recurring fields |
| `AGENTS.md` | Document new features and APIs |

---

## Progress Summary

| Phase | Total Items | Completed | Progress |
|-------|-------------|-----------|----------|
| Phase 1 | ~50 | 41 | 82% |
| Phase 2 | ~60 | 0 | 0% |
| Phase 3 | ~70 | 0 | 0% |
| Phase 4 | ~30 | 0 | 0% |
| **Total** | **~210** | **41** | **20%** |

---

## Notes & Decisions

*Use this section to track important decisions, blockers, or notes during implementation.*

- [ ] Decision: Use Sortable.js vs HTML5 Drag and Drop for Kanban
- [ ] Decision: Mini calendar in sidebar vs separate page
- [ ] Decision: Fuse.js for fuzzy search vs simple includes
- [ ] Decision: canvas-confetti via CDN vs npm install

---

*Last Updated: December 8, 2025*
