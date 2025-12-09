/**
 * TransactionsModule - Transactions list and modals
 * Manages the transactions page and transaction operations
 */
const TransactionsModule = {
    // Category icons map
    categoryIcons: {
        sales: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z"/></svg>',
        subscription: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg>',
        consulting: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
        refund: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12.5 6.9c1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-.39.08-.75.21-1.1.36l1.51 1.51c.32-.08.69-.13 1.09-.13zM5.47 3.92L4.06 5.33 7.5 8.77c0 2.08 1.56 3.22 3.91 3.91l3.51 3.51c-.34.49-1.05.91-2.42.91-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c.96-.18 1.83-.55 2.46-1.12l2.22 2.22 1.41-1.41L5.47 3.92z"/></svg>',
        salary: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
        supplies: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M20 2H4c-1 0-2 .9-2 2v3.01c0 .72.43 1.34 1 1.69V20c0 1.1 1.1 2 2 2h14c.9 0 2-.9 2-2V8.7c.57-.35 1-.97 1-1.69V4c0-1.1-1-2-2-2zm-5 12H9v-2h6v2zm5-7H4V4h16v3z"/></svg>',
        software: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z"/></svg>',
        marketing: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M18 11v2h4v-2h-4zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z"/></svg>',
        other: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>'
    },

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
        $('#addTransactionBtn, #transactionsEmptyAddBtn').on('click', function() {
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
        } catch (error) {
            console.error('Failed to load transactions:', error);
            AppState.transactions = [];
        }
        this.render();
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
        const $empty = $('#transactionsEmpty');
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

        // Show empty state if no transactions
        if (filteredTransactions.length === 0) {
            $list.hide();
            $empty.addClass('visible');
            return;
        }

        $list.show();
        $empty.removeClass('visible');

        filteredTransactions.forEach(transaction => {
            const isIncome = transaction.type === 'income';
            const iconSvg = isIncome
                ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/></svg>'
                : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z"/></svg>';

            // Get contact name from contactInfo (new format) or client (legacy format)
            let contactName = '';
            if (transaction.contactInfo && transaction.contactInfo.name) {
                contactName = transaction.contactInfo.name;
            } else if (transaction.client && transaction.client.name) {
                contactName = transaction.client.name;
            }
            
            const categoryLabel = transaction.category.charAt(0).toUpperCase() + transaction.category.slice(1);
            const categoryIcon = this.categoryIcons[transaction.category] || this.categoryIcons.other;
            
            const html = `
                <div class="transaction-card type-${transaction.type} status-${transaction.status}" data-id="${transaction.id}" data-category="${transaction.category}">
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
                            <span class="transaction-category-tag">
                                ${categoryIcon}
                                ${categoryLabel}
                            </span>
                            ${contactName ? `<span>${contactName}</span>` : ''}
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

        // Update client section - use contactInfo (new format) or client (legacy format)
        const contactInfo = transaction.contactInfo || (transaction.client && typeof transaction.client === 'object' ? transaction.client : null);
        if (contactInfo && contactInfo.name) {
            const clientInitial = contactInfo.name.charAt(0).toUpperCase();
            const avatarColor = contactInfo.color || 'hsl(220, 70%, 55%)';
            $('#transactionClientAvatar')
                .text(clientInitial)
                .css('background', `linear-gradient(135deg, ${avatarColor}, ${AppState.adjustHsl(avatarColor, 15)})`);
            $('#transactionClientName').text(contactInfo.name);
            $('#transactionClientEmail').text(contactInfo.email || 'No email provided');
            
            // Store contact ID for potential navigation
            if (contactInfo.id) {
                $('#transactionClientCard').data('contact-id', contactInfo.id);
            }
            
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
    async openAddModal() {
        SoundManager.play('lightPop');
        $('#addTransactionModal').addClass('active');
        // Reset form
        $('#transactionType').val('income');
        $('#transactionCategory').val('sales');
        $('#transactionAmount').val('');
        $('#transactionDate').val(new Date().toISOString().split('T')[0]);
        $('#transactionDescription').val('');
        $('#transactionContact').val('');
        $('#transactionReference').val('');
        $('#transactionStatus').val('completed');
        
        // Load contacts for dropdown
        await this.loadContactsDropdown();
    },
    
    /**
     * Load contacts into the transaction contact dropdown
     */
    async loadContactsDropdown() {
        const $select = $('#transactionContact');
        $select.find('option:not(:first)').remove(); // Keep the "-- No contact --" option
        
        try {
            const contacts = AppState.contacts || await HamsterAPI.contacts.getAll({ status: 'active' });
            
            // Group by type
            const clients = contacts.filter(c => c.type === 'client' && c.status === 'active');
            const vendors = contacts.filter(c => c.type === 'vendor' && c.status === 'active');
            
            if (clients.length > 0) {
                const $clientGroup = $('<optgroup label="Clients"></optgroup>');
                clients.forEach(contact => {
                    $clientGroup.append(`<option value="${contact.id}">${contact.name}</option>`);
                });
                $select.append($clientGroup);
            }
            
            if (vendors.length > 0) {
                const $vendorGroup = $('<optgroup label="Vendors"></optgroup>');
                vendors.forEach(contact => {
                    $vendorGroup.append(`<option value="${contact.id}">${contact.name}</option>`);
                });
                $select.append($vendorGroup);
            }
        } catch (error) {
            console.error('Failed to load contacts for dropdown:', error);
        }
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
        const contactId = $('#transactionContact').val() || null;
        const reference = $('#transactionReference').val().trim();
        const status = $('#transactionStatus').val();

        // Validation
        if (!amount || amount <= 0) {
            ToastManager.warning('Please enter a valid amount');
            return;
        }

        if (!description) {
            ToastManager.warning('Please enter a description');
            return;
        }

        try {
            const newTransaction = await HamsterAPI.transactions.create({
                type,
                category,
                amount,
                description,
                reference: reference || null,
                date: date || new Date().toISOString().split('T')[0],
                status,
                contactId,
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
            ToastManager.success('Transaction added successfully!');
            $('#addTransactionModal').removeClass('active');

            // Refresh dashboard stats since revenue changed
            Dashboard.load();
        } catch (error) {
            console.error('Failed to add transaction:', error);
            ToastManager.error('Failed to add transaction. Please try again.');
        }
    }
};

// Expose globally
window.TransactionsModule = TransactionsModule;
