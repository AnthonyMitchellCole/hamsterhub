const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId, getTimestamp } = require('../utils/db');

const DB_FILE = 'transactions.json';
const CONTACTS_FILE = 'contacts.json';

// Helper to resolve contact info for a transaction
function resolveContactInfo(transaction) {
    const contactsData = readDB(CONTACTS_FILE);
    if (!contactsData) return transaction;
    
    const result = { ...transaction };
    
    // Resolve contactId to contact object
    if (transaction.contactId) {
        const contact = contactsData.contacts.find(c => c.id === transaction.contactId);
        if (contact) {
            result.contactInfo = {
                id: contact.id,
                name: contact.name,
                email: contact.email,
                type: contact.type,
                color: contact.color
            };
        }
    }
    
    // Handle legacy client field (string ID or object)
    if (transaction.client) {
        if (typeof transaction.client === 'string') {
            const contact = contactsData.contacts.find(c => c.id === transaction.client);
            if (contact) {
                result.contactInfo = {
                    id: contact.id,
                    name: contact.name,
                    email: contact.email,
                    type: contact.type,
                    color: contact.color
                };
            }
        } else if (typeof transaction.client === 'object' && transaction.client.name) {
            // Legacy inline client object - keep as is
            result.contactInfo = {
                name: transaction.client.name,
                email: transaction.client.email,
                type: 'client',
                color: 'hsl(220, 70%, 55%)'
            };
        }
    }
    
    return result;
}

// GET /api/transactions - Get all transactions (with optional filtering)
router.get('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read transactions data' });
    }
    
    let transactions = [...data.transactions];
    
    // Filter by type (income/expense)
    if (req.query.type) {
        transactions = transactions.filter(t => t.type === req.query.type);
    }
    
    // Filter by status
    if (req.query.status) {
        transactions = transactions.filter(t => t.status === req.query.status);
    }
    
    // Filter by category
    if (req.query.category) {
        transactions = transactions.filter(t => t.category === req.query.category);
    }
    
    // Filter by date range
    if (req.query.startDate) {
        const startDate = new Date(req.query.startDate);
        transactions = transactions.filter(t => new Date(t.date) >= startDate);
    }
    
    if (req.query.endDate) {
        const endDate = new Date(req.query.endDate);
        transactions = transactions.filter(t => new Date(t.date) <= endDate);
    }
    
    // Filter by assignee
    if (req.query.assignedTo) {
        transactions = transactions.filter(t => t.assignedTo === req.query.assignedTo);
    }
    
    // Filter by contact
    if (req.query.contactId) {
        transactions = transactions.filter(t => 
            t.contactId === req.query.contactId ||
            (t.client && typeof t.client === 'string' && t.client === req.query.contactId)
        );
    }
    
    // Sort by date (default: newest first)
    const sortBy = req.query.sortBy || 'date';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    
    transactions.sort((a, b) => {
        if (a[sortBy] < b[sortBy]) return -1 * sortOrder;
        if (a[sortBy] > b[sortBy]) return 1 * sortOrder;
        return 0;
    });
    
    // Resolve contact info for each transaction
    transactions = transactions.map(t => resolveContactInfo(t));
    
    res.json(transactions);
});

