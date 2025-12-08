/**
 * ToastManager - Toast notification system
 * Displays sleek toast notifications instead of browser alerts
 */
const ToastManager = {
    container: null,
    
    // Icon SVGs for each toast type
    icons: {
        success: '<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
        error: '<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
        warning: '<svg viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
        info: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>'
    },
    
    // Close icon
    closeIcon: '<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
    
    /**
     * Initialize toast manager
     * Creates container if it doesn't exist
     */
    init() {
        this.container = document.getElementById('toastContainer');
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'toastContainer';
            this.container.className = 'toast-container';
            document.body.appendChild(this.container);
        }
    },
    
    /**
     * Show a toast notification
     * @param {string} message - The message to display
     * @param {string} type - Toast type: 'success', 'error', 'warning', 'info'
     * @param {number} duration - Auto-dismiss duration in ms (0 = no auto-dismiss)
     * @returns {HTMLElement} The toast element
     */
    show(message, type = 'info', duration = 3000) {
        // Ensure container exists
        if (!this.container) {
            this.init();
        }
        
        // Create toast element
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        // Build toast HTML
        toast.innerHTML = `
            <div class="toast-icon">
                ${this.icons[type] || this.icons.info}
            </div>
            <div class="toast-content">
                <p class="toast-message">${message}</p>
            </div>
            <button class="toast-close" title="Dismiss">
                ${this.closeIcon}
            </button>
        `;
        
        // Add to container
        this.container.appendChild(toast);
        
        // Play sound
        if (window.SoundManager) {
            SoundManager.play('tick');
        }
        
        // Setup close button
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => this.dismiss(toast));
        
        // Auto-dismiss after duration
        if (duration > 0) {
            setTimeout(() => {
                this.dismiss(toast);
            }, duration);
        }
        
        return toast;
    },
    
    /**
     * Dismiss a toast with exit animation
     * @param {HTMLElement} toast - The toast element to dismiss
     */
    dismiss(toast) {
        if (!toast || toast.classList.contains('exiting')) return;
        
        toast.classList.add('exiting');
        
        // Remove after animation completes
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 250);
    },
    
    /**
     * Show a success toast
     * @param {string} message - The message to display
     * @param {number} duration - Auto-dismiss duration in ms
     */
    success(message, duration = 3000) {
        return this.show(message, 'success', duration);
    },
    
    /**
     * Show an error toast
     * @param {string} message - The message to display
     * @param {number} duration - Auto-dismiss duration in ms
     */
    error(message, duration = 4000) {
        return this.show(message, 'error', duration);
    },
    
    /**
     * Show a warning toast
     * @param {string} message - The message to display
     * @param {number} duration - Auto-dismiss duration in ms
     */
    warning(message, duration = 3500) {
        return this.show(message, 'warning', duration);
    },
    
    /**
     * Show an info toast
     * @param {string} message - The message to display
     * @param {number} duration - Auto-dismiss duration in ms
     */
    info(message, duration = 3000) {
        return this.show(message, 'info', duration);
    },
    
    /**
     * Clear all toasts
     */
    clearAll() {
        if (!this.container) return;
        
        const toasts = this.container.querySelectorAll('.toast');
        toasts.forEach(toast => this.dismiss(toast));
    }
};

// Expose globally
window.ToastManager = ToastManager;
