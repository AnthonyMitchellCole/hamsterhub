const express = require('express');
const cors = require('cors');
const path = require('path');

// Import routes
const teamRoutes = require('./routes/team');
const tasksRoutes = require('./routes/tasks');
const activitiesRoutes = require('./routes/activities');
const statsRoutes = require('./routes/stats');
const userRoutes = require('./routes/user');
const transactionsRoutes = require('./routes/transactions');
const notificationsRoutes = require('./routes/notifications');

const app = express();
const PORT = process.env.PORT || 3000;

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

// Serve the main HTML file for the root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'app.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🐹 HamsterHub server running at http://localhost:${PORT}`);
});

