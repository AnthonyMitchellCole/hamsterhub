const express = require('express');
const router = express.Router();

// The gameClock instance will be set by app.js
let gameClock = null;

// Set the game clock instance (called from app.js)
function setGameClock(clock) {
    gameClock = clock;
}

// GET /api/gametime - Get current time state
router.get('/', (req, res) => {
    if (!gameClock) {
        return res.status(500).json({ error: 'Game clock not initialized' });
    }
    res.json(gameClock.getState());
});

// PUT /api/gametime/play - Start the clock
router.put('/play', (req, res) => {
    if (!gameClock) {
        return res.status(500).json({ error: 'Game clock not initialized' });
    }
    gameClock.play();
    res.json(gameClock.getState());
});

// PUT /api/gametime/pause - Pause the clock
router.put('/pause', (req, res) => {
    if (!gameClock) {
        return res.status(500).json({ error: 'Game clock not initialized' });
    }
    gameClock.pause();
    res.json(gameClock.getState());
});

// PUT /api/gametime/set - Set specific date/time
router.put('/set', (req, res) => {
    if (!gameClock) {
        return res.status(500).json({ error: 'Game clock not initialized' });
    }
    
    const { virtualTime } = req.body;
    
    if (!virtualTime) {
        return res.status(400).json({ error: 'virtualTime is required' });
    }
    
    const newTime = new Date(virtualTime);
    if (isNaN(newTime.getTime())) {
        return res.status(400).json({ error: 'Invalid date format' });
    }
    
    gameClock.setTime(newTime);
    res.json(gameClock.getState());
});

module.exports = router;
module.exports.setGameClock = setGameClock;
