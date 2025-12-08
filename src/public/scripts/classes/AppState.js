/**
 * AppState - Global application state management
 * Provides centralized state and shared utility functions
 */
const AppState = {
    // ========================================
    // Data Collections
    // ========================================
    teamMembers: [],
    tasks: [],
    transactions: [],
    notifications: [],
    activities: [],
    budgets: [],
    goals: [],
    
    // ========================================
    // Current User
    // ========================================
    currentUser: null,

    // ========================================
    // Shared Utility Functions
    // ========================================
    
    /**
     * Get relative time string from timestamp (using real time)
     * @param {string|Date} timestamp - The timestamp to convert
     * @returns {string} Relative time string (e.g., "5 minutes ago")
     */
    getTimeAgo(timestamp) {
        const now = new Date();
        const then = new Date(timestamp);
        const diffMs = now - then;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    },

    /**
     * Get relative time string from timestamp using game time
     * @param {string|Date} timestamp - The timestamp to convert
     * @returns {string} Relative time string (e.g., "5 minutes ago")
     */
    getGameTimeAgo(timestamp) {
        // Use game time if available, otherwise fall back to real time
        const now = (window.GameTimeManager && GameTimeManager.state.virtualTime) 
            ? GameTimeManager.state.virtualTime 
            : new Date();
        const then = new Date(timestamp);
        const diffMs = now - then;
        
        // Handle future timestamps (game time might be before activity timestamp)
        if (diffMs < 0) {
            return 'In the future';
        }
        
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        const diffWeeks = Math.floor(diffDays / 7);
        const diffMonths = Math.floor(diffDays / 30);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
        if (diffWeeks < 4) return `${diffWeeks} week${diffWeeks > 1 ? 's' : ''} ago`;
        return `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`;
    },

    /**
     * Format date for display (short format)
     * @param {string|Date} dateString - The date to format
     * @returns {string} Formatted date (e.g., "Dec 7")
     */
    formatDate(dateString) {
        if (!dateString) return 'No date';
        const date = new Date(dateString);
        const options = { month: 'short', day: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    },

    /**
     * Format full date for display
     * @param {string|Date} dateString - The date to format
     * @returns {string} Formatted date (e.g., "Dec 7, 2025")
     */
    formatFullDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    },

    /**
     * Format date and time for display
     * @param {string|Date} dateString - The date to format
     * @returns {string} Formatted date and time (e.g., "Dec 7, 2025 at 3:30 PM")
     */
    formatDateTime(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const dateOptions = { month: 'short', day: 'numeric', year: 'numeric' };
        const timeOptions = { hour: 'numeric', minute: '2-digit', hour12: true };
        return date.toLocaleDateString('en-US', dateOptions) + ' at ' + date.toLocaleTimeString('en-US', timeOptions);
    },

    /**
     * Adjust HSL lightness value
     * @param {string} hsl - HSL color string (e.g., "hsl(30, 90%, 55%)")
     * @param {number} amount - Amount to adjust lightness by
     * @returns {string} Adjusted HSL color string
     */
    adjustHsl(hsl, amount) {
        const match = hsl.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
        if (match) {
            const h = parseInt(match[1]);
            const s = parseInt(match[2]);
            const l = Math.min(100, parseInt(match[3]) + amount);
            return `hsl(${h}, ${s}%, ${l}%)`;
        }
        return hsl;
    }
};

// Expose globally
window.AppState = AppState;
