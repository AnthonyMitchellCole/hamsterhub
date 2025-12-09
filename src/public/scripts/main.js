/**
 * HamsterHub - Main Application Entry Point
 * Initializes all modules and coordinates app startup
 */
$(document).ready(function() {
    // ========================================
    // Initialize Managers (Classes)
    // ========================================
    SoundManager.init();
    GameTimeManager.init();

    // ========================================
    // Initialize UI Components
    // ========================================
    NavigationModule.init();
    Charts.init();
    Dashboard.init();
    TeamModule.init();
    TasksModule.init();
    TransactionsModule.init();
    ContactsModule.init();
    FinanceModule.init();
    ActivitiesModule.init();
    SettingsModule.init();
    NotificationsModule.init();
    SearchModule.init();

    // ========================================
    // Application Startup
    // ========================================
    async function initializeApp() {
        try {
            // Load all initial data in parallel
            await Promise.all([
                Dashboard.load(),
                TeamModule.load(),
                TasksModule.load(),
                TransactionsModule.load(),
                ContactsModule.load(),
                FinanceModule.load(),
                ActivitiesModule.load(),
                SettingsModule.load(),
                NotificationsModule.updateBadge()
            ]);
            
            // Apply user's dark mode preference after user data is loaded
            if (AppState.currentUser && AppState.currentUser.preferences) {
                ThemeManager.applyTheme(AppState.currentUser.preferences.darkMode);
            }
            
            // Hide loading overlay after data is loaded
            setTimeout(function() {
                $('#loadingOverlay').addClass('hidden');
            }, 800);
        } catch (error) {
            console.error('Failed to initialize app:', error);
            $('#loadingOverlay').addClass('hidden');
        }
    }

    // Start application initialization
    initializeApp();
});
