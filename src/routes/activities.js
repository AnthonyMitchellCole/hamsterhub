const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId } = require('../utils/db');

const DB_FILE = 'activities.json';
const MAX_ACTIVITIES = 50; // Keep only the most recent activities

// The gameClock instance will be set by app.js
let gameClock = null;

// Set the game clock instance (called from app.js)
function setGameClock(clock) {
    gameClock = clock;
}

/**
 * Get current timestamp using game time if available, otherwise real time
 * @returns {string} ISO timestamp
 */
function getGameTimestamp() {
    if (gameClock) {
        return gameClock.getState().virtualTime;
    }
    return new Date().toISOString();
}

// GET /api/activities - Get recent activities
router.get('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read activities data' });
    }
    
    // Sort by timestamp descending (most recent first)
    const activities = [...data.activities].sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    // Limit results if requested
    const limit = parseInt(req.query.limit) || 10;
    res.json(activities.slice(0, limit));
});

// POST /api/activities - Log new activity
router.post('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read activities data' });
    }
    
    const { type, actor, actorName, description } = req.body;
    
    if (!type || !description) {
        return res.status(400).json({ error: 'Type and description are required' });
    }
    
    const newActivity = {
        id: generateId(),
        type,
        actor: actor || null,
        actorName: actorName || null,
        description,
        timestamp: getGameTimestamp()
    };
    
    // Add to beginning of array
    data.activities.unshift(newActivity);
    
    // Keep only the most recent activities
    if (data.activities.length > MAX_ACTIVITIES) {
        data.activities = data.activities.slice(0, MAX_ACTIVITIES);
    }
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save activities data' });
    }
    
    res.status(201).json(newActivity);
});

module.exports = router;
module.exports.setGameClock = setGameClock;

