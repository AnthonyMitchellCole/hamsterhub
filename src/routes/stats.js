const express = require('express');
const router = express.Router();
const { readDB } = require('../utils/db');

// Helper function to get date string in YYYY-MM-DD format
function getDateString(date) {
    return date.toISOString().split('T')[0];
}

// Helper function to get last N days as array of date strings
function getLastNDays(n) {
    const days = [];
    const now = new Date();
    for (let i = n - 1; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        days.push(getDateString(date));
    }
    return days;
}

// Helper function to get day label (Mon, Tue, etc.)
function getDayLabel(dateString) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const date = new Date(dateString);
    return days[date.getDay()];
}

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

// Helper function to calculate weekly task stats from real data
function getWeeklyTaskStats() {
    const tasks = readDB('tasks.json');
    if (!tasks) return null;
    
    const last7Days = getLastNDays(7);
    const labels = last7Days.map(getDayLabel);
    
    const tasksCompleted = last7Days.map(day => {
        return tasks.tasks.filter(t => {
            if (!t.completedAt) return false;
            return getDateString(new Date(t.completedAt)) === day;
        }).length;
    });
    
    const tasksAdded = last7Days.map(day => {
        return tasks.tasks.filter(t => {
            if (!t.createdAt) return false;
            return getDateString(new Date(t.createdAt)) === day;
        }).length;
    });
    
    return {
        labels,
        tasksCompleted,
        tasksAdded
    };
}

// Helper function to calculate active projects from tasks
function getProjectStats() {
    const tasks = readDB('tasks.json');
    if (!tasks) return { activeProjects: 0, projectsCompleted: 0 };
    
    // Count tasks by status as a proxy for projects
    // Active projects = unique incomplete tasks (could be enhanced with actual project tracking)
    const activeTasks = tasks.tasks.filter(t => t.status !== 'done');
    const completedTasks = tasks.tasks.filter(t => t.status === 'done');
    
    // Group by priority as a simple way to count "projects"
    const highPriorityActive = activeTasks.filter(t => t.priority === 'high').length;
    const mediumPriorityActive = activeTasks.filter(t => t.priority === 'medium').length;
    
    // Active projects = high priority tasks + count of medium priority groups
    const activeProjects = highPriorityActive + Math.ceil(mediumPriorityActive / 2) + Math.ceil(activeTasks.length / 3);
    const projectsCompleted = Math.ceil(completedTasks.length / 2);
    
    return {
        activeProjects: Math.max(1, activeProjects),
        projectsCompleted: Math.max(0, projectsCompleted)
    };
}

// GET /api/stats - Get dashboard statistics
router.get('/', (req, res) => {
    const tasks = readDB('tasks.json');
    const team = readDB('team.json');
    
    if (!tasks || !team) {
        return res.status(500).json({ error: 'Failed to read data' });
    }
    
    // Get transaction-based revenue data
    const transactionSummary = getTransactionSummary();
    
    // Calculate task stats from actual data
    const activeTasks = tasks.tasks.filter(t => t.status !== 'done').length;
    
    // Calculate task change from real data - compare tasks completed today vs yesterday
    const today = getDateString(new Date());
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getDateString(yesterday);
    
    const completedToday = tasks.tasks.filter(t => {
        if (!t.completedAt) return false;
        return getDateString(new Date(t.completedAt)) === today;
    }).length;
    
    const completedYesterday = tasks.tasks.filter(t => {
        if (!t.completedAt) return false;
        return getDateString(new Date(t.completedAt)) === yesterdayStr;
    }).length;
    
    const taskChange = completedToday - completedYesterday;
    
    // Get project stats from real data
    const projectStats = getProjectStats();
    
    // Use transaction data for revenue
    const revenueData = transactionSummary || {
        totalRevenue: 0,
        revenueChange: 0
    };
    
    // Calculate new members this week
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const newMembersThisWeek = team.members.filter(m => {
        if (!m.joinedAt) return false;
        return new Date(m.joinedAt) >= oneWeekAgo;
    }).length;
    
    res.json({
        totalRevenue: revenueData.totalRevenue,
        revenueChange: revenueData.revenueChange,
        activeTasks: activeTasks,
        taskChange: taskChange,
        teamMembers: team.members.length,
        newMembersThisWeek: newMembersThisWeek || 0,
        activeProjects: projectStats.activeProjects,
        projectsCompleted: projectStats.projectsCompleted
    });
});

