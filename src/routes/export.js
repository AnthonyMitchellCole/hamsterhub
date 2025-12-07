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
        
        if (!teamData || !tasksData || !activitiesData || !transactionsData) {
            return res.status(500).json({ error: 'Failed to read data files' });
        }
        
        // Transform data
        const teamExport = transformTeamData(teamData.members || []);
        const tasksExport = transformTasksData(tasksData.tasks || [], teamData.members || []);
        const activitiesExport = transformActivitiesData(activitiesData.activities || []);
        const transactionsExport = transformTransactionsData(transactionsData.transactions || []);
        
        // Create workbook
        const workbook = XLSX.utils.book_new();
        
        // Add sheets
        const teamSheet = XLSX.utils.json_to_sheet(teamExport);
        const tasksSheet = XLSX.utils.json_to_sheet(tasksExport);
        const activitiesSheet = XLSX.utils.json_to_sheet(activitiesExport);
        const transactionsSheet = XLSX.utils.json_to_sheet(transactionsExport);
        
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
        
        XLSX.utils.book_append_sheet(workbook, teamSheet, 'Team');
        XLSX.utils.book_append_sheet(workbook, tasksSheet, 'Tasks');
        XLSX.utils.book_append_sheet(workbook, activitiesSheet, 'Activities');
        XLSX.utils.book_append_sheet(workbook, transactionsSheet, 'Transactions');
        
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
        
        if (!teamData || !tasksData || !activitiesData || !transactionsData) {
            return res.status(500).json({ error: 'Failed to read data files' });
        }
        
        // Transform data
        const teamExport = transformTeamData(teamData.members || []);
        const tasksExport = transformTasksData(tasksData.tasks || [], teamData.members || []);
        const activitiesExport = transformActivitiesData(activitiesData.activities || []);
        const transactionsExport = transformTransactionsData(transactionsData.transactions || []);
        
        // Convert to CSV
        const teamCSV = arrayToCSV(teamExport);
        const tasksCSV = arrayToCSV(tasksExport);
        const activitiesCSV = arrayToCSV(activitiesExport);
        const transactionsCSV = arrayToCSV(transactionsExport);
        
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
        
        // Finalize archive
        archive.finalize();
        
        console.log(`📦 CSV ZIP report generated: ${filename}`);
        
    } catch (error) {
        console.error('Export CSV ZIP error:', error);
        res.status(500).json({ error: 'Failed to generate CSV ZIP report' });
    }
});

module.exports = router;
