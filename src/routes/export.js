const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const archiver = require('archiver');
const { readDB } = require('../utils/db');

/**
 * Transform team data for export
 * Flattens skills array into a readable string
 */
function transformTeamData(members) {
    return members.map(member => ({
        ID: member.id,
        Name: member.name,
        Role: member.role,
        Status: member.status,
        Email: member.email,
        Skills: member.skills ? member.skills.map(s => `${s.name} (${s.level}%)`).join(', ') : ''
    }));
}

/**
 * Transform tasks data for export
 * Includes assignee lookup
 */
function transformTasksData(tasks, teamMembers) {
    const memberMap = {};
    teamMembers.forEach(m => { memberMap[m.id] = m.name; });
    
    return tasks.map(task => ({
        ID: task.id,
        Title: task.title,
        'Due Date': task.dueDate,
        'Assigned To': memberMap[task.assignedTo] || task.assignedTo || 'Unassigned',
        Priority: task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : '',
        Status: task.status ? task.status.charAt(0).toUpperCase() + task.status.slice(1) : '',
        'Created At': formatDateTime(task.createdAt),
        'Completed At': task.completedAt ? formatDateTime(task.completedAt) : ''
    }));
}

/**
 * Transform activities data for export
 */
function transformActivitiesData(activities) {
    return activities.map(activity => ({
        ID: activity.id,
        Type: formatActivityType(activity.type),
        Actor: activity.actorName || 'System',
        Description: activity.description,
        Timestamp: formatDateTime(activity.timestamp)
    }));
}

/**
 * Transform transactions data for export
 * Flattens client object and tags array
 */
function transformTransactionsData(transactions) {
    return transactions.map(t => ({
        ID: t.id,
        Type: t.type ? t.type.charAt(0).toUpperCase() + t.type.slice(1) : '',
        Category: t.category ? t.category.charAt(0).toUpperCase() + t.category.slice(1) : '',
        Amount: t.amount,
        Description: t.description,
        Reference: t.reference || '',
        Date: t.date,
        Status: t.status ? t.status.charAt(0).toUpperCase() + t.status.slice(1) : '',
        'Client Name': t.client ? t.client.name : '',
        'Client Email': t.client ? t.client.email : '',
        Tags: t.tags ? t.tags.join(', ') : '',
        'Created At': formatDateTime(t.createdAt),
        'Updated At': formatDateTime(t.updatedAt)
    }));
}

/**
 * Get period date range for budget calculations
 */
