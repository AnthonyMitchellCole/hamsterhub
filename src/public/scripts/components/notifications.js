/**
 * NotificationsModule - Notification drawer
 * Manages the notification system and drawer UI
 */
const NotificationsModule = {
    /**
     * Initialize notifications module
     */
    init() {
        this.attachEventHandlers();
    },

    /**
     * Attach event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Notification button click - open drawer
        $('#notificationBtn').on('click', function() {
            SoundManager.play('lightPop');
            self.openDrawer();
        });

        // Close drawer on overlay click
        $('#notificationOverlay').on('click', function() {
            self.closeDrawer();
        });

        // Close drawer button
        $('#closeDrawerBtn').on('click', function() {
            self.closeDrawer();
        });

        // Mark all as read
        $('#markAllReadBtn').on('click', async function() {
            await self.markAllAsRead();
        });

        // Clear all notifications
        $('#clearAllBtn').on('click', async function() {
            await self.clearAll();
        });
    },

    /**
     * Update notification badge count
     */
    async updateBadge() {
        try {
            const { count } = await HamsterAPI.notifications.getUnreadCount();
            const $badge = $('#notificationBadge');
            
            if (count > 0) {
                $badge.removeClass('hidden');
            } else {
                $badge.addClass('hidden');
            }
        } catch (error) {
            console.error('Failed to update notification badge:', error);
        }
    },

    /**
     * Load notifications
     */
    async load() {
        try {
            AppState.notifications = await HamsterAPI.notifications.getAll();
            this.render();
            await this.updateBadge();
        } catch (error) {
            console.error('Failed to load notifications:', error);
        }
    },

    /**
     * Render notifications list
     */
    render() {
        const $list = $('#notificationList');
        const $empty = $('#notificationEmpty');
        
        $list.empty();

        if (AppState.notifications.length === 0) {
            $list.hide();
            $empty.show();
            return;
        }

        $list.show();
        $empty.hide();

        const iconMap = {
            task_completed: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
                bg: 'var(--cream)',
                color: 'var(--primary)'
            },
            task_assigned: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>',
                bg: 'hsl(220, 70%, 92%)',
                color: 'hsl(220, 70%, 45%)'
            },
            member_joined: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
                bg: 'hsl(150, 70%, 90%)',
                color: 'hsl(150, 70%, 35%)'
            },
            transaction_added: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z"/></svg>',
                bg: 'hsl(150, 70%, 90%)',
                color: 'hsl(150, 70%, 35%)'
            },
            system: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
                bg: 'var(--accent-light)',
                color: 'var(--accent-dark)'
            }
        };

        AppState.notifications.forEach((notification, index) => {
            const config = iconMap[notification.type] || iconMap.system;
            const timeAgo = AppState.getTimeAgo(notification.createdAt);
            const readClass = notification.read ? 'read' : 'unread';

            const html = `
                <div class="notification-item ${readClass}" data-id="${notification.id}" data-link="${notification.link || ''}" data-link-id="${notification.linkId || ''}" style="animation-delay: ${index * 0.05}s">
                    <div class="notification-item-icon" style="background: ${config.bg}; color: ${config.color};">
                        ${config.icon}
                    </div>
                    <div class="notification-item-content">
                        <div class="notification-item-title">${notification.title}</div>
                        <div class="notification-item-message">${notification.message}</div>
                        <div class="notification-item-time">${timeAgo}</div>
                    </div>
                    <button class="notification-item-delete" data-id="${notification.id}" title="Delete">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
            `;
            $list.append(html);
        });

        // Attach click handlers for notification items
        this.attachItemHandlers();
    },

    /**
     * Attach notification item click handlers
     */
    attachItemHandlers() {
        const self = this;

        // Click on notification item (not delete button)
        $('.notification-item').off('click').on('click', async function(e) {
            if ($(e.target).closest('.notification-item-delete').length) return;
            SoundManager.play('lightPop');
            
            const id = $(this).data('id');
            const link = $(this).data('link');
            
            // Mark as read
            if ($(this).hasClass('unread')) {
                try {
                    await HamsterAPI.notifications.markAsRead(id);
                    $(this).removeClass('unread').addClass('read');
                    
                    // Update local state
                    const notification = AppState.notifications.find(n => n.id === id);
                    if (notification) notification.read = true;
                    
                    await self.updateBadge();
                } catch (error) {
                    console.error('Failed to mark notification as read:', error);
                }
            }
            
            // Navigate to linked page
            if (link) {
                self.closeDrawer();
                $(`[data-page="${link}"]`).click();
                
                // Open specific item modal if linkId exists
                const linkId = $(this).data('link-id');
                if (linkId) {
                    setTimeout(() => {
                        if (link === 'transactions') {
                            TransactionsModule.openTransactionModal(linkId);
                        } else if (link === 'team') {
                            TeamModule.openMemberModal(linkId);
                        }
                    }, 400);
                }
            }
        });

        // Delete notification
        $('.notification-item-delete').off('click').on('click', async function(e) {
            e.stopPropagation();
            
            const id = $(this).data('id');
            const $item = $(this).closest('.notification-item');
            
            try {
                await HamsterAPI.notifications.delete(id);
                
                // Animate out
                $item.css({
                    transform: 'translateX(100%)',
                    opacity: 0
                });
                
                setTimeout(() => {
                    $item.remove();
                    
                    // Update local state
                    AppState.notifications = AppState.notifications.filter(n => n.id !== id);
                    
                    // Show empty state if no notifications left
                    if (AppState.notifications.length === 0) {
                        $('#notificationList').hide();
                        $('#notificationEmpty').show();
                    }
                }, 300);
                
                await self.updateBadge();
            } catch (error) {
                console.error('Failed to delete notification:', error);
            }
        });
    },

    /**
     * Open notification drawer
     */
    openDrawer() {
        this.load();
        $('#notificationOverlay').addClass('active');
        $('#notificationDrawer').addClass('active');
        $('body').css('overflow', 'hidden');
    },

    /**
     * Close notification drawer
     */
    closeDrawer() {
        $('#notificationOverlay').removeClass('active');
        $('#notificationDrawer').removeClass('active');
        $('body').css('overflow', '');
    },

    /**
     * Mark all notifications as read
     */
    async markAllAsRead() {
        try {
            await HamsterAPI.notifications.markAllAsRead();
            
            // Update UI
            $('.notification-item').removeClass('unread').addClass('read');
            
            // Update local state
            AppState.notifications.forEach(n => n.read = true);
            
            await this.updateBadge();
        } catch (error) {
            console.error('Failed to mark all as read:', error);
        }
    },

    /**
     * Clear all notifications
     */
    async clearAll() {
        if (AppState.notifications.length === 0) return;
        
        try {
            await HamsterAPI.notifications.clearAll();
            
            // Animate out all items
            $('.notification-item').css({
                transform: 'translateX(100%)',
                opacity: 0
            });
            
            setTimeout(() => {
                AppState.notifications = [];
                this.render();
            }, 300);
            
            await this.updateBadge();
        } catch (error) {
            console.error('Failed to clear notifications:', error);
        }
    }
};

// Expose globally
window.NotificationsModule = NotificationsModule;
