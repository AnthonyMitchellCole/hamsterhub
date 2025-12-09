/**
 * FinanceModule - Finance page with budgets, goals, and analytics
 * Manages the finance page and budget/goal operations
 */
const FinanceModule = {
    // Data storage
    budgets: [],
    goals: [],
    financeSummary: null,
    cashFlowChart: null,
    
    // Selected colors for modals
    selectedBudgetColor: 'hsl(280, 60%, 55%)',
    selectedGoalColor: 'hsl(150, 70%, 45%)',
    
    // Currently viewing
    currentBudgetId: null,
    currentGoalId: null,

    /**
     * Initialize finance module
     */
    init() {
        this.attachEventHandlers();
        this.attachBudgetModalHandlers();
        this.attachGoalModalHandlers();
    },

    /**
     * Attach main event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Add Budget button
        $('#addBudgetBtn, #budgetsEmptyAddBtn').on('click', function() {
            self.openAddBudgetModal();
        });

        // Add Goal button
        $('#addGoalBtn, #goalsEmptyAddBtn').on('click', function() {
            self.openAddGoalModal();
        });

        // Budget card click
        $(document).on('click', '.budget-card', function() {
            const budgetId = $(this).data('id');
            SoundManager.play('lightPop');
            self.openViewBudgetModal(budgetId);
        });

        // Goal card click
        $(document).on('click', '.goal-card', function() {
            const goalId = $(this).data('id');
            SoundManager.play('lightPop');
            self.openViewGoalModal(goalId);
        });
    },

    /**
     * Attach budget modal event handlers
     */
    attachBudgetModalHandlers() {
        const self = this;

        // Close handlers
        $('#closeBudgetModal, #cancelBudgetModal').on('click', function() {
            $('#addBudgetModal').removeClass('active');
        });

        $('#addBudgetModal').on('click', function(e) {
            if ($(e.target).is('#addBudgetModal')) {
                $(this).removeClass('active');
            }
        });

        // Budget type change
        $('#budgetType').on('change', function() {
            const showCategory = $(this).val() === 'category';
            $('#budgetCategoryGroup').toggle(showCategory);
        });

        // Threshold slider
        $('#budgetThreshold').on('input', function() {
            $('#thresholdValue').text($(this).val() + '%');
        });

        // Color swatches
        $('#budgetColorSwatches').on('click', '.color-swatch', function() {
            $('#budgetColorSwatches .color-swatch').removeClass('selected');
            $(this).addClass('selected');
            self.selectedBudgetColor = $(this).data('color');
            SoundManager.play('tick');
        });

        // Submit budget
        $('#submitBudget').on('click', async function() {
            await self.handleAddBudget();
        });

        // View budget modal close
        $('#closeViewBudgetModal, #closeViewBudgetBtn').on('click', function() {
            $('#viewBudgetModal').removeClass('active');
        });

        $('#viewBudgetModal').on('click', function(e) {
            if ($(e.target).is('#viewBudgetModal')) {
                $(this).removeClass('active');
            }
        });

        // Delete budget
        $('#deleteBudgetBtn').on('click', async function() {
            if (confirm('Are you sure you want to delete this budget?')) {
                await self.handleDeleteBudget();
            }
        });
    },

    /**
     * Attach goal modal event handlers
     */
    attachGoalModalHandlers() {
        const self = this;

        // Close handlers
        $('#closeGoalModal, #cancelGoalModal').on('click', function() {
            $('#addGoalModal').removeClass('active');
        });

        $('#addGoalModal').on('click', function(e) {
            if ($(e.target).is('#addGoalModal')) {
                $(this).removeClass('active');
            }
        });

        // Goal type change - show category for expense_reduction
        $('input[name="goalType"]').on('change', function() {
            const showCategory = $(this).val() === 'expense_reduction';
            $('#goalCategoryGroup').toggle(showCategory);
        });

        // Color swatches
        $('#goalColorSwatches').on('click', '.color-swatch', function() {
            $('#goalColorSwatches .color-swatch').removeClass('selected');
            $(this).addClass('selected');
            self.selectedGoalColor = $(this).data('color');
            SoundManager.play('tick');
        });

        // Submit goal
        $('#submitGoal').on('click', async function() {
            await self.handleAddGoal();
        });

        // View goal modal close
        $('#closeViewGoalModal, #closeViewGoalBtn').on('click', function() {
            $('#viewGoalModal').removeClass('active');
        });

        $('#viewGoalModal').on('click', function(e) {
            if ($(e.target).is('#viewGoalModal')) {
                $(this).removeClass('active');
            }
        });

        // Delete goal
        $('#deleteGoalBtn').on('click', async function() {
            if (confirm('Are you sure you want to delete this goal?')) {
                await self.handleDeleteGoal();
            }
        });
    },

    /**
     * Load finance page data
     */
    async load() {
        try {
            const [budgets, goals, summary] = await Promise.all([
                HamsterAPI.budgets.getAll(),
                HamsterAPI.goals.getAll(),
                HamsterAPI.stats.getFinanceSummary()
            ]);

            this.budgets = budgets;
            this.goals = goals;
            this.financeSummary = summary;

            this.renderOverviewStats(summary);
            this.renderCashFlowChart(summary.cashFlow);
            this.renderBudgets();
            this.renderGoals();
            this.renderSpendingCategories(summary.topSpendingCategories);
        } catch (error) {
            console.error('Failed to load finance data:', error);
        }
    },

    /**
     * Render overview stats cards
     */
    renderOverviewStats(summary) {
        // Net Income
        $('#financeNetIncome').text('$' + summary.netIncome.toLocaleString());
        const netChangeEl = $('#financeNetChange');
        netChangeEl
            .removeClass('positive negative')
            .addClass(summary.netIncomeChange >= 0 ? 'positive' : 'negative')
            .text((summary.netIncomeChange >= 0 ? '↑' : '↓') + ' ' + Math.abs(summary.netIncomeChange) + '% vs last month');

        // Savings Rate
        $('#financeSavingsRate').text(summary.savingsRate + '%');
        const savingsChangeEl = $('#financeSavingsChange');
        savingsChangeEl
            .removeClass('positive negative')
            .addClass(summary.savingsRateChange >= 0 ? 'positive' : 'negative')
            .text((summary.savingsRateChange >= 0 ? '↑' : '↓') + ' ' + Math.abs(summary.savingsRateChange) + '% improvement');

        // Budget Health
        const budgetHealth = summary.budgetHealth;
        $('#financeBudgetHealth').text(budgetHealth.onTrack + '/' + budgetHealth.total + ' on track');
        const alertCount = budgetHealth.warning + budgetHealth.over;
        $('#financeBudgetAlerts')
            .removeClass('positive negative')
            .addClass(alertCount > 0 ? 'negative' : 'positive')
            .text(alertCount + ' alert' + (alertCount !== 1 ? 's' : ''));

        // Goal Progress
        const goalProgress = summary.goalProgress;
        $('#financeGoalProgress').text(goalProgress.completed + '/' + goalProgress.total + ' complete');
        $('#financeGoalStatus')
            .removeClass('positive negative')
            .addClass(goalProgress.atRisk > 0 ? 'negative' : 'positive')
            .text(goalProgress.atRisk + ' at risk');
    },

    /**
     * Render cash flow chart
     */
    renderCashFlowChart(cashFlow) {
        if (this.cashFlowChart) {
            this.cashFlowChart.destroy();
        }

        const ctx = document.getElementById('cashFlowChart');
        if (!ctx) return;

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
        const textColor = isDark ? 'hsl(0, 0%, 80%)' : 'hsl(0, 0%, 40%)';

        this.cashFlowChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: cashFlow.labels,
                datasets: [{
                    label: 'Income',
                    data: cashFlow.income,
                    borderColor: 'hsl(150, 70%, 45%)',
                    backgroundColor: 'hsla(150, 70%, 45%, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: 'hsl(150, 70%, 45%)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }, {
                    label: 'Expenses',
                    data: cashFlow.expenses,
                    borderColor: 'hsl(0, 70%, 60%)',
                    backgroundColor: 'hsla(0, 70%, 60%, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: 'hsl(0, 70%, 60%)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 800, easing: 'easeOutQuart' },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            usePointStyle: true,
                            padding: 20,
                            font: { family: 'Nunito', size: 12 },
                            color: textColor
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': $' + context.raw.toLocaleString();
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: gridColor },
                        ticks: { 
                            font: { family: 'Nunito' },
                            color: textColor,
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { font: { family: 'Nunito' }, color: textColor }
                    }
                },
                interaction: { intersect: false, mode: 'index' }
            }
        });
    },

    /**
     * Render budget cards
     */
    renderBudgets() {
        const $grid = $('#budgetsGrid');
        const $empty = $('#budgetsEmpty');
        $grid.empty();

        if (this.budgets.length === 0) {
            $grid.hide();
            $empty.addClass('visible');
            return;
        }

        $grid.show();
        $empty.removeClass('visible');

        this.budgets.forEach((budget, index) => {
            const percentUsed = Math.min(100, budget.percentUsed || 0);
            const statusClass = budget.status || 'on_track';
            const progressClass = percentUsed >= 100 ? 'over' : percentUsed >= budget.alertThreshold ? 'warning' : '';
            const remainingClass = budget.remaining >= 0 ? 'positive' : 'negative';
            
            const html = `
                <div class="budget-card" data-id="${budget.id}" style="--budget-color: ${budget.color}; animation-delay: ${index * 0.1}s">
                    <div class="budget-card-header">
                        <div class="budget-card-info">
                            <h4 class="budget-card-name">${budget.name}</h4>
                            <span class="budget-card-category">${budget.category || 'Custom'}</span>
                        </div>
                        <span class="budget-card-status ${statusClass}">${this.formatStatus(statusClass)}</span>
                    </div>
                    <div class="budget-card-progress">
                        <div class="budget-progress-bar">
                            <div class="budget-progress-fill ${progressClass}" style="width: ${percentUsed}%"></div>
                        </div>
                        <div class="budget-progress-labels">
                            <span class="budget-progress-spent">$${(budget.spent || 0).toLocaleString()} spent</span>
                            <span class="budget-progress-limit">of $${budget.amount.toLocaleString()}</span>
                        </div>
                    </div>
                    <div class="budget-card-footer">
                        <span class="budget-card-period">${budget.period}</span>
                        <span class="budget-card-remaining ${remainingClass}">$${Math.abs(budget.remaining || 0).toLocaleString()} ${budget.remaining >= 0 ? 'left' : 'over'}</span>
                    </div>
                </div>
            `;
            $grid.append(html);
        });
    },

    /**
     * Render goal cards
     */
    renderGoals() {
        const $list = $('#goalsList');
        const $empty = $('#goalsEmpty');
        $list.empty();

        if (this.goals.length === 0) {
            $list.hide();
            $empty.addClass('visible');
            return;
        }

        $list.show();
        $empty.removeClass('visible');

        const typeIcons = {
            income: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/></svg>',
            savings: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>',
            expense_reduction: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z"/></svg>'
        };

        this.goals.forEach((goal, index) => {
            const percentComplete = Math.min(100, goal.percentComplete || 0);
            const colorLight = goal.color.replace('45%', '90%').replace('55%', '90%');
            
            const html = `
                <div class="goal-card" data-id="${goal.id}" style="--goal-color: ${goal.color}; --goal-color-light: ${colorLight}; animation-delay: ${index * 0.1}s">
                    <div class="goal-card-content">
                        <div class="goal-card-icon">
                            ${typeIcons[goal.type] || typeIcons.income}
                        </div>
                        <div class="goal-card-info">
                            <div class="goal-card-header">
                                <h4 class="goal-card-name">${goal.name}</h4>
                                <span class="goal-card-amounts">
                                    <span class="current">$${(goal.currentAmount || 0).toLocaleString()}</span> / $${goal.targetAmount.toLocaleString()}
                                </span>
                            </div>
                            <div class="goal-card-progress">
                                <div class="goal-progress-track">
                                    <div class="goal-progress-fill" style="width: ${percentComplete}%"></div>
                                </div>
                            </div>
                            <div class="goal-card-meta">
                                <span class="goal-card-deadline">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/></svg>
                                    ${goal.daysRemaining} days left
                                </span>
                                <span class="goal-card-status ${goal.status}">${this.formatStatus(goal.status)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            $list.append(html);
        });
    },

    /**
     * Render spending categories
     */
    renderSpendingCategories(categories) {
        const $list = $('#spendingCategoriesList');
        $list.empty();

        if (!categories || categories.length === 0) {
            $list.html('<div class="spending-categories-empty" style="text-align: center; padding: 2rem; color: var(--text-muted);">No spending data yet</div>');
            return;
        }

        const maxAmount = Math.max(...categories.map(c => c.amount));

        categories.forEach((cat, index) => {
            const percent = maxAmount > 0 ? (cat.amount / maxAmount) * 100 : 0;
            
            const html = `
                <div class="spending-category-item" data-category="${cat.category}" style="animation-delay: ${index * 0.1}s">
                    <span class="spending-category-rank">${index + 1}</span>
                    <div class="spending-category-info">
                        <span class="spending-category-name">${cat.category}</span>
                        <div class="spending-category-bar">
                            <div class="spending-category-fill" style="width: ${percent}%"></div>
                        </div>
                    </div>
                    <span class="spending-category-amount">$${cat.amount.toLocaleString()}</span>
                </div>
            `;
            $list.append(html);
        });
    },

    /**
     * Format status for display
     */
    formatStatus(status) {
        const statusMap = {
            on_track: 'On Track',
            warning: 'Warning',
            over: 'Over Budget',
            at_risk: 'At Risk',
            completed: 'Completed',
            overdue: 'Overdue'
        };
        return statusMap[status] || status;
    },

    /**
     * Open add budget modal
     */
    openAddBudgetModal() {
        SoundManager.play('lightPop');
        
        // Reset form
        $('#budgetModalTitle').text('Create New Budget');
        $('#budgetName').val('');
        $('#budgetType').val('category');
        $('#budgetCategoryGroup').show();
        $('#budgetCategory').val('marketing');
        $('#budgetAmount').val('');
        $('#budgetPeriod').val('monthly');
        $('#budgetThreshold').val(80);
        $('#thresholdValue').text('80%');
        
        // Reset color selection
        $('#budgetColorSwatches .color-swatch').removeClass('selected');
        $('#budgetColorSwatches .color-swatch').first().addClass('selected');
        this.selectedBudgetColor = $('#budgetColorSwatches .color-swatch').first().data('color');
        
        $('#submitBudget').text('Create Budget');
        $('#addBudgetModal').addClass('active');
    },

    /**
     * Handle add budget submission
     */
    async handleAddBudget() {
        const name = $('#budgetName').val().trim();
        const type = $('#budgetType').val();
        const category = type === 'category' ? $('#budgetCategory').val() : null;
        const amount = parseFloat($('#budgetAmount').val());
        const period = $('#budgetPeriod').val();
        const alertThreshold = parseInt($('#budgetThreshold').val());

        if (!name) {
            ToastManager.warning('Please enter a budget name');
            return;
        }

        if (!amount || amount <= 0) {
            ToastManager.warning('Please enter a valid amount');
            return;
        }

        try {
            await HamsterAPI.budgets.create({
                name,
                type,
                category,
                amount,
                period,
                color: this.selectedBudgetColor,
                alertThreshold
            });

            SoundManager.play('heavyPop');
            ToastManager.success('Budget created successfully!');
            $('#addBudgetModal').removeClass('active');
            await this.load();
        } catch (error) {
            console.error('Failed to create budget:', error);
            ToastManager.error('Failed to create budget. Please try again.');
        }
    },

    /**
     * Open view budget modal
     */
    async openViewBudgetModal(budgetId) {
        this.currentBudgetId = budgetId;
        
        try {
            const budget = await HamsterAPI.budgets.getById(budgetId);
            
            // Update header color
            $('#budgetViewHeader').css('--budget-color', budget.color);
            
            // Update progress ring
            const circumference = 327; // 2 * PI * 52 (radius)
            const percentUsed = Math.min(100, budget.percentUsed || 0);
            const offset = circumference - (percentUsed / 100) * circumference;
            
            const $ring = $('#budgetProgressRing');
            $ring.css('stroke', budget.color);
            $ring.removeClass('warning over');
            if (percentUsed >= 100) $ring.addClass('over');
            else if (percentUsed >= budget.alertThreshold) $ring.addClass('warning');
            
            // Animate the ring
            setTimeout(() => {
                $ring.css('stroke-dashoffset', offset);
            }, 100);
            
            $('#budgetViewPercent').text(percentUsed + '%');
            
            // Update info
            $('#budgetViewName').text(budget.name);
            $('#budgetViewSpent').text('$' + (budget.spent || 0).toLocaleString());
            $('#budgetViewTotal').text('$' + budget.amount.toLocaleString());
            
            // Update status
            $('#budgetViewStatus')
                .removeClass('on_track warning over')
                .addClass(budget.status)
                .text(this.formatStatus(budget.status));
            
            // Update details
            $('#budgetViewPeriod').text(budget.period.charAt(0).toUpperCase() + budget.period.slice(1));
            $('#budgetViewRemaining').text('$' + (budget.remaining || 0).toLocaleString());
            
            // Render transactions
            const $transList = $('#budgetTransactionsList');
            $transList.empty();
            
            if (budget.transactions && budget.transactions.length > 0) {
                budget.transactions.slice(0, 5).forEach(t => {
                    $transList.append(`
                        <div class="budget-transaction-item">
                            <span class="description">${t.description}</span>
                            <span class="amount">-$${t.amount.toLocaleString()}</span>
                        </div>
                    `);
                });
            } else {
                $transList.html('<div class="budget-transactions-empty">No transactions in this period</div>');
            }
            
            $('#viewBudgetModal').addClass('active');
        } catch (error) {
            console.error('Failed to load budget:', error);
        }
    },

    /**
     * Handle delete budget
     */
    async handleDeleteBudget() {
        if (!this.currentBudgetId) return;
        
        try {
            await HamsterAPI.budgets.delete(this.currentBudgetId);
            SoundManager.play('heavyPop');
            ToastManager.success('Budget deleted successfully!');
            $('#viewBudgetModal').removeClass('active');
            await this.load();
        } catch (error) {
            console.error('Failed to delete budget:', error);
            ToastManager.error('Failed to delete budget. Please try again.');
        }
    },

    /**
     * Open add goal modal
     */
    openAddGoalModal() {
        SoundManager.play('lightPop');
        
        // Reset form
        $('#goalModalTitle').text('Create Financial Goal');
        $('#goalName').val('');
        $('#goalAmount').val('');
        $('#goalDeadline').val('');
        $('input[name="goalType"][value="income"]').prop('checked', true);
        $('#goalCategoryGroup').hide();
        $('#goalCategory').val('marketing');
        
        // Reset color selection
        $('#goalColorSwatches .color-swatch').removeClass('selected');
        $('#goalColorSwatches .color-swatch').first().addClass('selected');
        this.selectedGoalColor = $('#goalColorSwatches .color-swatch').first().data('color');
        
        $('#submitGoal').text('Create Goal');
        $('#addGoalModal').addClass('active');
    },

    /**
     * Handle add goal submission
     */
    async handleAddGoal() {
        const name = $('#goalName').val().trim();
        const targetAmount = parseFloat($('#goalAmount').val());
        const deadline = $('#goalDeadline').val();
        const type = $('input[name="goalType"]:checked').val();
        const category = type === 'expense_reduction' ? $('#goalCategory').val() : null;

        if (!name) {
            ToastManager.warning('Please enter a goal name');
            return;
        }

        if (!targetAmount || targetAmount <= 0) {
            ToastManager.warning('Please enter a valid target amount');
            return;
        }

        if (!deadline) {
            ToastManager.warning('Please select a deadline');
            return;
        }

        try {
            await HamsterAPI.goals.create({
                name,
                targetAmount,
                deadline,
                type,
                category,
                color: this.selectedGoalColor
            });

            SoundManager.play('heavyPop');
            ToastManager.success('Financial goal created successfully!');
            $('#addGoalModal').removeClass('active');
            await this.load();
        } catch (error) {
            console.error('Failed to create goal:', error);
            ToastManager.error('Failed to create goal. Please try again.');
        }
    },

    /**
     * Open view goal modal
     */
    async openViewGoalModal(goalId) {
        this.currentGoalId = goalId;
        
        try {
            const goal = await HamsterAPI.goals.getById(goalId);
            
            // Update header
            $('#goalViewHeader').css('background', `linear-gradient(135deg, var(--bg-main) 0%, ${goal.color.replace('45%', '90%').replace('55%', '90%')} 100%)`);
            $('.goal-icon-wrapper').css('background', goal.color);
            
            // Update info
            $('#goalViewName').text(goal.name);
            
            const typeLabels = {
                income: 'Income Target',
                savings: 'Savings Goal',
                expense_reduction: 'Expense Reduction'
            };
            $('#goalViewType').text(typeLabels[goal.type] || goal.type);
            
            // Update progress bar
            const percentComplete = Math.min(100, goal.percentComplete || 0);
            $('#goalProgressBar').css({
                width: percentComplete + '%',
                background: goal.color
            });
            
            $('#goalViewCurrent').text('$' + (goal.currentAmount || 0).toLocaleString()).css('color', goal.color);
            $('#goalViewTarget').text('$' + goal.targetAmount.toLocaleString());
            $('#goalViewPercent').text(percentComplete + '% complete');
            
            // Update details
            $('#goalViewDeadline').text(AppState.formatFullDate(goal.deadline));
            $('#goalViewDays').text(goal.daysRemaining + ' days');
            
            // Update status
            const status = goal.status || 'on_track';
            $('#goalViewStatus')
                .removeClass('on_track at_risk completed overdue')
                .addClass(status)
                .text(this.formatStatus(status));
            
            // Update detail icons color
            $('.goal-detail-item svg').css('fill', goal.color);
            
            $('#viewGoalModal').addClass('active');
        } catch (error) {
            console.error('Failed to load goal:', error);
        }
    },

    /**
     * Handle delete goal
     */
    async handleDeleteGoal() {
        if (!this.currentGoalId) return;
        
        try {
            await HamsterAPI.goals.delete(this.currentGoalId);
            SoundManager.play('heavyPop');
            ToastManager.success('Goal deleted successfully!');
            $('#viewGoalModal').removeClass('active');
            await this.load();
        } catch (error) {
            console.error('Failed to delete goal:', error);
            ToastManager.error('Failed to delete goal. Please try again.');
        }
    }
};

// Expose globally
window.FinanceModule = FinanceModule;
