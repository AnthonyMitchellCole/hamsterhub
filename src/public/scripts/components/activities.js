/**
 * ActivitiesModule - Activity Log page management
 * Handles activity list display, filtering, and pagination
 */
const ActivitiesModule = {
    // Current filter state
    currentFilter: 'all',
    
    // Activities data
    activities: [],
    
    // Pagination
    currentPage: 1,
    itemsPerPage: 10,
    totalLoaded: 0,

    // Activity type configurations
    typeConfig: {
        task_completed: { 
            icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>', 
            bg: 'var(--cream)', 
            color: 'var(--primary)',
            borderColor: 'var(--primary)',
            label: 'Task Completed'
        },
        task_added: { 
            icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>', 
            bg: 'var(--accent-light)', 
            color: 'var(--accent)',
            borderColor: 'var(--accent)',
            label: 'Task Added'
        },
        member_joined: { 
            icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>', 
            bg: 'hsl(220, 70%, 92%)', 
            color: 'hsl(220, 70%, 45%)',
            borderColor: 'hsl(220, 70%, 55%)',
            label: 'Team Member'
        },
        report_generated: { 
            icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>', 
            bg: 'hsl(150, 70%, 90%)', 
            color: 'hsl(150, 70%, 35%)',
            borderColor: 'hsl(150, 70%, 45%)',
            label: 'Report'
        }
    },

    /**
     * Initialize the activities module
     */
    init() {
        this.attachEventHandlers();
    },

    /**
     * Attach event handlers for filters and load more
     */
    attachEventHandlers() {
        const self = this;

        // Filter tabs
        $('#activityFilters .filter-tab').on('click', function() {
            const filter = $(this).data('filter');
            SoundManager.play('tick');
            
            // Update active state
            $('#activityFilters .filter-tab').removeClass('active');
            $(this).addClass('active');
            
            // Apply filter
            self.currentFilter = filter;
            self.renderActivities();
        });

        // Load more button
        $('#loadMoreBtn').on('click', function() {
            SoundManager.play('button');
            self.loadMore();
        });
    },

    /**
     * Load activities from API
     */
    async load() {
        try {
            // Fetch all activities (up to 50)
            this.activities = await HamsterAPI.activities.getRecent(50);
            this.totalLoaded = this.activities.length;
            
            // Reset pagination
            this.currentPage = 1;
            this.currentFilter = 'all';
            
            // Reset filter UI
            $('#activityFilters .filter-tab').removeClass('active');
            $('#activityFilters .filter-tab[data-filter="all"]').addClass('active');
            
            // Update stats and render
            this.updateStats();
            this.renderActivities();
        } catch (error) {
            console.error('Failed to load activities:', error);
        }
    },

    /**
     * Update activity statistics
     */
    updateStats() {
        const taskCount = this.activities.filter(a => 
            a.type === 'task_completed' || a.type === 'task_added'
        ).length;
        
        const teamCount = this.activities.filter(a => 
            a.type === 'member_joined'
        ).length;
        
        const reportCount = this.activities.filter(a => 
            a.type === 'report_generated'
        ).length;

        $('#totalActivities').text(this.activities.length);
        $('#taskActivities').text(taskCount);
        $('#teamActivities').text(teamCount);
        $('#reportActivities').text(reportCount);
    },

    /**
     * Get filtered activities based on current filter
     * @returns {Array} Filtered activities
     */
    getFilteredActivities() {
        if (this.currentFilter === 'all') {
            return this.activities;
        }
        
        // For task filter, include both task_completed and task_added
        if (this.currentFilter === 'task_completed') {
            return this.activities.filter(a => 
                a.type === 'task_completed' || a.type === 'task_added'
            );
        }
        
        return this.activities.filter(a => a.type === this.currentFilter);
    },

    /**
     * Render activities list
     */
    renderActivities() {
        const $list = $('#activitiesList');
        const $empty = $('#activitiesEmpty');
        const $loadMore = $('#loadMoreContainer');
        
        const filtered = this.getFilteredActivities();
        const displayCount = this.currentPage * this.itemsPerPage;
        const toShow = filtered.slice(0, displayCount);
        
        $list.empty();

        if (toShow.length === 0) {
            $empty.show();
            $loadMore.hide();
            return;
        }

        $empty.hide();

        toShow.forEach((activity, index) => {
            const config = this.typeConfig[activity.type] || this.typeConfig.task_completed;
            const timeAgo = AppState.getGameTimeAgo(activity.timestamp);
            const actorText = activity.actorName ? `<strong>${activity.actorName}</strong> ` : '';
            const formattedDate = AppState.formatDateTime(activity.timestamp);
            
            const html = `
                <div class="activity-card" style="animation-delay: ${index * 0.05}s; border-left-color: ${config.borderColor};">
                    <div class="activity-card-icon" style="background: ${config.bg}; color: ${config.color};">
                        ${config.icon}
                    </div>
                    <div class="activity-card-content">
                        <div class="activity-card-header">
                            <span class="activity-type-badge" style="background: ${config.bg}; color: ${config.color};">
                                ${config.label}
                            </span>
                            <span class="activity-card-time" title="${formattedDate}">${timeAgo}</span>
                        </div>
                        <p class="activity-card-description">${actorText}${activity.description}</p>
                    </div>
                </div>
            `;
            $list.append(html);
        });

        // Show/hide load more button
        if (toShow.length < filtered.length) {
            $loadMore.show();
        } else {
            $loadMore.hide();
        }
    },

    /**
     * Load more activities
     */
    loadMore() {
        this.currentPage++;
        this.renderActivities();
    }
};

// Expose globally
window.ActivitiesModule = ActivitiesModule;