// GET /api/stats/charts - Get task chart data
router.get('/charts', (req, res) => {
    const tasks = readDB('tasks.json');
    
    if (!tasks) {
        return res.status(500).json({ error: 'Failed to read data' });
    }
    
    // Calculate weekly stats from real data
    const weeklyStats = getWeeklyTaskStats() || {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        tasksCompleted: [0, 0, 0, 0, 0, 0, 0],
        tasksAdded: [0, 0, 0, 0, 0, 0, 0]
    };
    
    // Calculate task distribution from actual data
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
        weekly: weeklyStats,
        taskDistribution: {
            labels: ['Completed', 'In Progress', 'Pending', 'Overdue'],
            data: [done, inProgress, todo, overdue],
            colors: [
                'hsl(150, 70%, 45%)',
                'hsl(30, 90%, 55%)',
                'hsl(220, 70%, 55%)',
                'hsl(0, 90%, 65%)'
            ]
        }
    });
});

// GET /api/stats/charts/transactions - Get transaction chart data
router.get('/charts/transactions', (req, res) => {
    const data = readDB('transactions.json');
    
    if (!data) {
        return res.status(500).json({ error: 'Failed to read transactions data' });
    }
    
    const last7Days = getLastNDays(7);
    const labels = last7Days.map(getDayLabel);
    
    // Calculate daily income and expenses
    const dailyIncome = last7Days.map(day => {
        return data.transactions
            .filter(t => t.status === 'completed' && t.type === 'income' && t.date === day)
            .reduce((sum, t) => sum + t.amount, 0);
    });
    
    const dailyExpenses = last7Days.map(day => {
        return data.transactions
            .filter(t => t.status === 'completed' && t.type === 'expense' && t.date === day)
            .reduce((sum, t) => sum + t.amount, 0);
    });
    
    // Calculate category breakdown for income (radial chart)
    const categoryTotals = {};
    const incomeCategories = ['sales', 'subscription', 'consulting', 'other'];
    
    incomeCategories.forEach(cat => {
        categoryTotals[cat] = data.transactions
            .filter(t => t.status === 'completed' && t.type === 'income' && t.category === cat)
            .reduce((sum, t) => sum + t.amount, 0);
    });
    
    // Add "other" category for any remaining income types
    const otherIncome = data.transactions
        .filter(t => t.status === 'completed' && t.type === 'income' && !incomeCategories.includes(t.category))
        .reduce((sum, t) => sum + t.amount, 0);
    categoryTotals.other = (categoryTotals.other || 0) + otherIncome;
    
    // Filter out categories with zero values
    const categoryLabels = [];
    const categoryData = [];
    const categoryColors = {
        sales: 'hsl(150, 70%, 45%)',
        subscription: 'hsl(30, 90%, 55%)',
        consulting: 'hsl(220, 70%, 55%)',
        other: 'hsl(280, 60%, 55%)'
    };
    const colors = [];
    
    Object.entries(categoryTotals).forEach(([cat, amount]) => {
        if (amount > 0) {
            categoryLabels.push(cat.charAt(0).toUpperCase() + cat.slice(1));
            categoryData.push(amount);
            colors.push(categoryColors[cat] || 'hsl(0, 0%, 60%)');
        }
    });
    
    res.json({
        weekly: {
            labels,
            income: dailyIncome,
            expenses: dailyExpenses
        },
        categoryBreakdown: {
            labels: categoryLabels,
            data: categoryData,
            colors: colors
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
