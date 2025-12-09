/**
 * HamsterHub API Service
 * Wrapper functions for all API calls
 */
const API = {
    baseUrl: '/api',

    // ========================================
    // Helper Methods
    // ========================================
    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
            },
            ...options,
        };

        if (options.body && typeof options.body === 'object') {
            config.body = JSON.stringify(options.body);
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'API request failed');
            }
            
            return data;
        } catch (error) {
            console.error(`API Error [${endpoint}]:`, error);
            throw error;
        }
    },

    // ========================================
    // Team API
    // ========================================
    team: {
        async getAll() {
            return API.request('/team');
        },

        async getById(id) {
            return API.request(`/team/${id}`);
        },

        async create(member) {
            return API.request('/team', {
                method: 'POST',
                body: member,
            });
        },

        async update(id, updates) {
            return API.request(`/team/${id}`, {
                method: 'PUT',
                body: updates,
            });
        },

        async delete(id) {
            return API.request(`/team/${id}`, {
                method: 'DELETE',
            });
        },
    },

    // ========================================
    // Tasks API
    // ========================================
    tasks: {
        async getAll(filters = {}) {
            const params = new URLSearchParams(filters).toString();
            const endpoint = params ? `/tasks?${params}` : '/tasks';
            return API.request(endpoint);
        },

        async getById(id) {
            return API.request(`/tasks/${id}`);
        },

        async getStats() {
            return API.request('/tasks/stats');
        },

        async create(task) {
            return API.request('/tasks', {
                method: 'POST',
                body: task,
            });
        },

        async update(id, updates) {
            return API.request(`/tasks/${id}`, {
                method: 'PUT',
                body: updates,
            });
        },

        async delete(id) {
            return API.request(`/tasks/${id}`, {
                method: 'DELETE',
            });
        },

        async toggleComplete(id, currentStatus) {
            const newStatus = currentStatus === 'done' ? 'todo' : 'done';
            return API.request(`/tasks/${id}`, {
                method: 'PUT',
                body: { status: newStatus },
            });
        },
    },

    // ========================================
    // Activities API
    // ========================================
    activities: {
        async getRecent(limit = 10) {
            return API.request(`/activities?limit=${limit}`);
        },

        async log(activity) {
            return API.request('/activities', {
                method: 'POST',
                body: activity,
            });
        },
    },

    // ========================================
    // Stats API
    // ========================================
    stats: {
        async getDashboard() {
            return API.request('/stats');
        },

        async getCharts() {
            return API.request('/stats/charts');
        },

        async getTransactionCharts() {
            return API.request('/stats/charts/transactions');
        },

        async getProgress() {
            return API.request('/stats/progress');
        },

        async getFinanceSummary() {
            return API.request('/stats/finance');
        },
    },

    // ========================================
    // User API
    // ========================================
    user: {
        async get() {
            return API.request('/user');
        },

        async update(updates) {
            return API.request('/user', {
                method: 'PUT',
                body: updates,
            });
        },

        async updatePreferences(preferences) {
            return API.request('/user/preferences', {
                method: 'PUT',
                body: preferences,
            });
        },
    },

    // ========================================
    // Transactions API
    // ========================================
    transactions: {
        async getAll(filters = {}) {
            const params = new URLSearchParams(filters).toString();
            const endpoint = params ? `/transactions?${params}` : '/transactions';
            return API.request(endpoint);
        },

        async getById(id) {
            return API.request(`/transactions/${id}`);
        },

        async getSummary() {
            return API.request('/transactions/summary');
        },

        async create(transaction) {
            return API.request('/transactions', {
                method: 'POST',
                body: transaction,
            });
        },

        async update(id, updates) {
            return API.request(`/transactions/${id}`, {
                method: 'PUT',
                body: updates,
            });
        },

        async delete(id) {
            return API.request(`/transactions/${id}`, {
                method: 'DELETE',
            });
        },
    },

    // ========================================
    // Notifications API
    // ========================================
    notifications: {
        async getAll() {
            return API.request('/notifications');
        },

        async getUnreadCount() {
            return API.request('/notifications/unread-count');
        },

        async markAsRead(id) {
            return API.request(`/notifications/${id}/read`, {
                method: 'PUT',
            });
        },

        async markAllAsRead() {
            return API.request('/notifications/read-all', {
                method: 'PUT',
            });
        },

        async delete(id) {
            return API.request(`/notifications/${id}`, {
                method: 'DELETE',
            });
        },

        async clearAll() {
            return API.request('/notifications', {
                method: 'DELETE',
            });
        },

        async create(notification) {
            return API.request('/notifications', {
                method: 'POST',
                body: notification,
            });
        },
    },

    // ========================================
    // Game Time API
    // ========================================
    gametime: {
        async get() {
            return API.request('/gametime');
        },

        async play() {
            return API.request('/gametime/play', {
                method: 'PUT',
            });
        },

        async pause() {
            return API.request('/gametime/pause', {
                method: 'PUT',
            });
        },

        async setTime(virtualTime) {
            return API.request('/gametime/set', {
                method: 'PUT',
                body: { virtualTime },
            });
        },
    },

    // ========================================
    // Budgets API
    // ========================================
    budgets: {
        async getAll() {
            return API.request('/budgets');
        },

        async getById(id) {
            return API.request(`/budgets/${id}`);
        },

        async create(budget) {
            return API.request('/budgets', {
                method: 'POST',
                body: budget,
            });
        },

        async update(id, updates) {
            return API.request(`/budgets/${id}`, {
                method: 'PUT',
                body: updates,
            });
        },

        async delete(id) {
            return API.request(`/budgets/${id}`, {
                method: 'DELETE',
            });
        },
    },

    // ========================================
    // Goals API
    // ========================================
    goals: {
        async getAll() {
            return API.request('/budgets/goals/all');
        },

        async getById(id) {
            return API.request(`/budgets/goals/${id}`);
        },

        async create(goal) {
            return API.request('/budgets/goals', {
                method: 'POST',
                body: goal,
            });
        },

        async update(id, updates) {
            return API.request(`/budgets/goals/${id}`, {
                method: 'PUT',
                body: updates,
            });
        },

        async delete(id) {
            return API.request(`/budgets/goals/${id}`, {
                method: 'DELETE',
            });
        },
    },

    // ========================================
    // Contacts API
    // ========================================
    contacts: {
        async getAll(filters = {}) {
            const params = new URLSearchParams(filters).toString();
            const endpoint = params ? `/contacts?${params}` : '/contacts';
            return API.request(endpoint);
        },

        async getById(id) {
            return API.request(`/contacts/${id}`);
        },

        async getSummary() {
            return API.request('/contacts/summary');
        },

        async getTransactions(id) {
            return API.request(`/contacts/${id}/transactions`);
        },

        async create(contact) {
            return API.request('/contacts', {
                method: 'POST',
                body: contact,
            });
        },

        async update(id, updates) {
            return API.request(`/contacts/${id}`, {
                method: 'PUT',
                body: updates,
            });
        },

        async delete(id) {
            return API.request(`/contacts/${id}`, {
                method: 'DELETE',
            });
        },
    },

    // ========================================
    // AI API
    // ========================================
    ai: {
        /**
         * Generate a random team member using AI
         * @returns {Promise<{success: boolean, data?: object, error?: string, attempts: number}>}
         */
        async generateMember() {
            return API.request('/ai/generate-member', {
                method: 'POST',
            });
        },

        /**
         * Generate a random business contact using AI
         * @returns {Promise<{success: boolean, data?: object, error?: string, attempts: number}>}
         */
        async generateContact() {
            return API.request('/ai/generate-contact', {
                method: 'POST',
            });
        },

        /**
         * Check AI configuration status
         * @returns {Promise<{configured: boolean, model?: string, message: string}>}
         */
        async getStatus() {
            return API.request('/ai/status');
        },
    },
};

// Make API available globally
window.HamsterAPI = API;

