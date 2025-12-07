/**
 * ThemeManager - Dark/light theme handling
 * Manages theme application and Chart.js color updates
 */
const ThemeManager = {
    /**
     * Apply theme to the document
     * @param {boolean} isDark - Whether to apply dark theme
     */
    applyTheme(isDark) {
        if (isDark) {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
        // Sync to localStorage for early theme detection on next load
        localStorage.setItem('hamsterhub-darkMode', isDark ? 'true' : 'false');
        // Sync sidebar theme toggle checkbox
        this.syncSidebarToggle(isDark);
        // Update Chart.js colors if charts exist
        this.updateChartTheme(isDark);
    },

    /**
     * Sync sidebar theme toggle checkbox state
     * @param {boolean} isDark - Whether dark theme is active
     */
    syncSidebarToggle(isDark) {
        const checkbox = document.querySelector('#sidebarThemeToggle .theme-switch__checkbox');
        if (checkbox) {
            checkbox.checked = isDark;
        }
    },

    /**
     * Update Chart.js chart colors based on theme
     * @param {boolean} isDark - Whether dark theme is active
     */
    updateChartTheme(isDark) {
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
        const textColor = isDark ? 'hsl(0, 0%, 80%)' : 'hsl(0, 0%, 40%)';
        
        // Update line charts (weekly and transaction) if Charts module is loaded
        if (typeof Charts !== 'undefined') {
            [Charts.weeklyChart, Charts.transactionLineChart].forEach(chart => {
                if (chart) {
                    chart.options.scales.y.grid.color = gridColor;
                    chart.options.scales.y.ticks.color = textColor;
                    chart.options.scales.x.ticks.color = textColor;
                    chart.options.plugins.legend.labels.color = textColor;
                    chart.update('none');
                }
            });
            
            // Update radial/doughnut charts
            [Charts.taskChart, Charts.transactionRadialChart].forEach(chart => {
                if (chart) {
                    chart.options.plugins.legend.labels.color = textColor;
                    chart.update('none');
                }
            });
        }
    }
};

// Expose globally
window.ThemeManager = ThemeManager;
