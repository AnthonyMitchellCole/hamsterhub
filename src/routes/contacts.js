const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId, getTimestamp } = require('../utils/db');

const DB_FILE = 'contacts.json';
const TRANSACTIONS_FILE = 'transactions.json';

// GET /api/contacts - Get all contacts (with optional filtering)
router.get('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read contacts data' });
    }
    
    let contacts = [...data.contacts];
    
    // Filter by type (client/vendor)
    if (req.query.type) {
        contacts = contacts.filter(c => c.type === req.query.type);
    }
    
    // Filter by status (active/inactive)
    if (req.query.status) {
        contacts = contacts.filter(c => c.status === req.query.status);
    }
    
    // Search by name or email
    if (req.query.search) {
        const searchLower = req.query.search.toLowerCase();
        contacts = contacts.filter(c => 
            c.name.toLowerCase().includes(searchLower) ||
            (c.email && c.email.toLowerCase().includes(searchLower)) ||
            (c.company && c.company.toLowerCase().includes(searchLower))
        );
    }
    
    // Sort by name (default) or createdAt
    const sortBy = req.query.sortBy || 'name';
    const sortOrder = req.query.sortOrder === 'desc' ? -1 : 1;
    
    contacts.sort((a, b) => {
        if (a[sortBy] < b[sortBy]) return -1 * sortOrder;
        if (a[sortBy] > b[sortBy]) return 1 * sortOrder;
        return 0;
    });
    
    // Enrich with transaction stats
    const transData = readDB(TRANSACTIONS_FILE);
    if (transData) {
        contacts = contacts.map(contact => {
            const linkedTransactions = transData.transactions.filter(t => 
                t.contactId === contact.id || 
                (t.client && typeof t.client === 'string' && t.client === contact.id) ||
                (t.vendor && t.vendor === contact.id)
            );
            
            const totalAmount = linkedTransactions.reduce((sum, t) => {
                return sum + (t.status === 'completed' ? t.amount : 0);
            }, 0);
            
            return {
                ...contact,
                transactionCount: linkedTransactions.length,
                totalAmount
            };
        });
    }
    
    res.json(contacts);
});

// GET /api/contacts/summary - Get contact statistics
router.get('/summary', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read contacts data' });
    }
    
    const total = data.contacts.length;
    const clients = data.contacts.filter(c => c.type === 'client').length;
    const vendors = data.contacts.filter(c => c.type === 'vendor').length;
    const active = data.contacts.filter(c => c.status === 'active').length;
    const inactive = data.contacts.filter(c => c.status === 'inactive').length;
    
    res.json({
        total,
        clients,
        vendors,
        active,
        inactive
    });
});

// GET /api/contacts/:id - Get single contact with transaction history
router.get('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read contacts data' });
    }
    
    const contact = data.contacts.find(c => c.id === req.params.id);
    if (!contact) {
        return res.status(404).json({ error: 'Contact not found' });
    }
    
    // Get linked transactions
    const transData = readDB(TRANSACTIONS_FILE);
    let transactions = [];
    let totalAmount = 0;
    
    if (transData) {
        transactions = transData.transactions.filter(t => 
            t.contactId === contact.id || 
            (t.client && typeof t.client === 'string' && t.client === contact.id) ||
            (t.vendor && t.vendor === contact.id)
        );
        
        // Sort by date (newest first)
        transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        totalAmount = transactions.reduce((sum, t) => {
            return sum + (t.status === 'completed' ? t.amount : 0);
        }, 0);
    }
    
    res.json({
        ...contact,
        transactions,
        transactionCount: transactions.length,
        totalAmount
    });
});

// GET /api/contacts/:id/transactions - Get all transactions for a contact
router.get('/:id/transactions', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read contacts data' });
    }
    
    const contact = data.contacts.find(c => c.id === req.params.id);
    if (!contact) {
        return res.status(404).json({ error: 'Contact not found' });
    }
    
    const transData = readDB(TRANSACTIONS_FILE);
    if (!transData) {
        return res.json([]);
    }
    
    let transactions = transData.transactions.filter(t => 
        t.contactId === contact.id || 
        (t.client && typeof t.client === 'string' && t.client === contact.id) ||
        (t.vendor && t.vendor === contact.id)
    );
    
    // Sort by date (newest first)
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    res.json(transactions);
});

// POST /api/contacts - Create new contact
router.post('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read contacts data' });
    }
    
    const {
        type,
        name,
        email,
        phone = null,
        company = null,
        role = null,
        address = null,
        website = null,
        notes = null,
        tags = [],
        color,
        status = 'active'
    } = req.body;
    
    // Validation
    if (!type || !['client', 'vendor'].includes(type)) {
        return res.status(400).json({ error: 'Valid type (client/vendor) is required' });
    }
    
    if (!name || name.trim() === '') {
        return res.status(400).json({ error: 'Name is required' });
    }
    
    const timestamp = getTimestamp();
    
    // Generate color if not provided
    const hue = Math.floor(Math.random() * 360);
    const defaultColor = `hsl(${hue}, 70%, 55%)`;
    
    const newContact = {
        id: generateId(),
        type,
        name: name.trim(),
        email: email ? email.trim() : null,
        phone,
        company,
        role,
        address,
        website,
        notes,
        tags,
        color: color || defaultColor,
        status,
        createdAt: timestamp,
        updatedAt: timestamp
    };
    
    data.contacts.push(newContact);
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save contact' });
    }
    
    res.status(201).json(newContact);
});

// PUT /api/contacts/:id - Update contact
router.put('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read contacts data' });
    }
    
    const index = data.contacts.findIndex(c => c.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Contact not found' });
    }
    
    const {
        type,
        name,
        email,
        phone,
        company,
        role,
        address,
        website,
        notes,
        tags,
        color,
        status
    } = req.body;
    
    const contact = data.contacts[index];
    
    // Update only provided fields
    if (type !== undefined) contact.type = type;
    if (name !== undefined) contact.name = name.trim();
    if (email !== undefined) contact.email = email ? email.trim() : null;
    if (phone !== undefined) contact.phone = phone;
    if (company !== undefined) contact.company = company;
    if (role !== undefined) contact.role = role;
    if (address !== undefined) contact.address = address;
    if (website !== undefined) contact.website = website;
    if (notes !== undefined) contact.notes = notes;
    if (tags !== undefined) contact.tags = tags;
    if (color !== undefined) contact.color = color;
    if (status !== undefined) contact.status = status;
    
    contact.updatedAt = getTimestamp();
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save contact' });
    }
    
    res.json(contact);
});

// DELETE /api/contacts/:id - Delete contact
router.delete('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read contacts data' });
    }
    
    const index = data.contacts.findIndex(c => c.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Contact not found' });
    }
    
    // Check for linked transactions
    const transData = readDB(TRANSACTIONS_FILE);
    if (transData) {
        const linkedTransactions = transData.transactions.filter(t => 
            t.contactId === req.params.id || 
            (t.client && typeof t.client === 'string' && t.client === req.params.id) ||
            (t.vendor && t.vendor === req.params.id)
        );
        
        if (linkedTransactions.length > 0) {
            return res.status(400).json({ 
                error: `Cannot delete contact with ${linkedTransactions.length} linked transaction(s). Remove or reassign transactions first.`
            });
        }
    }
    
    const deleted = data.contacts.splice(index, 1)[0];
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save contacts data' });
    }
    
    res.json({ message: 'Contact deleted', contact: deleted });
});

module.exports = router;

