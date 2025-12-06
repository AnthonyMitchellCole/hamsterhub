const express = require('express');
const router = express.Router();
const { readDB } = require('../utils/db');

// Helper function to calculate transaction summary
function getTransactionSummary() {
    const data = readDB('transactions.json');
    if (!data) return null;
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Previous month
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    
    // Filter completed transactions only
    const completedTransactions = data.transactions.filter(t => t.status === 'completed');
    
    let totalIncome = 0;
    let totalExpenses = 0;
    let currentMonthRevenue = 0;
    let prevMonthRevenue = 0;
    
    completedTransactions.forEach(t => {
        const transDate = new Date(t.date);
        const transMonth = transDate.getMonth();
        const transYear = transDate.getFullYear();
        
        if (t.type === 'income') {
            totalIncome += t.amount;
            
            if (transMonth === currentMonth && transYear === currentYear) {
                currentMonthRevenue += t.amount;
            }
            if (transMonth === prevMonth && transYear === prevYear) {
                prevMonthRevenue += t.amount;
            }
        } else {
            totalExpenses += t.amount;
            
            if (transMonth === currentMonth && transYear === currentYear) {
                currentMonthRevenue -= t.amount;
            }
            if (transMonth === prevMonth && transYear === prevYear) {
                prevMonthRevenue -= t.amount;
            }
        }
    });
    
    const totalRevenue = totalIncome - totalExpenses;
    
    // Calculate percentage change
    let revenueChange = 0;
    if (prevMonthRevenue !== 0) {
        revenueChange = Math.round(((currentMonthRevenue - prevMonthRevenue) / Math.abs(prevMonthRevenue)) * 100);
    } else if (currentMonthRevenue > 0) {
        revenueChange = 100;
    }
    
    return {
        totalRevenue,
        revenueChange
    };
}

// GET /api/stats - Get dashboard statistics
router.get('/', (req, res) => {
    const settings = readDB('settings.json');
    const tasks = readDB('tasks.json');
    const team = readDB('team.json');
    
    if (!settings || !tasks || !team) {
        return res.status(500).json({ error: 'Failed to read data' });
    }
    
    // Get transaction-based revenue data
    const transactionSummary = getTransactionSummary();
    
    // Calculate task stats from actual data
    const totalTasks = tasks.tasks.length;
    const doneTasks = tasks.tasks.filter(t => t.status === 'done').length;
    const activeTasks = tasks.tasks.filter(t => t.status !== 'done').length;
    
    // Calculate task change (simplified - could be enhanced with date tracking)
    const yesterdayActive = activeTasks + 3; // Placeholder for demo
    const taskChange = yesterdayActive - activeTasks;
    
    // Use transaction data for revenue, fall back to settings if transactions not available
    const revenueData = transactionSummary || {
        totalRevenue: settings.stats.totalRevenue,
        revenueChange: settings.stats.revenueChange
    };
    
    res.json({
        totalRevenue: revenueData.totalRevenue,
        revenueChange: revenueData.revenueChange,
        activeTasks: activeTasks,
        taskChange: taskChange,
        teamMembers: team.members.length,
        newMembersThisWeek: 2, // Could be calculated from join dates
        activeProjects: settings.stats.activeProjects,
        projectsCompleted: settings.stats.projectsCompleted
    });
});

// GET /api/stats/charts - Get chart data
router.get('/charts', (req, res) => {
    const settings = readDB('settings.json');
    const tasks = readDB('tasks.json');
    
    if (!settings || !tasks) {
        return res.status(500).json({ error: 'Failed to read data' });
    }
    
    // Calculate task distribution from actual data
    const total = tasks.tasks.length;
    const done = tasks.tasks.filter(t => t.status === 'done').length;
    const inProgress = tasks.tasks.filter(t => t.status === 'in_progress').length;
    const todo = tasks.tasks.filter(t => t.status === 'todo').length;
    
    // Check for overdue tasks
    const now = new Date();
    const overdue = tasks.tasks.filter(t => {
        if (t.status === 'done') return false;
        if (!t.dueDate) return false;
        return new Date(t.dueDate) < now;
    }).length;
    
    res.json({
        weekly: settings.chartData.weekly,
        taskDistribution: {
            labels: ['Completed', 'In Progress', 'Pending', 'Overdue'],
            data: [done, inProgress, todo, overdue],
            colors: settings.chartData.taskDistribution.colors
        }
    });
});

// GET /api/stats/progress - Get task progress stats
router.get('/progress', (req, res) => {
    const tasks = readDB('tasks.json');
    
    if (!tasks) {
        return res.status(500).json({ error: 'Failed to read tasks data' });
    }
    
    const total = tasks.tasks.length;
    const done = tasks.tasks.filter(t => t.status === 'done').length;
    const percentComplete = total > 0 ? Math.round((done / total) * 100) : 0;
    
    res.json({
        total,
        done,
        percentComplete
    });
});

module.exports = router;
