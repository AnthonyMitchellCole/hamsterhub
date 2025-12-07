const express = require('express');
const router = express.Router();
const { readDB, writeDB, generateId, getTimestamp } = require('../utils/db');

const DB_FILE = 'budgets.json';
const TRANSACTIONS_FILE = 'transactions.json';

// Helper: Get period date range
function getPeriodRange(period, startDate) {
    const start = new Date(startDate);
    const now = new Date();
    let periodStart, periodEnd;
    
    if (period === 'weekly') {
        // Get current week's start (Sunday)
        periodStart = new Date(now);
        periodStart.setDate(now.getDate() - now.getDay());
        periodStart.setHours(0, 0, 0, 0);
        periodEnd = new Date(periodStart);
        periodEnd.setDate(periodEnd.getDate() + 7);
    } else if (period === 'monthly') {
        // Get current month's start
        periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
        periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (period === 'yearly') {
        // Get current year's start
        periodStart = new Date(now.getFullYear(), 0, 1);
        periodEnd = new Date(now.getFullYear(), 11, 31);
    }
    
    return { periodStart, periodEnd };
}

// Helper: Calculate spent amount for a budget
function calculateSpent(budget, transactions) {
    if (!budget.category) return 0;
    
    const { periodStart, periodEnd } = getPeriodRange(budget.period, budget.startDate);
    
    return transactions
        .filter(t => {
            const transDate = new Date(t.date);
            return t.type === 'expense' &&
                   t.category === budget.category &&
                   t.status === 'completed' &&
                   transDate >= periodStart &&
                   transDate <= periodEnd;
        })
        .reduce((sum, t) => sum + t.amount, 0);
}

// Helper: Calculate goal progress
function calculateGoalProgress(goal, transactions) {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    
    if (goal.type === 'income') {
        // Sum all completed income
        return transactions
            .filter(t => t.type === 'income' && t.status === 'completed')
            .reduce((sum, t) => sum + t.amount, 0);
    } else if (goal.type === 'savings') {
        // Net income (income - expenses)
        const income = transactions
            .filter(t => t.type === 'income' && t.status === 'completed')
            .reduce((sum, t) => sum + t.amount, 0);
        const expenses = transactions
            .filter(t => t.type === 'expense' && t.status === 'completed')
            .reduce((sum, t) => sum + t.amount, 0);
        return Math.max(0, income - expenses);
    } else if (goal.type === 'expense_reduction' && goal.category) {
        // Calculate how much under budget target we are
        const spent = transactions
            .filter(t => 
                t.type === 'expense' && 
                t.category === goal.category && 
                t.status === 'completed'
            )
            .reduce((sum, t) => sum + t.amount, 0);
        // Current amount = how much we've saved vs the target
        return Math.max(0, goal.targetAmount - spent);
    }
    
    return 0;
}

// ========================================
// BUDGET ENDPOINTS
// ========================================

// GET /api/budgets - Get all budgets with calculated spent amounts
router.get('/', (req, res) => {
    const data = readDB(DB_FILE);
    const transData = readDB(TRANSACTIONS_FILE);
    
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const transactions = transData?.transactions || [];
    
    const budgetsWithSpent = data.budgets.map(budget => {
        const spent = calculateSpent(budget, transactions);
        const percentUsed = budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0;
        const status = percentUsed >= 100 ? 'over' : 
                       percentUsed >= budget.alertThreshold ? 'warning' : 'on_track';
        
        return {
            ...budget,
            spent,
            percentUsed,
            remaining: Math.max(0, budget.amount - spent),
            status
        };
    });
    
    res.json(budgetsWithSpent);
});

// GET /api/budgets/:id - Get single budget with spending breakdown
router.get('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    const transData = readDB(TRANSACTIONS_FILE);
    
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const budget = data.budgets.find(b => b.id === req.params.id);
    if (!budget) {
        return res.status(404).json({ error: 'Budget not found' });
    }
    
    const transactions = transData?.transactions || [];
    const spent = calculateSpent(budget, transactions);
    const percentUsed = budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0;
    const status = percentUsed >= 100 ? 'over' : 
                   percentUsed >= budget.alertThreshold ? 'warning' : 'on_track';
    
    // Get transactions for this budget's category and period
    const { periodStart, periodEnd } = getPeriodRange(budget.period, budget.startDate);
    const budgetTransactions = budget.category ? 
        transactions.filter(t => {
            const transDate = new Date(t.date);
            return t.type === 'expense' &&
                   t.category === budget.category &&
                   t.status === 'completed' &&
                   transDate >= periodStart &&
                   transDate <= periodEnd;
        }) : [];
    
    res.json({
        ...budget,
        spent,
        percentUsed,
        remaining: Math.max(0, budget.amount - spent),
        status,
        transactions: budgetTransactions
    });
});