function getPeriodRange(period, startDate) {
    const now = new Date();
    let periodStart, periodEnd;
    
    if (period === 'weekly') {
        periodStart = new Date(now);
        periodStart.setDate(now.getDate() - now.getDay());
        periodStart.setHours(0, 0, 0, 0);
        periodEnd = new Date(periodStart);
        periodEnd.setDate(periodEnd.getDate() + 7);
    } else if (period === 'monthly') {
        periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
        periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (period === 'yearly') {
        periodStart = new Date(now.getFullYear(), 0, 1);
        periodEnd = new Date(now.getFullYear(), 11, 31);
    }
    
    return { periodStart, periodEnd };
}

/**
 * Calculate spent amount for a budget
 */
function calculateBudgetSpent(budget, transactions) {
    if (!budget.category) return 0;
    
    const { periodStart, periodEnd } = getPeriodRange(budget.period, budget.startDate);
    
    return transactions
        .filter(t => {
            const transDate = new Date(t.date);
            return t.type === 'expense' &&
                   t.category === budget.category &&
                   t.status === 'completed' &&
                   transDate >= periodStart &&
                   transDate <= periodEnd;
        })
        .reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Calculate goal progress
 */
function calculateGoalProgress(goal, transactions) {
    if (goal.type === 'income') {
        return transactions
            .filter(t => t.type === 'income' && t.status === 'completed')
            .reduce((sum, t) => sum + t.amount, 0);
    } else if (goal.type === 'savings') {
        const income = transactions
            .filter(t => t.type === 'income' && t.status === 'completed')
            .reduce((sum, t) => sum + t.amount, 0);
        const expenses = transactions
            .filter(t => t.type === 'expense' && t.status === 'completed')
            .reduce((sum, t) => sum + t.amount, 0);
        return Math.max(0, income - expenses);
    } else if (goal.type === 'expense_reduction' && goal.category) {
        const spent = transactions
            .filter(t => 
                t.type === 'expense' && 
                t.category === goal.category && 
                t.status === 'completed'
            )
            .reduce((sum, t) => sum + t.amount, 0);
        return Math.max(0, goal.targetAmount - spent);
    }
    
    return 0;
}

/**
 * Transform budgets data for export
 * Includes calculated spent amounts and status
 */
function transformBudgetsData(budgets, transactions) {
    return budgets.map(b => {
        const spent = calculateBudgetSpent(b, transactions);
        const percentUsed = b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0;
        const remaining = Math.max(0, b.amount - spent);
        const status = percentUsed >= 100 ? 'over' : 
                       percentUsed >= b.alertThreshold ? 'warning' : 'on_track';
        
        return {
            ID: b.id,
            Name: b.name,
            Type: b.type ? b.type.charAt(0).toUpperCase() + b.type.slice(1) : '',
            Category: b.category ? b.category.charAt(0).toUpperCase() + b.category.slice(1) : '',
            Amount: b.amount,
            Spent: spent,
            Remaining: remaining,
            'Percent Used': `${percentUsed}%`,
            Period: b.period ? b.period.charAt(0).toUpperCase() + b.period.slice(1) : '',
            Status: status.replace('_', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
            'Alert Threshold': `${b.alertThreshold}%`,
            'Start Date': b.startDate,
            Active: b.isActive ? 'Yes' : 'No',
            'Created At': formatDateTime(b.createdAt)
        };
    });
}

/**
 * Transform goals data for export
 * Includes calculated progress and status
 */
function transformGoalsData(goals, transactions) {
    return goals.map(g => {
        const currentAmount = calculateGoalProgress(g, transactions);
        const percentComplete = g.targetAmount > 0 ? 
            Math.min(100, Math.round((currentAmount / g.targetAmount) * 100)) : 0;
        
        const deadline = new Date(g.deadline);
        const now = new Date();
        const daysRemaining = Math.max(0, Math.ceil((deadline - now) / (1000 * 60 * 60 * 24)));
        
        let status = 'on_track';
        if (percentComplete >= 100) {
            status = 'completed';
        } else if (daysRemaining <= 0) {
            status = 'overdue';
        } else if (daysRemaining < 30 && percentComplete < 75) {
            status = 'at_risk';
        }
        
        return {
            ID: g.id,
            Name: g.name,
            Type: g.type ? g.type.replace('_', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : '',
            'Target Amount': g.targetAmount,
            'Current Amount': currentAmount,
            'Percent Complete': `${percentComplete}%`,
            Category: g.category ? g.category.charAt(0).toUpperCase() + g.category.slice(1) : '',
            Deadline: g.deadline,
            'Days Remaining': daysRemaining,
            Status: status.replace('_', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
            Active: g.isActive ? 'Yes' : 'No',
            'Created At': formatDateTime(g.createdAt)
        };
    });
}

/**
 * Format activity type for display
 */
function formatActivityType(type) {
    if (!type) return '';
    return type.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

/**
 * Format ISO date string to readable format
 */
function formatDateTime(isoString) {
    if (!isoString) return '';
    try {
        const date = new Date(isoString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return isoString;
    }
}

/**
 * Convert array of objects to CSV string
 */
function arrayToCSV(data) {
    if (!data || data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvRows = [];
    
    // Add headers
    csvRows.push(headers.map(h => `"${h}"`).join(','));
    
    // Add data rows
    data.forEach(row => {
        const values = headers.map(header => {
            const value = row[header];
            // Escape quotes and wrap in quotes
            const escaped = String(value ?? '').replace(/"/g, '""');
            return `"${escaped}"`;
        });
        csvRows.push(values.join(','));
    });
    
    return csvRows.join('\n');
}

/**
 * GET /api/export/excel
 * Exports all data as a single Excel file with multiple sheets
 */
router.get('/excel', (req, res) => {
    try {
        // Read all data files
        const teamData = readDB('team.json');
        const tasksData = readDB('tasks.json');
        const activitiesData = readDB('activities.json');
        const transactionsData = readDB('transactions.json');
        const budgetsData = readDB('budgets.json');
        
        if (!teamData || !tasksData || !activitiesData || !transactionsData || !budgetsData) {
            return res.status(500).json({ error: 'Failed to read data files' });
        }
        
        const transactions = transactionsData.transactions || [];
        
        // Transform data
        const teamExport = transformTeamData(teamData.members || []);
        const tasksExport = transformTasksData(tasksData.tasks || [], teamData.members || []);
        const activitiesExport = transformActivitiesData(activitiesData.activities || []);
        const transactionsExport = transformTransactionsData(transactions);
        const budgetsExport = transformBudgetsData(budgetsData.budgets || [], transactions);
        const goalsExport = transformGoalsData(budgetsData.goals || [], transactions);
        
        // Create workbook
        const workbook = XLSX.utils.book_new();
        
        // Add sheets
        const teamSheet = XLSX.utils.json_to_sheet(teamExport);
        const tasksSheet = XLSX.utils.json_to_sheet(tasksExport);
        const activitiesSheet = XLSX.utils.json_to_sheet(activitiesExport);
        const transactionsSheet = XLSX.utils.json_to_sheet(transactionsExport);
        const budgetsSheet = XLSX.utils.json_to_sheet(budgetsExport);
        const goalsSheet = XLSX.utils.json_to_sheet(goalsExport);
        
        // Set column widths for better readability
        teamSheet['!cols'] = [
            { wch: 20 }, // ID
            { wch: 25 }, // Name
            { wch: 20 }, // Role
            { wch: 10 }, // Status
            { wch: 30 }, // Email
            { wch: 50 }  // Skills
        ];
        
        tasksSheet['!cols'] = [
            { wch: 15 }, // ID
            { wch: 40 }, // Title
            { wch: 12 }, // Due Date
            { wch: 20 }, // Assigned To
            { wch: 10 }, // Priority
            { wch: 12 }, // Status
            { wch: 20 }, // Created At
            { wch: 20 }  // Completed At
        ];
        
        activitiesSheet['!cols'] = [
            { wch: 20 }, // ID
            { wch: 18 }, // Type
            { wch: 15 }, // Actor
            { wch: 50 }, // Description
            { wch: 20 }  // Timestamp
        ];
        
        transactionsSheet['!cols'] = [
            { wch: 15 }, // ID
            { wch: 10 }, // Type
            { wch: 15 }, // Category
            { wch: 12 }, // Amount
            { wch: 45 }, // Description
            { wch: 18 }, // Reference
            { wch: 12 }, // Date
            { wch: 12 }, // Status
            { wch: 20 }, // Client Name
            { wch: 30 }, // Client Email
            { wch: 25 }, // Tags
            { wch: 20 }, // Created At
            { wch: 20 }  // Updated At
        ];
        
        budgetsSheet['!cols'] = [
            { wch: 15 }, // ID
            { wch: 25 }, // Name
            { wch: 12 }, // Type
            { wch: 12 }, // Category
            { wch: 12 }, // Amount
            { wch: 12 }, // Spent
            { wch: 12 }, // Remaining
            { wch: 14 }, // Percent Used
            { wch: 10 }, // Period
            { wch: 12 }, // Status
            { wch: 16 }, // Alert Threshold
            { wch: 12 }, // Start Date
            { wch: 8 },  // Active
            { wch: 20 }  // Created At
        ];
        
        goalsSheet['!cols'] = [
            { wch: 15 }, // ID
            { wch: 30 }, // Name
            { wch: 18 }, // Type
            { wch: 14 }, // Target Amount
            { wch: 14 }, // Current Amount
            { wch: 16 }, // Percent Complete
            { wch: 12 }, // Category
            { wch: 12 }, // Deadline
            { wch: 14 }, // Days Remaining
            { wch: 12 }, // Status
            { wch: 8 },  // Active
            { wch: 20 }  // Created At
        ];
        
        XLSX.utils.book_append_sheet(workbook, teamSheet, 'Team');
        XLSX.utils.book_append_sheet(workbook, tasksSheet, 'Tasks');
        XLSX.utils.book_append_sheet(workbook, activitiesSheet, 'Activities');
        XLSX.utils.book_append_sheet(workbook, transactionsSheet, 'Transactions');
        XLSX.utils.book_append_sheet(workbook, budgetsSheet, 'Budgets');
        XLSX.utils.book_append_sheet(workbook, goalsSheet, 'Goals');
        
        // Generate buffer
        const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
        
        // Generate filename with timestamp
        const timestamp = new Date().toISOString().slice(0, 10);
        const filename = `HamsterHub_Report_${timestamp}.xlsx`;
        
        // Send response
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(buffer);
        
        console.log(`📊 Excel report generated: ${filename}`);
        
    } catch (error) {
        console.error('Export Excel error:', error);
        res.status(500).json({ error: 'Failed to generate Excel report' });
    }
});

/**
 * GET /api/export/csv-zip
 * Exports all data as CSV files in a ZIP archive
 */
router.get('/csv-zip', (req, res) => {
    try {
        // Read all data files
        const teamData = readDB('team.json');
        const tasksData = readDB('tasks.json');
        const activitiesData = readDB('activities.json');
        const transactionsData = readDB('transactions.json');
        const budgetsData = readDB('budgets.json');
        
        if (!teamData || !tasksData || !activitiesData || !transactionsData || !budgetsData) {
            return res.status(500).json({ error: 'Failed to read data files' });
        }
        
        const transactions = transactionsData.transactions || [];
        
        // Transform data
        const teamExport = transformTeamData(teamData.members || []);
        const tasksExport = transformTasksData(tasksData.tasks || [], teamData.members || []);
        const activitiesExport = transformActivitiesData(activitiesData.activities || []);
        const transactionsExport = transformTransactionsData(transactions);
        const budgetsExport = transformBudgetsData(budgetsData.budgets || [], transactions);
        const goalsExport = transformGoalsData(budgetsData.goals || [], transactions);
        
        // Convert to CSV
        const teamCSV = arrayToCSV(teamExport);
        const tasksCSV = arrayToCSV(tasksExport);
        const activitiesCSV = arrayToCSV(activitiesExport);
        const transactionsCSV = arrayToCSV(transactionsExport);
        const budgetsCSV = arrayToCSV(budgetsExport);
        const goalsCSV = arrayToCSV(goalsExport);
        
        // Generate filename with timestamp
        const timestamp = new Date().toISOString().slice(0, 10);
        const filename = `HamsterHub_Report_${timestamp}.zip`;
        
        // Set response headers
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        
        // Create ZIP archive
        const archive = archiver('zip', { zlib: { level: 9 } });
        
        // Pipe archive to response
        archive.pipe(res);
        
        // Add CSV files to archive
        archive.append(teamCSV, { name: 'Team.csv' });
        archive.append(tasksCSV, { name: 'Tasks.csv' });
        archive.append(activitiesCSV, { name: 'Activities.csv' });
        archive.append(transactionsCSV, { name: 'Transactions.csv' });
        archive.append(budgetsCSV, { name: 'Budgets.csv' });
        archive.append(goalsCSV, { name: 'Goals.csv' });
        
        // Finalize archive
        archive.finalize();
        
        console.log(`📦 CSV ZIP report generated: ${filename}`);
        
    } catch (error) {
        console.error('Export CSV ZIP error:', error);
        res.status(500).json({ error: 'Failed to generate CSV ZIP report' });
    }
});

module.exports = router;
