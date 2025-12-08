/**
 * NavigationModule - Sidebar, page navigation, and global key handlers
 * Manages app-wide navigation and UI state
 */
const NavigationModule = {
    $sidebar: null,
    $sidebarToggle: null,
    $navItems: null,
    $pages: null,
    $pageTitle: null,

    pageTitles: {
        'dashboard': 'Dashboard',
        'team': 'Team Members',
        'tasks': 'Tasks',
        'transactions': 'Transactions',
        'finance': 'Finance',
        'activities': 'Activity Log',
        'settings': 'Settings'
    },

    /**
     * Initialize navigation module
     */
    init() {
        this.$sidebar = $('#sidebar');
        this.$sidebarToggle = $('#sidebarToggle');
        this.$navItems = $('.nav-item');
        this.$pages = $('.page');
        this.$pageTitle = $('#pageTitle');

        this.initSidebar();
        this.attachEventHandlers();
    },

    /**
     * Initialize sidebar state from localStorage
     */
    initSidebar() {
        if (localStorage.getItem('sidebarCollapsed') === 'true') {
            this.$sidebar.addClass('collapsed');
        }
    },

    /**
     * Attach all event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Sidebar toggle
        this.$sidebarToggle.on('click', function() {
            self.$sidebar.toggleClass('collapsed');
            localStorage.setItem('sidebarCollapsed', self.$sidebar.hasClass('collapsed'));
        });

        // Page navigation
        this.$navItems.on('click', function() {
            const page = $(this).data('page');
            self.navigateTo(page, $(this));
        });

        // Sidebar theme toggle
        $('#sidebarThemeToggle .theme-switch__checkbox').on('change', async function() {
            const isDark = $(this).is(':checked');
            SoundManager.play('tick');
            
            // Apply theme immediately
            ThemeManager.applyTheme(isDark);
            
            // Sync settings page toggle
            $('#darkModeToggle').toggleClass('active', isDark);
            
            // Save preference to backend
            if (AppState.currentUser) {
                try {
                    await HamsterAPI.user.updatePreferences({ darkMode: isDark });
                    AppState.currentUser.preferences.darkMode = isDark;
                } catch (error) {
                    console.error('Failed to save theme preference:', error);
                    // Revert on error
                    ThemeManager.applyTheme(!isDark);
                    $('#darkModeToggle').toggleClass('active', !isDark);
                }
            }
        });

        // Escape key handler for closing modals/drawers
        $(document).on('keydown', function(e) {
            if (e.key === 'Escape') {
                self.handleEscapeKey();
            }
        });
    },

    /**
     * Navigate to a specific page
     * @param {string} page - Page identifier
     * @param {jQuery} $navItem - The clicked nav item
     */
    async navigateTo(page, $navItem) {
        SoundManager.play('lightPop');
        
        $('#loadingOverlay').removeClass('hidden');
        
        setTimeout(async () => {
            this.$navItems.removeClass('active');
            $navItem.addClass('active');
            
            this.$pages.removeClass('active');
            $('#page-' + page).addClass('active');
            
            this.$pageTitle.text(this.pageTitles[page]);
            
            // Reload data for the page
            await this.loadPageData(page);
            
            $('#loadingOverlay').addClass('hidden');
        }, 300);
    },

    /**
     * Load data for a specific page
     * @param {string} page - Page identifier
     */
    async loadPageData(page) {
        switch (page) {
            case 'dashboard':
                await Dashboard.load();
                break;
            case 'team':
                await TeamModule.load();
                break;
            case 'tasks':
                await TasksModule.load();
                break;
            case 'transactions':
                await TransactionsModule.load();
                break;
            case 'finance':
                await FinanceModule.load();
                break;
            case 'activities':
                await ActivitiesModule.load();
                break;
            case 'settings':
                await SettingsModule.load();
                break;
        }
    },

    /**
     * Handle escape key press - close open modals/drawers
     */
    handleEscapeKey() {
        if ($('#searchDropdown').hasClass('active')) {
            SearchModule.closeDropdown();
        }
        if ($('#notificationDrawer').hasClass('active')) {
            NotificationsModule.closeDrawer();
        }
        if ($('#viewMemberModal').hasClass('active')) {
            TeamModule.closeMemberModal();
        }
        if ($('#viewTransactionModal').hasClass('active')) {
            TransactionsModule.closeTransactionModal();
        }
    }
};

// Expose globally
window.NavigationModule = NavigationModule;
