/**
 * Dashboard - Dashboard stats, activities, and quick actions
 * Manages the main dashboard page content
 */
const Dashboard = {
    // Selected export format
    selectedExportFormat: 'excel',

    /**
     * Initialize dashboard module
     */
    init() {
        this.attachEventHandlers();
        this.attachExportHandlers();
    },

    /**
     * Attach event handlers for quick actions
     */
    attachEventHandlers() {
        // View All Activities button
        $('#page-dashboard .card-header .btn-outline').filter(function() {
            return $(this).text().trim() === 'View All';
        }).on('click', function() {
            SoundManager.play('button');
            $('[data-page="activities"]').click();
        });

        // Quick action: Add New Task
        $('.quick-actions .btn-primary').on('click', function() {
            SoundManager.play('button');
            // Navigate to tasks and open modal
            $('[data-page="tasks"]').click();
            setTimeout(() => {
                $('#addTaskModal').addClass('active');
            }, 400);
        });

        // Quick action: Add Team Member
        $('.quick-actions .btn-secondary').not('#quickAddTransaction').on('click', function() {
            SoundManager.play('button');
            // Navigate to team and open modal
            $('[data-page="team"]').click();
            setTimeout(() => {
                $('#addMemberModal').addClass('active');
            }, 400);
        });

        // Quick action: Add Transaction
        $('#quickAddTransaction').on('click', function() {
            SoundManager.play('button');
            // Navigate to transactions and open modal
            $('[data-page="transactions"]').click();
            setTimeout(() => {
                TransactionsModule.openAddModal();
            }, 400);
        });

        // Quick action: Generate Report
        $('.quick-actions .btn-outline').on('click', () => {
            SoundManager.play('button');
            this.openExportModal();
        });
    },

    /**
     * Attach event handlers for export modal
     */
    attachExportHandlers() {
        const self = this;

        // Format card selection
        $('.export-format-card').on('click', function() {
            SoundManager.play('tick');
            $('.export-format-card').removeClass('selected');
            $(this).addClass('selected');
            self.selectedExportFormat = $(this).data('format');
        });

        // Generate report button
        $('#generateReportBtn').on('click', () => {
            this.generateReport();
        });

        // Close modal handlers
        $('#closeExportModal, #cancelExportModal').on('click', () => {
            this.closeExportModal();
        });

        // Close on overlay click
        $('#exportReportModal').on('click', function(e) {
            if (e.target === this) {
                self.closeExportModal();
            }
        });

        // Close on Escape key
        $(document).on('keydown', (e) => {
            if (e.key === 'Escape' && $('#exportReportModal').hasClass('active')) {
                this.closeExportModal();
            }
        });
    },

    /**
     * Open export modal
     */
    openExportModal() {
        // Reset state
        this.selectedExportFormat = 'excel';
        $('.export-format-card').removeClass('selected');
        $('.export-format-card[data-format="excel"]').addClass('selected');
        $('#generateReportBtn').removeClass('loading success');
        
        // Show modal
        $('#exportReportModal').addClass('active');
    },

    /**
     * Close export modal
     */
    closeExportModal() {
        SoundManager.play('tick');
        $('#exportReportModal').removeClass('active');
    },

    /**
     * Generate and download report
     */
    async generateReport() {
        const $btn = $('#generateReportBtn');
        
        // Prevent double-clicks
        if ($btn.hasClass('loading')) return;
        
        // Show loading state
        $btn.addClass('loading');
        SoundManager.play('button');

        try {
            // Determine endpoint based on format
            const endpoint = this.selectedExportFormat === 'excel' 
                ? '/api/export/excel' 
                : '/api/export/csv-zip';
            
            // Fetch the file
            const response = await fetch(endpoint);
            
            if (!response.ok) {
                throw new Error('Export failed');
            }
            
            // Get filename from Content-Disposition header or generate one
            const contentDisposition = response.headers.get('Content-Disposition');
            let filename = this.selectedExportFormat === 'excel' 
                ? 'HamsterHub_Report.xlsx' 
                : 'HamsterHub_Report.zip';
            
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="(.+)"/);
                if (match) filename = match[1];
            }
            
            // Create blob and download
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            // Show success state
            $btn.removeClass('loading').addClass('success');
            SoundManager.play('heavy-pop');
            
            // Log activity
            await this.logExportActivity();
            
            // Close modal after delay
            setTimeout(() => {
                this.closeExportModal();
                $btn.removeClass('success');
            }, 1500);
            
        } catch (error) {
            console.error('Export failed:', error);
            $btn.removeClass('loading');
            // Could add error notification here
        }
    },

    /**
     * Log export activity
     */
    async logExportActivity() {
        try {
            const formatName = this.selectedExportFormat === 'excel' ? 'Excel' : 'CSV ZIP';
            await HamsterAPI.activities.log({
                type: 'report_generated',
                description: `exported ${formatName} report with Team, Tasks, Activities, Transactions, Budgets, and Goals data`
            });
        } catch (error) {
            console.error('Failed to log activity:', error);
        }
    },

    /**
     * Load dashboard data
     */
    async load() {
        try {
            const [stats, taskChartData, transactionChartData, activities] = await Promise.all([
                HamsterAPI.stats.getDashboard(),
                HamsterAPI.stats.getCharts(),
                HamsterAPI.stats.getTransactionCharts(),
                HamsterAPI.activities.getRecent(4)
            ]);
            
            // Cache chart data
            Charts.cacheData(taskChartData, transactionChartData);
            
            this.renderStats(stats);
            Charts.renderAll();
            this.renderActivities(activities);
            Charts.initNavigation();
        } catch (error) {
            console.error('Failed to load dashboard:', error);
        }
    },

    /**
     * Render dashboard statistics cards
     * @param {Object} stats - Statistics data
     */
    renderStats(stats) {
        const $statCards = $('.stat-card');
        
        // Total Revenue
        $statCards.eq(0).find('.stat-value').text('$' + stats.totalRevenue.toLocaleString());
        $statCards.eq(0).find('.stat-change')
            .removeClass('positive negative')
            .addClass(stats.revenueChange >= 0 ? 'positive' : 'negative')
            .text((stats.revenueChange >= 0 ? '↑' : '↓') + ' ' + Math.abs(stats.revenueChange) + '% from last month');
        
        // Active Tasks
        $statCards.eq(1).find('.stat-value').text(stats.activeTasks);
        $statCards.eq(1).find('.stat-change')
            .removeClass('positive negative')
            .addClass(stats.taskChange >= 0 ? 'negative' : 'positive')
            .text((stats.taskChange >= 0 ? '↓' : '↑') + ' ' + Math.abs(stats.taskChange) + ' from yesterday');
        
        // Team Members
        $statCards.eq(2).find('.stat-value').text(stats.teamMembers);
        $statCards.eq(2).find('.stat-change')
            .addClass('positive')
            .text('↑ ' + stats.newMembersThisWeek + ' new this week');
        
        // Active Projects
        $statCards.eq(3).find('.stat-value').text(stats.activeProjects);
        $statCards.eq(3).find('.stat-change')
            .addClass('positive')
            .text('↑ ' + stats.projectsCompleted + ' completed');
    },

    /**
     * Render recent activities list
     * @param {Array} activities - Activity items
     */
    renderActivities(activities) {
        const $list = $('.activity-list');
        $list.empty();

        const iconMap = {
            task_completed: { 
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>', 
                bg: 'var(--cream)', 
                color: 'var(--primary)' 
            },
            task_added: { 
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="fill: var(--accent);"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>', 
                bg: 'var(--accent-light)', 
                color: 'var(--accent)' 
            },
            member_joined: { 
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="fill: hsl(220, 70%, 45%);"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>', 
                bg: 'hsl(220, 70%, 92%)', 
                color: 'hsl(220, 70%, 45%)' 
            },
            report_generated: { 
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="fill: hsl(150, 70%, 35%);"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>', 
                bg: 'hsl(150, 70%, 90%)', 
                color: 'hsl(150, 70%, 35%)' 
            }
        };

        activities.forEach(activity => {
            const config = iconMap[activity.type] || iconMap.task_completed;
            const timeAgo = AppState.getGameTimeAgo(activity.timestamp);
            const actorText = activity.actorName ? `<strong>${activity.actorName}</strong> ` : '';
            
            const html = `
                <li class="activity-item">
                    <div class="activity-icon" style="background: ${config.bg};">
                        ${config.icon}
                    </div>
                    <div class="activity-content">
                        <div class="activity-text">${actorText}${activity.description}</div>
                        <div class="activity-time">${timeAgo}</div>
                    </div>
                </li>
            `;
            $list.append(html);
        });
    }
};

// Expose globally
window.Dashboard = Dashboard;
