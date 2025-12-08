const express = require('express');
const router = express.Router();
const { generateTeamMember } = require('../utils/ai');

/**
 * POST /api/ai/generate-member
 * Generate a random team member using AI
 * 
 * Response:
 * - Success: { success: true, data: {...memberData}, attempts: number }
 * - Error: { success: false, error: string, attempts: number }
 */
router.post('/generate-member', async (req, res) => {
    console.log('🤖 AI Generate Member request received');
    
    try {
        const result = await generateTeamMember();
        
        if (result.success) {
            console.log(`✅ Member generated successfully in ${result.attempts} attempt(s)`);
            res.json({
                success: true,
                data: result.data,
                attempts: result.attempts
            });
        } else {
            console.log(`❌ Failed to generate member: ${result.error}`);
            res.status(500).json({
                success: false,
                error: result.error,
                attempts: result.attempts
            });
        }
    } catch (error) {
        console.error('❌ Unexpected error in AI generation:', error);
        res.status(500).json({
            success: false,
            error: 'An unexpected error occurred during AI generation.',
            attempts: 0
        });
    }
});

/**
 * GET /api/ai/status
 * Check if AI is configured and available
 */
router.get('/status', (req, res) => {
    const hasApiKey = !!process.env.XAI_API_KEY;
    const model = process.env.XAI_MODEL || 'grok-3-mini-fast';
    
    res.json({
        configured: hasApiKey,
        model: hasApiKey ? model : null,
        message: hasApiKey 
            ? 'AI is configured and ready' 
            : 'XAI_API_KEY is not configured. Please add it to your .env file.'
    });
});

module.exports = router;