// POST /api/budgets - Create new budget
router.post('/', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const {
        name,
        type = 'category',
        category = null,
        amount,
        period = 'monthly',
        startDate,
        color = 'hsl(220, 70%, 55%)',
        alertThreshold = 80
    } = req.body;
    
    // Validation
    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Budget name is required' });
    }
    
    if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Valid amount is required' });
    }
    
    if (type === 'category' && !category) {
        return res.status(400).json({ error: 'Category is required for category-based budgets' });
    }
    
    const timestamp = getTimestamp();
    
    const newBudget = {
        id: generateId(),
        name: name.trim(),
        type,
        category,
        amount: parseFloat(amount),
        period,
        startDate: startDate || timestamp.split('T')[0],
        color,
        alertThreshold: Math.min(100, Math.max(50, parseInt(alertThreshold))),
        isActive: true,
        createdAt: timestamp
    };
    
    data.budgets.push(newBudget);
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save budget' });
    }
    
    res.status(201).json(newBudget);
});

// PUT /api/budgets/:id - Update budget
router.put('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const index = data.budgets.findIndex(b => b.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Budget not found' });
    }
    
    const { name, type, category, amount, period, startDate, color, alertThreshold, isActive } = req.body;
    const budget = data.budgets[index];
    
    // Update only provided fields
    if (name !== undefined) budget.name = name.trim();
    if (type !== undefined) budget.type = type;
    if (category !== undefined) budget.category = category;
    if (amount !== undefined) budget.amount = parseFloat(amount);
    if (period !== undefined) budget.period = period;
    if (startDate !== undefined) budget.startDate = startDate;
    if (color !== undefined) budget.color = color;
    if (alertThreshold !== undefined) budget.alertThreshold = Math.min(100, Math.max(50, parseInt(alertThreshold)));
    if (isActive !== undefined) budget.isActive = isActive;
    
    budget.updatedAt = getTimestamp();
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save budget' });
    }
    
    res.json(budget);
});

// DELETE /api/budgets/:id - Delete budget
router.delete('/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const index = data.budgets.findIndex(b => b.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Budget not found' });
    }
    
    const deleted = data.budgets.splice(index, 1)[0];
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save budgets data' });
    }
    
    res.json({ message: 'Budget deleted', budget: deleted });
});

// ========================================
// GOALS ENDPOINTS
// ========================================

// GET /api/budgets/goals - Get all financial goals with progress
router.get('/goals/all', (req, res) => {
    const data = readDB(DB_FILE);
    const transData = readDB(TRANSACTIONS_FILE);
    
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const transactions = transData?.transactions || [];
    
    const goalsWithProgress = data.goals.map(goal => {
        const currentAmount = calculateGoalProgress(goal, transactions);
        const percentComplete = goal.targetAmount > 0 ? 
            Math.min(100, Math.round((currentAmount / goal.targetAmount) * 100)) : 0;
        
        const deadline = new Date(goal.deadline);
        const now = new Date();
        const daysRemaining = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
        
        let status = 'on_track';
        if (percentComplete >= 100) {
            status = 'completed';
        } else if (daysRemaining < 0) {
            status = 'overdue';
        } else if (daysRemaining < 30 && percentComplete < 75) {
            status = 'at_risk';
        }
        
        return {
            ...goal,
            currentAmount,
            percentComplete,
            daysRemaining: Math.max(0, daysRemaining),
            status
        };
    });
    
    res.json(goalsWithProgress);
});

