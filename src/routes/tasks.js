const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId, getTimestamp } = require('../utils/db');

const DB_FILE = 'tasks.json';

// GET /api/tasks - Get all tasks (with optional filtering)
router.get('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read tasks data' });
    }
    
    let tasks = [...data.tasks];
    
    // Filter by status
    if (req.query.status) {
        tasks = tasks.filter(t => t.status === req.query.status);
    }
    
    // Filter by priority
    if (req.query.priority) {
        tasks = tasks.filter(t => t.priority === req.query.priority);
    }
    
    // Filter by assignee
    if (req.query.assignedTo) {
        tasks = tasks.filter(t => t.assignedTo === req.query.assignedTo);
    }
    
    // Sort by due date (default) or other fields
    const sortBy = req.query.sortBy || 'dueDate';
    const sortOrder = req.query.sortOrder === 'desc' ? -1 : 1;
    
    tasks.sort((a, b) => {
        if (a[sortBy] < b[sortBy]) return -1 * sortOrder;
        if (a[sortBy] > b[sortBy]) return 1 * sortOrder;
        return 0;
    });
    
    res.json(tasks);
});

// GET /api/tasks/stats - Get task statistics
router.get('/stats', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read tasks data' });
    }
    
    const total = data.tasks.length;
    const done = data.tasks.filter(t => t.status === 'done').length;
    const inProgress = data.tasks.filter(t => t.status === 'in_progress').length;
    const todo = data.tasks.filter(t => t.status === 'todo').length;
    
    const percentComplete = total > 0 ? Math.round((done / total) * 100) : 0;
    
    res.json({
        total,
        done,
        inProgress,
        todo,
        percentComplete
    });
});

// GET /api/tasks/:id - Get single task
router.get('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read tasks data' });
    }
    
    const task = data.tasks.find(t => t.id === req.params.id);
    if (!task) {
        return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
});

// POST /api/tasks - Create new task
router.post('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read tasks data' });
    }
    
    const { title, dueDate, assignedTo, priority = 'medium', status = 'todo' } = req.body;
    
    if (!title) {
        return res.status(400).json({ error: 'Title is required' });
    }
    
    const newTask = {
        id: generateId(),
        title,
        dueDate: dueDate || null,
        assignedTo: assignedTo || null,
        priority,
        status,
        createdAt: getTimestamp()
    };
    
    data.tasks.push(newTask);
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save tasks data' });
    }
    
    res.status(201).json(newTask);
});

// PUT /api/tasks/:id - Update task
router.put('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read tasks data' });
    }
    
    const index = data.tasks.findIndex(t => t.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Task not found' });
    }
    
    const { title, dueDate, assignedTo, priority, status } = req.body;
    const task = data.tasks[index];
    
    // Track if task is being completed
    const wasCompleted = task.status === 'done';
    const isNowCompleted = status === 'done';
    
    // Update only provided fields
    if (title !== undefined) task.title = title;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (assignedTo !== undefined) task.assignedTo = assignedTo;
    if (priority !== undefined) task.priority = priority;
    if (status !== undefined) {
        task.status = status;
        // Add completedAt timestamp when task is marked done
        if (!wasCompleted && isNowCompleted) {
            task.completedAt = getTimestamp();
        } else if (wasCompleted && !isNowCompleted) {
            delete task.completedAt;
        }
    }
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save tasks data' });
    }
    
    res.json(task);
});

// DELETE /api/tasks/:id - Delete task
router.delete('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read tasks data' });
    }
    
    const index = data.tasks.findIndex(t => t.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Task not found' });
    }
    
    const deleted = data.tasks.splice(index, 1)[0];
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save tasks data' });
    }
    
    res.json({ message: 'Task deleted', task: deleted });
});

module.exports = router;

