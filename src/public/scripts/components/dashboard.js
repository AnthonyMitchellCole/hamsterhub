/**
 * Dashboard - Dashboard stats, activities, and quick actions
 * Manages the main dashboard page content
 */
const Dashboard = {
    /**
     * Initialize dashboard module
     */
    init() {
        this.attachEventHandlers();
    },

    /**
     * Attach event handlers for quick actions
     */
    attachEventHandlers() {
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
            const timeAgo = AppState.getTimeAgo(activity.timestamp);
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
