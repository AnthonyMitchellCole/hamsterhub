const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId, getTimestamp } = require('../utils/db');

const DB_FILE = 'notifications.json';
const MAX_NOTIFICATIONS = 50;

// GET /api/notifications - Get all notifications
router.get('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read notifications data' });
    }
    
    // Sort by createdAt descending (most recent first)
    const notifications = [...data.notifications].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
    );
    
    res.json(notifications);
});

// GET /api/notifications/unread-count - Get count of unread notifications
router.get('/unread-count', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read notifications data' });
    }
    
    const unreadCount = data.notifications.filter(n => !n.read).length;
    res.json({ count: unreadCount });
});

// POST /api/notifications - Create new notification
router.post('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read notifications data' });
    }
    
    const { type, title, message, link } = req.body;
    
    if (!type || !title || !message) {
        return res.status(400).json({ error: 'Type, title, and message are required' });
    }
    
    const newNotification = {
        id: generateId(),
        type,
        title,
        message,
        read: false,
        link: link || null,
        createdAt: getTimestamp()
    };
    
    // Add to beginning of array
    data.notifications.unshift(newNotification);
    
    // Keep only the most recent notifications
    if (data.notifications.length > MAX_NOTIFICATIONS) {
        data.notifications = data.notifications.slice(0, MAX_NOTIFICATIONS);
    }
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save notifications data' });
    }
    
    res.status(201).json(newNotification);
});

// PUT /api/notifications/:id/read - Mark single notification as read
router.put('/:id/read', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read notifications data' });
    }
    
    const notification = data.notifications.find(n => n.id === req.params.id);
    if (!notification) {
        return res.status(404).json({ error: 'Notification not found' });
    }
    
    notification.read = true;
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save notifications data' });
    }
    
    res.json(notification);
});

// PUT /api/notifications/read-all - Mark all notifications as read
router.put('/read-all', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read notifications data' });
    }
    
    data.notifications.forEach(n => n.read = true);
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save notifications data' });
    }
    
    res.json({ message: 'All notifications marked as read', count: data.notifications.length });
});

// DELETE /api/notifications/:id - Delete single notification
router.delete('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read notifications data' });
    }
    
    const index = data.notifications.findIndex(n => n.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Notification not found' });
    }
    
    const deleted = data.notifications.splice(index, 1)[0];
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save notifications data' });
    }
    
    res.json(deleted);
});

// DELETE /api/notifications - Clear all notifications
router.delete('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read notifications data' });
    }
    
    const count = data.notifications.length;
    data.notifications = [];
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save notifications data' });
    }
    
    res.json({ message: 'All notifications cleared', count });
});

module.exports = router;