// GET /api/budgets/goals/:id - Get single goal
router.get('/goals/:id', (req, res) => {
    const data = readDB(DB_FILE);
    const transData = readDB(TRANSACTIONS_FILE);
    
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const goal = data.goals.find(g => g.id === req.params.id);
    if (!goal) {
        return res.status(404).json({ error: 'Goal not found' });
    }
    
    const transactions = transData?.transactions || [];
    const currentAmount = calculateGoalProgress(goal, transactions);
    const percentComplete = goal.targetAmount > 0 ? 
        Math.min(100, Math.round((currentAmount / goal.targetAmount) * 100)) : 0;
    
    const deadline = new Date(goal.deadline);
    const now = new Date();
    const daysRemaining = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
    
    res.json({
        ...goal,
        currentAmount,
        percentComplete,
        daysRemaining: Math.max(0, daysRemaining)
    });
});

// POST /api/budgets/goals - Create new goal
router.post('/goals', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const {
        name,
        targetAmount,
        deadline,
        type = 'income',
        category = null,
        color = 'hsl(150, 70%, 45%)'
    } = req.body;
    
    // Validation
    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Goal name is required' });
    }
    
    if (!targetAmount || targetAmount <= 0) {
        return res.status(400).json({ error: 'Valid target amount is required' });
    }
    
    if (!deadline) {
        return res.status(400).json({ error: 'Deadline is required' });
    }
    
    const validTypes = ['income', 'savings', 'expense_reduction'];
    if (!validTypes.includes(type)) {
        return res.status(400).json({ error: 'Invalid goal type' });
    }
    
    const timestamp = getTimestamp();
    
    const newGoal = {
        id: generateId(),
        name: name.trim(),
        targetAmount: parseFloat(targetAmount),
        currentAmount: 0, // Will be calculated dynamically
        deadline,
        type,
        category,
        color,
        isActive: true,
        createdAt: timestamp
    };
    
    data.goals.push(newGoal);
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save goal' });
    }
    
    res.status(201).json(newGoal);
});

// PUT /api/budgets/goals/:id - Update goal
router.put('/goals/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const index = data.goals.findIndex(g => g.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Goal not found' });
    }
    
    const { name, targetAmount, deadline, type, category, color, isActive } = req.body;
    const goal = data.goals[index];
    
    // Update only provided fields
    if (name !== undefined) goal.name = name.trim();
    if (targetAmount !== undefined) goal.targetAmount = parseFloat(targetAmount);
    if (deadline !== undefined) goal.deadline = deadline;
    if (type !== undefined) goal.type = type;
    if (category !== undefined) goal.category = category;
    if (color !== undefined) goal.color = color;
    if (isActive !== undefined) goal.isActive = isActive;
    
    goal.updatedAt = getTimestamp();
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save goal' });
    }
    
    res.json(goal);
});

// DELETE /api/budgets/goals/:id - Delete goal
router.delete('/goals/:id', (req, res) => {
    const data = readDB(DB_FILE);
    if (!data) {
        return res.status(500).json({ error: 'Failed to read budgets data' });
    }
    
    const index = data.goals.findIndex(g => g.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: 'Goal not found' });
    }
    
    const deleted = data.goals.splice(index, 1)[0];
    
    if (!writeDB(DB_FILE, data)) {
        return res.status(500).json({ error: 'Failed to save goals data' });
    }
    
    res.json({ message: 'Goal deleted', goal: deleted });
});

module.exports = router;
