const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId } = require('../utils/db');

const DB_FILE = 'team.json';

// GET /api/team - Get all team members
router.get('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read team data' });
    }
    res.json(data.members);
});

// GET /api/team/:id - Get single team member
router.get('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read team data' });
    }
    
    const member = data.members.find(m => m.id === req.params.id);
    if (!member) {
        return res.status(404).json({ error: 'Team member not found' });
    }
    res.json(member);
});

// POST /api/team - Add new team member
router.post('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read team data' });
    }
    
    const { name, role, email, status = 'offline', avatarColor, skills = [] } = req.body;
    
    if (!name || !role) {
        return res.status(400).json({ error: 'Name and role are required' });
    }
    
    // Generate avatar color if not provided
    const hue = Math.floor(Math.random() * 360);
    const defaultAvatarColor = `hsl(${hue}, 70%, 55%)`;
    
    const newMember = {
        id: generateId(),
        name,
        role,
        email: email || '',
        status,
        avatarColor: avatarColor || defaultAvatarColor,
        skills
    };
    
    data.members.push(newMember);
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save team data' });
    }
    
    res.status(201).json(newMember);
});

// PUT /api/team/:id - Update team member
router.put('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read team data' });
    }
    
    const index = data.members.findIndex(m => m.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Team member not found' });
    }
    
    const { name, role, email, status, avatarColor, skills } = req.body;
    
    // Update only provided fields
    if (name !== undefined) data.members[index].name = name;
    if (role !== undefined) data.members[index].role = role;
    if (email !== undefined) data.members[index].email = email;
    if (status !== undefined) data.members[index].status = status;
    if (avatarColor !== undefined) data.members[index].avatarColor = avatarColor;
    if (skills !== undefined) data.members[index].skills = skills;
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save team data' });
    }
    
    res.json(data.members[index]);
});

// DELETE /api/team/:id - Remove team member
router.delete('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read team data' });
    }
    
    const index = data.members.findIndex(m => m.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Team member not found' });
    }
    
    const deleted = data.members.splice(index, 1)[0];
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save team data' });
    }
    
    res.json({ message: 'Team member deleted', member: deleted });
});

module.exports = router;

