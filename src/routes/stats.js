const express = require('express');
const router = express.Router();
const { readDB } = require('../utils/db');

// GET /api/stats - Get dashboard statistics
router.get('/', (req, res) => {
    const settings = readDB('settings.json');
    const tasks = readDB('tasks.json');
    const team = readDB('team.json');
    
    if (!settings || !tasks || !team) {
        return res.status(500).json({ error: 'Failed to read data' });
    }
    
    // Calculate task stats from actual data
    const totalTasks = tasks.tasks.length;
    const doneTasks = tasks.tasks.filter(t => t.status === 'done').length;
    const activeTasks = tasks.tasks.filter(t => t.status !== 'done').length;
    
    // Calculate task change (simplified - could be enhanced with date tracking)
    const yesterdayActive = activeTasks + 3; // Placeholder for demo
    const taskChange = yesterdayActive - activeTasks;
    
    res.json({
        totalRevenue: settings.stats.totalRevenue,
        revenueChange: settings.stats.revenueChange,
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

