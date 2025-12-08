const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../utils/db');

const DB_FILE = 'user.json';

// GET /api/user - Get current user profile
router.get('/', (req, res) => {
    const user = readDB(DB_FILE);
    if (!user) {
        return res.status(500).json({ error: 'Failed to read user data' });
    }
    res.json(user);
});

// PUT /api/user - Update user profile
router.put('/', (req, res) => {
    const user = readDB(DB_FILE);
    if (!user) {
        return res.status(500).json({ error: 'Failed to read user data' });
    }
    
    const { firstName, lastName, email, profileColor, preferences } = req.body;
    
    // Update only provided fields
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (email !== undefined) user.email = email;
    if (profileColor !== undefined) user.profileColor = profileColor;
    
    // Update preferences (merge with existing)
    if (preferences !== undefined) {
        user.preferences = { ...user.preferences, ...preferences };
    }
    
    // Update avatar based on name
    if (firstName || lastName) {
        const first = (firstName || user.firstName || '').charAt(0).toUpperCase();
        const last = (lastName || user.lastName || '').charAt(0).toUpperCase();
        user.avatar = first + last;
    }
    
    if (!writeDB(DB_FILE, user)) {
        return res.status(500).json({ error: 'Failed to save user data' });
    }
    
    res.json(user);
});

// PUT /api/user/preferences - Update just preferences
router.put('/preferences', (req, res) => {
    const user = readDB(DB_FILE);
    if (!user) {
        return res.status(500).json({ error: 'Failed to read user data' });
    }
    
    // Merge new preferences with existing
    user.preferences = { ...user.preferences, ...req.body };
    
    if (!writeDB(DB_FILE, user)) {
        return res.status(500).json({ error: 'Failed to save user data' });
    }
    
    res.json(user.preferences);
});

module.exports = router;

