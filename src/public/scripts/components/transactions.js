/**
 * TransactionsModule - Transactions list and modals
 * Manages the transactions page and transaction operations
 */
const TransactionsModule = {
    /**
     * Initialize transactions module
     */
    init() {
        this.attachEventHandlers();
    },

    /**
     * Attach event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Filter tabs
        $('#transactionFilters .filter-tab').on('click', function() {
            $('#transactionFilters .filter-tab').removeClass('active');
            $(this).addClass('active');
            SoundManager.play('lightPop');
            
            const filter = $(this).data('filter');
            self.render(filter);
        });

        // Transaction card click - open transaction modal
        $(document).on('click', '.transaction-card', function() {
            const transactionId = $(this).data('id');
            SoundManager.play('lightPop');
            self.openTransactionModal(transactionId);
        });

        // Close transaction modal handlers
        $('#closeViewTransactionModal, #closeTransactionModalBtn').on('click', function() {
            self.closeTransactionModal();
        });

        $('#viewTransactionModal').on('click', function(e) {
            if ($(e.target).is('#viewTransactionModal')) {
                self.closeTransactionModal();
            }
        });

        // Click on assignee to view team member
        $('#transactionAssigneeCard').on('click', function() {
            const memberId = $(this).data('member-id');
            if (memberId) {
                self.closeTransactionModal();
                // Navigate to team page and open member modal
                $('[data-page="team"]').click();
                setTimeout(() => {
                    TeamModule.openMemberModal(memberId);
                }, 400);
            }
        });

        // Add Transaction button
        $('#addTransactionBtn').on('click', function() {
            self.openAddModal();
        });

        // Add Transaction Modal close handlers
        $('#closeTransactionModal, #cancelTransactionModal').on('click', function() {
            $('#addTransactionModal').removeClass('active');
        });

        $('#addTransactionModal').on('click', function(e) {
            if ($(e.target).is('#addTransactionModal')) {
                $(this).removeClass('active');
            }
        });

        // Add Transaction Submit
        $('#submitTransaction').on('click', async function() {
            await self.handleAddTransaction();
        });
    },

    /**
     * Load transactions data
     */
    async load() {
        try {
            const [allTransactions, summary] = await Promise.all([
                HamsterAPI.transactions.getAll(),
                HamsterAPI.transactions.getSummary()
            ]);
            AppState.transactions = allTransactions;
            this.renderSummary(summary);
            this.render();
        } catch (error) {
            console.error('Failed to load transactions:', error);
        }
    },

    /**
     * Render transaction summary cards
     * @param {Object} summary - Summary data
     */
    renderSummary(summary) {
        // Total Revenue
        $('#transTotalRevenue').text('$' + summary.totalRevenue.toLocaleString());
        const revenueChangeEl = $('#transRevenueChange');
        revenueChangeEl
            .removeClass('positive negative')
            .addClass(summary.revenueChange >= 0 ? 'positive' : 'negative')
            .text((summary.revenueChange >= 0 ? '↑' : '↓') + ' ' + Math.abs(summary.revenueChange) + '% from last month');

        // Income This Month
        $('#transMonthlyIncome').text('$' + summary.currentMonthIncome.toLocaleString());
        
        // Count income transactions this month
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const incomeCount = AppState.transactions.filter(t => {
            const d = new Date(t.date);
            return t.type === 'income' && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        }).length;
        $('#transIncomeCount').text(incomeCount + ' transaction' + (incomeCount !== 1 ? 's' : ''));

        // Expenses This Month
        $('#transMonthlyExpenses').text('$' + summary.currentMonthExpenses.toLocaleString());
        
        const expenseCount = AppState.transactions.filter(t => {
            const d = new Date(t.date);
            return t.type === 'expense' && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        }).length;
        $('#transExpenseCount').text(expenseCount + ' transaction' + (expenseCount !== 1 ? 's' : ''));

        // Pending
        $('#transPendingAmount').text('$' + Math.abs(summary.pendingAmount).toLocaleString());
        $('#transPendingCount').text(summary.pendingCount + ' awaiting');
    },

    /**
     * Render transaction list
     * @param {string} filter - Filter type ('all', 'income', 'expense', 'pending')
     */
    render(filter = 'all') {
        const $list = $('.transaction-list');
        $list.empty();

        let filteredTransactions = [...AppState.transactions];

        // Apply filter
        if (filter === 'income') {
            filteredTransactions = filteredTransactions.filter(t => t.type === 'income');
        } else if (filter === 'expense') {
            filteredTransactions = filteredTransactions.filter(t => t.type === 'expense');
        } else if (filter === 'pending') {
            filteredTransactions = filteredTransactions.filter(t => t.status === 'pending');
        }

        // Sort by date (newest first)
        filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (filteredTransactions.length === 0) {
            $list.append('<div class="card" style="text-align: center; padding: 3rem; color: var(--text-muted);">No transactions found</div>');
            return;
        }

        filteredTransactions.forEach(transaction => {
            const isIncome = transaction.type === 'income';
            const iconSvg = isIncome
                ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/></svg>'
                : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z"/></svg>';

            const clientName = transaction.client ? transaction.client.name : '';
            const categoryLabel = transaction.category.charAt(0).toUpperCase() + transaction.category.slice(1);
            
            const html = `
                <div class="transaction-card type-${transaction.type} status-${transaction.status}" data-id="${transaction.id}">
                    <div class="transaction-icon ${transaction.type}">
                        ${iconSvg}
                    </div>
                    <div class="transaction-info">
                        <div class="transaction-description">${transaction.description}</div>
                        <div class="transaction-meta">
                            <span>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/></svg>
                                ${AppState.formatDate(transaction.date)}
                            </span>
                            <span>${categoryLabel}</span>
                            ${clientName ? `<span>${clientName}</span>` : ''}
                            ${transaction.reference ? `<span>#${transaction.reference}</span>` : ''}
                        </div>
                    </div>
                    <div class="transaction-amount ${transaction.type}">
                        ${isIncome ? '+' : '-'}$${transaction.amount.toLocaleString()}
                    </div>
                    <span class="transaction-status ${transaction.status}">${transaction.status}</span>
                </div>
            `;
            $list.append(html);
        });
    },

    /**
     * Open transaction view modal
     * @param {string|number} transactionId - Transaction ID
     */
    openTransactionModal(transactionId) {
        const transaction = AppState.transactions.find(t => t.id === transactionId || t.id === String(transactionId));
        if (!transaction) return;

        const isIncome = transaction.type === 'income';
        const typeClass = isIncome ? 'type-income' : 'type-expense';

        // Update header styling based on type
        $('#transactionModalHeader').removeClass('type-income type-expense').addClass(typeClass);
        
        // Update icon
        const iconSvg = isIncome
            ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/></svg>'
            : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z"/></svg>';
        $('#transactionModalIcon')
            .html(iconSvg)
            .removeClass('type-income type-expense')
            .addClass(typeClass);

        // Update amount
        const amountPrefix = isIncome ? '+' : '-';
        $('#transactionModalAmount')
            .text(amountPrefix + '$' + transaction.amount.toLocaleString())
            .removeClass('type-income type-expense')
            .addClass(typeClass);

        // Update status
        $('#transactionModalStatus')
            .text(transaction.status)
            .removeClass('completed pending cancelled')
            .addClass(transaction.status);

        // Update info
        $('#transactionModalDescription').text(transaction.description);
        $('#transactionModalCategory').text(transaction.category);

        // Update date
        $('#transactionDateValue').text(AppState.formatFullDate(transaction.date));

        // Update reference
        if (transaction.reference) {
            $('#transactionReferenceValue').text(transaction.reference);
            $('#transactionModalReference').removeClass('hidden');
        } else {
            $('#transactionModalReference').addClass('hidden');
        }

        // Update created/updated times
        $('#transactionCreatedValue').text(AppState.formatDateTime(transaction.createdAt));
        $('#transactionUpdatedValue').text(AppState.formatDateTime(transaction.updatedAt));

        // Update client section
        if (transaction.client && transaction.client.name) {
            const clientInitial = transaction.client.name.charAt(0).toUpperCase();
            $('#transactionClientAvatar').text(clientInitial);
            $('#transactionClientName').text(transaction.client.name);
            $('#transactionClientEmail').text(transaction.client.email || 'No email provided');
            $('#transactionModalClient').removeClass('hidden');
        } else {
            $('#transactionModalClient').addClass('hidden');
        }

        // Update assignee section
        if (transaction.assignedTo) {
            const assignee = AppState.teamMembers.find(m => m.id === transaction.assignedTo || m.id === String(transaction.assignedTo));
            if (assignee) {
                const assigneeInitial = assignee.name.charAt(0).toUpperCase();
                $('#transactionAssigneeAvatar')
                    .text(assigneeInitial)
                    .css('background', `linear-gradient(135deg, ${assignee.avatarColor}, ${AppState.adjustHsl(assignee.avatarColor, 15)})`);
                $('#transactionAssigneeName').text(assignee.name);
                $('#transactionAssigneeRole').text(assignee.role);
                $('#transactionAssigneeCard').data('member-id', assignee.id);
                $('#transactionModalAssignee').removeClass('hidden');
            } else {
                $('#transactionModalAssignee').addClass('hidden');
            }
        } else {
            $('#transactionModalAssignee').addClass('hidden');
        }

        // Update tags section
        if (transaction.tags && transaction.tags.length > 0) {
            this.renderTransactionTags(transaction.tags);
            $('#transactionModalTags').removeClass('hidden');
        } else {
            $('#transactionModalTags').addClass('hidden');
        }

        // Show modal
        $('#viewTransactionModal').addClass('active');
        $('body').css('overflow', 'hidden');
    },

    /**
     * Close transaction view modal
     */
    closeTransactionModal() {
        $('#viewTransactionModal').removeClass('active');
        $('body').css('overflow', '');
    },

    /**
     * Render transaction tags in modal
     * @param {Array} tags - Tag strings
     */
    renderTransactionTags(tags) {
        const $container = $('#transactionTagsList');
        $container.empty();

        tags.forEach((tag, index) => {
            const delay = index * 0.05;
            const html = `<span class="transaction-tag" style="animation-delay: ${delay}s">${tag}</span>`;
            $container.append(html);
        });
    },

    /**
     * Open add transaction modal
     */
    openAddModal() {
        SoundManager.play('lightPop');
        $('#addTransactionModal').addClass('active');
        // Reset form
        $('#transactionType').val('income');
        $('#transactionCategory').val('sales');
        $('#transactionAmount').val('');
        $('#transactionDate').val(new Date().toISOString().split('T')[0]);
        $('#transactionDescription').val('');
        $('#transactionClientName').val('');
        $('#transactionReference').val('');
        $('#transactionStatus').val('completed');
    },

    /**
     * Handle add transaction form submission
     */
    async handleAddTransaction() {
        const type = $('#transactionType').val();
        const category = $('#transactionCategory').val();
        const amount = parseFloat($('#transactionAmount').val());
        const date = $('#transactionDate').val();
        const description = $('#transactionDescription').val().trim();
        const clientName = $('#transactionClientName').val().trim();
        const reference = $('#transactionReference').val().trim();
        const status = $('#transactionStatus').val();

        // Validation
        if (!amount || amount <= 0) {
            alert('Please enter a valid amount');
            return;
        }

        if (!description) {
            alert('Please enter a description');
            return;
        }

        // Build client object if name provided
        const client = clientName ? { name: clientName, email: null } : null;

        try {
            const newTransaction = await HamsterAPI.transactions.create({
                type,
                category,
                amount,
                description,
                reference: reference || null,
                date: date || new Date().toISOString().split('T')[0],
                status,
                client,
                tags: []
            });

            // Log activity
            const actorName = AppState.currentUser ? AppState.currentUser.firstName : 'Someone';
            await HamsterAPI.activities.log({
                type: type === 'income' ? 'task_completed' : 'task_added',
                actor: AppState.currentUser?.id,
                actorName: actorName,
                description: `added ${type} transaction: "${description}"`
            });

            AppState.transactions.push(newTransaction);
            
            // Refresh the transactions page
            await this.load();

            SoundManager.play('heavyPop');
            $('#addTransactionModal').removeClass('active');

            // Refresh dashboard stats since revenue changed
            Dashboard.load();
        } catch (error) {
            console.error('Failed to add transaction:', error);
            alert('Failed to add transaction. Please try again.');
        }
    }
};

// Expose globally
window.TransactionsModule = TransactionsModule;
