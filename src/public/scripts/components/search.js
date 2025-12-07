/**
 * SearchModule - Global search functionality
 * Manages the search dropdown and search operations
 */
const SearchModule = {
    debounceTimer: null,

    // Type prefix configuration
    prefixes: {
        'tea:': { type: 'team', label: 'Team' },
        'tas:': { type: 'task', label: 'Tasks' },
        'tra:': { type: 'transaction', label: 'Transactions' },
        'act:': { type: 'activity', label: 'Activities' },
        'bud:': { type: 'budget', label: 'Budgets' },
        'goa:': { type: 'goal', label: 'Goals' }
    },

    // SVG icons for each type
    icons: {
        team: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
        task: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 14l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
        transaction: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z"/></svg>',
        activity: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/></svg>',
        budget: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>',
        goal: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19.79 5.61C20.3 4.95 19.83 4 19 4H6.83l7.97 7.97 4.99-6.36zM2.81 2.81L1.39 4.22 10 12.83V19c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-3.17l5.78 5.78 1.41-1.41L2.81 2.81z"/></svg>'
    },

    /**
     * Initialize search module
     */
    init() {
        this.attachEventHandlers();
        this.loadActivities();
        this.loadBudgetsAndGoals();
    },

    /**
     * Attach event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Search input
        $('#globalSearch').on('input', function() {
            const query = $(this).val();
            
            // Debounce search
            clearTimeout(self.debounceTimer);
            self.debounceTimer = setTimeout(() => {
                self.performSearch(query);
            }, 150);
        });

        $('#globalSearch').on('focus', function() {
            self.openDropdown();
            const query = $(this).val();
            if (query) {
                self.performSearch(query);
            }
        });

        // Click on search result
        $('#searchResults').on('click', '.search-result-item', function(e) {
            e.stopPropagation();
            SoundManager.play('lightPop');
            const type = $(this).data('type');
            const id = $(this).data('id');
            self.navigateToResult(type, id);
        });

        // Close dropdown when clicking outside
        $(document).on('click', function(e) {
            if (!$(e.target).closest('.search-box').length) {
                self.closeDropdown();
            }
        });
    },

    /**
     * Load activities for search
     */
    async loadActivities() {
        try {
            AppState.activities = await HamsterAPI.activities.getRecent(50);
        } catch (error) {
            console.error('Failed to load activities for search:', error);
            AppState.activities = [];
        }
    },

    /**
     * Load budgets and goals for search
     */
    async loadBudgetsAndGoals() {
        try {
            const [budgets, goals] = await Promise.all([
                HamsterAPI.budgets.getAll(),
                HamsterAPI.goals.getAll()
            ]);
            AppState.budgets = budgets;
            AppState.goals = goals;
        } catch (error) {
            console.error('Failed to load budgets/goals for search:', error);
            AppState.budgets = [];
            AppState.goals = [];
        }
    },

    /**
     * Parse search query for prefix
     * @param {string} query - Search query
     * @returns {Object} Parsed query info
     */
    parseQuery(query) {
        const trimmed = query.trim().toLowerCase();
        
        for (const [prefix, config] of Object.entries(this.prefixes)) {
            if (trimmed.startsWith(prefix)) {
                return {
                    filterType: config.type,
                    filterLabel: config.label,
                    searchTerm: trimmed.slice(prefix.length).trim()
                };
            }
        }
        
        return {
            filterType: null,
            filterLabel: null,
            searchTerm: trimmed
        };
    },

    /**
     * Search team members
     * @param {string} query - Search term
     * @param {number} limit - Max results
     * @returns {Array} Search results
     */
    searchTeam(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        return AppState.teamMembers
            .filter(member => 
                member.name.toLowerCase().includes(lowerQuery) ||
                member.role.toLowerCase().includes(lowerQuery) ||
                (member.email && member.email.toLowerCase().includes(lowerQuery))
            )
            .slice(0, limit)
            .map(member => ({
                type: 'team',
                id: member.id,
                primary: member.name,
                secondary: member.role,
                data: member
            }));
    },

    /**
     * Search tasks
     * @param {string} query - Search term
     * @param {number} limit - Max results
     * @returns {Array} Search results
     */
    searchTasks(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        return AppState.tasks
            .filter(task => task.title.toLowerCase().includes(lowerQuery))
            .slice(0, limit)
            .map(task => {
                const assignee = AppState.teamMembers.find(m => m.id === task.assignedTo);
                const dueDateText = task.status === 'done' 
                    ? 'Completed' 
                    : `Due ${AppState.formatDate(task.dueDate)}`;
                
                return {
                    type: 'task',
                    id: task.id,
                    primary: task.title,
                    secondary: `${dueDateText} • ${task.priority} priority`,
                    data: task
                };
            });
    },

    /**
     * Search transactions
     * @param {string} query - Search term
     * @param {number} limit - Max results
     * @returns {Array} Search results
     */
    searchTransactions(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        return AppState.transactions
            .filter(t => 
                t.description.toLowerCase().includes(lowerQuery) ||
                t.category.toLowerCase().includes(lowerQuery) ||
                (t.client && t.client.name && t.client.name.toLowerCase().includes(lowerQuery)) ||
                (t.reference && t.reference.toLowerCase().includes(lowerQuery))
            )
            .slice(0, limit)
            .map(t => ({
                type: 'transaction',
                id: t.id,
                primary: t.description,
                secondary: `${t.type === 'income' ? '+' : '-'}$${t.amount.toLocaleString()} • ${AppState.formatDate(t.date)}`,
                data: t
            }));
    },

    /**
     * Search activities
     * @param {string} query - Search term
     * @param {number} limit - Max results
     * @returns {Array} Search results
     */
    searchActivities(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        return AppState.activities
            .filter(a => 
                a.description.toLowerCase().includes(lowerQuery) ||
                (a.actorName && a.actorName.toLowerCase().includes(lowerQuery))
            )
            .slice(0, limit)
            .map(a => ({
                type: 'activity',
                id: a.id,
                primary: a.actorName ? `${a.actorName} ${a.description}` : a.description,
                secondary: AppState.getTimeAgo(a.timestamp),
                data: a
            }));
    },

    /**
     * Search budgets
     * @param {string} query - Search term
     * @param {number} limit - Max results
     * @returns {Array} Search results
     */
    searchBudgets(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        return AppState.budgets
            .filter(b => 
                b.name.toLowerCase().includes(lowerQuery) ||
                (b.category && b.category.toLowerCase().includes(lowerQuery)) ||
                b.period.toLowerCase().includes(lowerQuery)
            )
            .slice(0, limit)
            .map(b => {
                const statusText = b.status === 'over' ? 'Over Budget' : 
                                   b.status === 'warning' ? 'Warning' : 'On Track';
                return {
                    type: 'budget',
                    id: b.id,
                    primary: b.name,
                    secondary: `$${b.amount.toLocaleString()} ${b.period} • ${statusText}`,
                    data: b
                };
            });
    },

    /**
     * Search goals
     * @param {string} query - Search term
     * @param {number} limit - Max results
     * @returns {Array} Search results
     */
    searchGoals(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        const typeLabels = {
            income: 'Income',
            savings: 'Savings',
            expense_reduction: 'Expense Reduction'
        };
        
        return AppState.goals
            .filter(g => 
                g.name.toLowerCase().includes(lowerQuery) ||
                g.type.toLowerCase().includes(lowerQuery) ||
                (g.category && g.category.toLowerCase().includes(lowerQuery))
            )
            .slice(0, limit)
            .map(g => {
                const percentComplete = g.percentComplete || 0;
                return {
                    type: 'goal',
                    id: g.id,
                    primary: g.name,
                    secondary: `${typeLabels[g.type] || g.type} • ${percentComplete}% complete`,
                    data: g
                };
            });
    },

    /**
     * Main search function
     * @param {string} query - Search query
     */
    performSearch(query) {
        const { filterType, filterLabel, searchTerm } = this.parseQuery(query);
        
        const $results = $('#searchResults');
        const $empty = $('#searchEmpty');
        const $hint = $('#searchHint');
        
        // If no search term (or just prefix with no text), show hint
        if (!searchTerm && !filterType) {
            $results.removeClass('has-results').empty();
            $empty.removeClass('visible');
            $hint.show();
            return;
        }

        $hint.hide();
        
        let allResults = [];
        
        // Search based on filter type or all types
        if (!filterType || filterType === 'team') {
            const teamResults = this.searchTeam(searchTerm, filterType ? 8 : 3);
            if (teamResults.length) allResults.push({ type: 'team', label: 'Team Members', items: teamResults });
        }
        
        if (!filterType || filterType === 'task') {
            const taskResults = this.searchTasks(searchTerm, filterType ? 8 : 3);
            if (taskResults.length) allResults.push({ type: 'task', label: 'Tasks', items: taskResults });
        }
        
        if (!filterType || filterType === 'transaction') {
            const transactionResults = this.searchTransactions(searchTerm, filterType ? 8 : 3);
            if (transactionResults.length) allResults.push({ type: 'transaction', label: 'Transactions', items: transactionResults });
        }
        
        if (!filterType || filterType === 'activity') {
            const activityResults = this.searchActivities(searchTerm, filterType ? 8 : 3);
            if (activityResults.length) allResults.push({ type: 'activity', label: 'Activities', items: activityResults });
        }
        
        if (!filterType || filterType === 'budget') {
            const budgetResults = this.searchBudgets(searchTerm, filterType ? 8 : 3);
            if (budgetResults.length) allResults.push({ type: 'budget', label: 'Budgets', items: budgetResults });
        }
        
        if (!filterType || filterType === 'goal') {
            const goalResults = this.searchGoals(searchTerm, filterType ? 8 : 3);
            if (goalResults.length) allResults.push({ type: 'goal', label: 'Goals', items: goalResults });
        }
        
        // Render results
        if (allResults.length === 0) {
            $results.removeClass('has-results').empty();
            $empty.addClass('visible');
            return;
        }
        
        $empty.removeClass('visible');
        $results.empty();
        
        let itemIndex = 0;
        
        allResults.forEach(group => {
            const $group = $('<div class="search-result-group"></div>');
            $group.append(`<div class="search-result-group-title">${group.label}</div>`);
            
            group.items.forEach(item => {
                const delay = itemIndex * 0.03;
                const highlightedPrimary = this.highlightMatch(item.primary, searchTerm);
                
                const $item = $(`
                    <div class="search-result-item" style="animation-delay: ${delay}s" 
                         data-type="${item.type}" data-id="${item.id}">
                        <div class="search-result-icon type-${item.type}">
                            ${this.icons[item.type]}
                        </div>
                        <div class="search-result-content">
                            <div class="search-result-primary">${highlightedPrimary}</div>
                            <div class="search-result-secondary">${item.secondary}</div>
                        </div>
                        <span class="search-result-badge type-${item.type}">${group.label.replace('Members', '').trim()}</span>
                    </div>
                `);
                
                $group.append($item);
                itemIndex++;
            });
            
            $results.append($group);
        });
        
        $results.addClass('has-results');
    },

    /**
     * Highlight matching text
     * @param {string} text - Text to highlight
     * @param {string} query - Search query
     * @returns {string} HTML with highlights
     */
    highlightMatch(text, query) {
        if (!query) return text;
        const regex = new RegExp(`(${this.escapeRegExp(query)})`, 'gi');
        return text.replace(regex, '<span class="search-highlight">$1</span>');
    },

    /**
     * Escape special regex characters
     * @param {string} string - String to escape
     * @returns {string} Escaped string
     */
    escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    },

    /**
     * Open search dropdown
     */
    openDropdown() {
        $('#searchDropdown').addClass('active');
    },

    /**
     * Close search dropdown
     */
    closeDropdown() {
        $('#searchDropdown').removeClass('active');
    },

    /**
     * Navigate to search result
     * @param {string} type - Result type
     * @param {string|number} id - Item ID
     */
    navigateToResult(type, id) {
        this.closeDropdown();
        $('#globalSearch').val('').blur();
        
        const pageMap = {
            team: 'team',
            task: 'tasks',
            transaction: 'transactions',
            activity: 'dashboard',
            budget: 'finance',
            goal: 'finance'
        };
        
        const targetPage = pageMap[type];
        
        // Navigate to page
        $(`[data-page="${targetPage}"]`).click();
        
        // Special handling for team - open modal
        if (type === 'team') {
            setTimeout(() => {
                TeamModule.openMemberModal(id);
            }, 400);
        }
        
        // For tasks - highlight/scroll to item
        if (type === 'task') {
            setTimeout(() => {
                const $taskCard = $(`.task-card[data-id="${id}"]`);
                if ($taskCard.length) {
                    $taskCard[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
                    $taskCard.addClass('highlight-flash');
                    setTimeout(() => $taskCard.removeClass('highlight-flash'), 2000);
                }
            }, 400);
        }
        
        // For transactions - open modal
        if (type === 'transaction') {
            setTimeout(() => {
                TransactionsModule.openTransactionModal(id);
            }, 400);
        }
        
        // For budgets - open view budget modal
        if (type === 'budget') {
            setTimeout(() => {
                FinanceModule.openViewBudgetModal(id);
            }, 400);
        }
        
        // For goals - open view goal modal
        if (type === 'goal') {
            setTimeout(() => {
                FinanceModule.openViewGoalModal(id);
            }, 400);
        }
    }
};

// Expose globally
window.SearchModule = SearchModule;
