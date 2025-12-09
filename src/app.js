// Load environment variables first
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');
const { readDB, writeDB } = require('./utils/db');

// Import routes
const teamRoutes = require('./routes/team');
const tasksRoutes = require('./routes/tasks');
const activitiesRoutes = require('./routes/activities');
const statsRoutes = require('./routes/stats');
const userRoutes = require('./routes/user');
const transactionsRoutes = require('./routes/transactions');
const notificationsRoutes = require('./routes/notifications');
const gametimeRoutes = require('./routes/gametime');
const exportRoutes = require('./routes/export');
const budgetsRoutes = require('./routes/budgets');
const aiRoutes = require('./routes/ai');
const contactsRoutes = require('./routes/contacts');

const app = express();
const PORT = process.env.PORT || 3000;

// Create HTTP server and Socket.IO instance
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST', 'PUT', 'DELETE']
    }
});

// ========================================
// GameClock Class - Server-side time management
// ========================================
class GameClock {
    constructor(io) {
        this.io = io;
        this.virtualTime = new Date('2025-01-01T09:00:00');
        this.isRunning = false;
        this.speedMultiplier = 1; // 1x, 2x, or 3x speed
        this.tickInterval = null;
        this.saveInterval = null;
        this.loadState();
    }

    // Load state from database
    loadState() {
        const data = readDB('gametime.json');
        if (data) {
            this.virtualTime = new Date(data.virtualTime);
            this.isRunning = false; // Always start paused on server restart
            this.speedMultiplier = 1; // Always reset to 1x on server restart
            console.log(`🕐 Game clock loaded: ${this.virtualTime.toISOString()} (paused, 1x)`);
        }
    }

    // Save state to database
    saveState() {
        const data = {
            virtualTime: this.virtualTime.toISOString(),
            isRunning: this.isRunning,
            speedMultiplier: this.speedMultiplier,
            lastUpdated: new Date().toISOString()
        };
        writeDB('gametime.json', data);
    }

    // Tick - advance time by speedMultiplier virtual minutes (called every real second)
    tick() {
        this.virtualTime.setMinutes(this.virtualTime.getMinutes() + this.speedMultiplier);
        this.broadcast();
    }

    // Start the clock
    play() {
        if (this.isRunning) return;
        this.isRunning = true;
        // Tick every real second = speedMultiplier virtual minutes
        this.tickInterval = setInterval(() => this.tick(), 1000);
        // Save state every 5 seconds
        this.saveInterval = setInterval(() => this.saveState(), 5000);
        this.broadcast();
        console.log(`🕐 Game clock started at ${this.speedMultiplier}x speed`);
    }

    // Pause the clock
    pause() {
        if (!this.isRunning) return;
        this.isRunning = false;
        this.speedMultiplier = 1; // Reset to 1x when paused
        clearInterval(this.tickInterval);
        clearInterval(this.saveInterval);
        this.tickInterval = null;
        this.saveInterval = null;
        this.saveState();
        this.broadcast();
        console.log('🕐 Game clock paused (speed reset to 1x)');
    }

    // Set speed multiplier (1, 2, 3, or 10)
    setSpeed(multiplier) {
        const validSpeeds = [1, 2, 3, 10];
        const speed = Math.floor(multiplier);
        this.speedMultiplier = validSpeeds.includes(speed) ? speed : 1;
        this.saveState();
        this.broadcast();
        console.log(`🕐 Game clock speed set to ${this.speedMultiplier}x`);
    }

    // Set a specific time
    setTime(newTime) {
        this.virtualTime = new Date(newTime);
        this.saveState();
        this.broadcast();
        console.log(`🕐 Game clock set to: ${this.virtualTime.toISOString()}`);
    }

    // Broadcast current state to all connected clients
    broadcast() {
        this.io.emit('time-update', this.getState());
    }

    // Get current state
    getState() {
        return {
            virtualTime: this.virtualTime.toISOString(),
            isRunning: this.isRunning,
            speedMultiplier: this.speedMultiplier
        };
    }
}

// Create the game clock instance
const gameClock = new GameClock(io);

// Set the game clock in the routes modules
gametimeRoutes.setGameClock(gameClock);
activitiesRoutes.setGameClock(gameClock);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/team', teamRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/activities', activitiesRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/user', userRoutes);
app.use('/api/transactions', transactionsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/gametime', gametimeRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/budgets', budgetsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/contacts', contactsRoutes);

// Serve the main HTML file for the root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'app.html'));
});

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log('🔌 Client connected:', socket.id);
    
    // Send current time state to newly connected client
    socket.emit('time-update', gameClock.getState());
    
    // Handle play request from client
    socket.on('play', () => {
        gameClock.play();
    });
    
    // Handle pause request from client
    socket.on('pause', () => {
        gameClock.pause();
    });
    
    // Handle speed change request from client
    socket.on('set-speed', (multiplier) => {
        gameClock.setSpeed(multiplier);
    });
    
    // Handle disconnect
    socket.on('disconnect', () => {
        console.log('🔌 Client disconnected:', socket.id);
    });
});

// Start server (use server.listen instead of app.listen for Socket.IO)
server.listen(PORT, () => {
    console.log(`🐹 HamsterHub server running at http://localhost:${PORT}`);
    console.log(`🕐 Game time: ${gameClock.virtualTime.toISOString()} (${gameClock.isRunning ? 'running' : 'paused'})`);
});