// GET /api/transactions/summary - Get revenue summary for dashboard
router.get('/summary', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read transactions data' });
    }
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Previous month
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    
    // Filter completed transactions only for revenue calculations
    const completedTransactions = data.transactions.filter(t => t.status === 'completed');
    
    // Calculate totals
    let totalIncome = 0;
    let totalExpenses = 0;
    let currentMonthIncome = 0;
    let currentMonthExpenses = 0;
    let prevMonthIncome = 0;
    let prevMonthExpenses = 0;
    
    completedTransactions.forEach(t => {
        const transDate = new Date(t.date);
        const transMonth = transDate.getMonth();
        const transYear = transDate.getFullYear();
        
        if (t.type === 'income') {
            totalIncome += t.amount;
            
            if (transMonth === currentMonth && transYear === currentYear) {
                currentMonthIncome += t.amount;
            }
            if (transMonth === prevMonth && transYear === prevYear) {
                prevMonthIncome += t.amount;
            }
        } else {
            totalExpenses += t.amount;
            
            if (transMonth === currentMonth && transYear === currentYear) {
                currentMonthExpenses += t.amount;
            }
            if (transMonth === prevMonth && transYear === prevYear) {
                prevMonthExpenses += t.amount;
            }
        }
    });
    
    // Calculate net revenue
    const totalRevenue = totalIncome - totalExpenses;
    const currentMonthRevenue = currentMonthIncome - currentMonthExpenses;
    const prevMonthRevenue = prevMonthIncome - prevMonthExpenses;
    
    // Calculate percentage change
    let revenueChange = 0;
    if (prevMonthRevenue !== 0) {
        revenueChange = Math.round(((currentMonthRevenue - prevMonthRevenue) / Math.abs(prevMonthRevenue)) * 100);
    } else if (currentMonthRevenue > 0) {
        revenueChange = 100;
    }
    
    // Count pending transactions
    const pendingCount = data.transactions.filter(t => t.status === 'pending').length;
    const pendingAmount = data.transactions
        .filter(t => t.status === 'pending')
        .reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0);
    
    res.json({
        totalRevenue,
        totalIncome,
        totalExpenses,
        currentMonthIncome,
        currentMonthExpenses,
        currentMonthRevenue,
        prevMonthRevenue,
        revenueChange,
        pendingCount,
        pendingAmount,
        transactionCount: data.transactions.length
    });
});

// GET /api/transactions/:id - Get single transaction
router.get('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read transactions data' });
    }
    
    const transaction = data.transactions.find(t => t.id === req.params.id);
    if (!transaction) {
        return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json(resolveContactInfo(transaction));
});

// POST /api/transactions - Create new transaction
router.post('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read transactions data' });
    }
    
    const {
        type,
        category,
        amount,
        description,
        reference = null,
        date,
        status = 'completed',
        assignedTo = null,
        client = null,
        contactId = null,
        tags = []
    } = req.body;
    
    // Validation
    if (!type || !['income', 'expense'].includes(type)) {
        return res.status(400).json({ error: 'Valid type (income/expense) is required' });
    }
    
    if (!category) {
        return res.status(400).json({ error: 'Category is required' });
    }
    
    if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Valid amount is required' });
    }
    
    if (!description) {
        return res.status(400).json({ error: 'Description is required' });
    }
    
    const timestamp = getTimestamp();
    
    const newTransaction = {
        id: generateId(),
        type,
        category,
        amount: parseFloat(amount),
        description,
        reference,
        date: date || timestamp.split('T')[0],
        status,
        assignedTo,
        client,
        contactId,
        tags,
        createdAt: timestamp,
        updatedAt: timestamp
    };
    
    data.transactions.push(newTransaction);
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save transaction' });
    }
    
    res.status(201).json(resolveContactInfo(newTransaction));
});

// PUT /api/transactions/:id - Update transaction
router.put('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read transactions data' });
    }
    
    const index = data.transactions.findIndex(t => t.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Transaction not found' });
    }
    
    const {
        type,
        category,
        amount,
        description,
        reference,
        date,
        status,
        assignedTo,
        client,
        contactId,
        tags
    } = req.body;
    
    const transaction = data.transactions[index];
    
    // Update only provided fields
    if (type !== undefined) transaction.type = type;
    if (category !== undefined) transaction.category = category;
    if (amount !== undefined) transaction.amount = parseFloat(amount);
    if (description !== undefined) transaction.description = description;
    if (reference !== undefined) transaction.reference = reference;
    if (date !== undefined) transaction.date = date;
    if (status !== undefined) transaction.status = status;
    if (assignedTo !== undefined) transaction.assignedTo = assignedTo;
    if (client !== undefined) transaction.client = client;
    if (contactId !== undefined) transaction.contactId = contactId;
    if (tags !== undefined) transaction.tags = tags;
    
    transaction.updatedAt = getTimestamp();
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save transaction' });
    }
    
    res.json(resolveContactInfo(transaction));
});

// DELETE /api/transactions/:id - Delete transaction
router.delete('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read transactions data' });
    }
    
    const index = data.transactions.findIndex(t => t.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Transaction not found' });
    }
    
    const deleted = data.transactions.splice(index, 1)[0];
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save transactions data' });
    }
    
    res.json({ message: 'Transaction deleted', transaction: deleted });
});

module.exports = router;

