/**
 * AI Service - xAI Grok API Integration
 * Handles AI-powered team member generation with retry logic
 */

const XAI_API_URL = 'https://api.x.ai/v1/chat/completions';

// System prompt that provides context and schema for member generation
const SYSTEM_PROMPT = `You are an AI assistant for HamsterHub, a playful business management application where all team members are hamsters with creative names and personalities.

Your task is to generate a unique, creative hamster team member. Be imaginative with names (puns, food-related, cute names) and create a believable professional profile.

AVAILABLE OPTIONS:
- Roles: Project Manager, Senior Developer, Junior Developer, UX Designer, UI Designer, Marketing Lead, Data Analyst, Support Specialist, Finance Manager, QA Engineer, DevOps Engineer, Product Manager, Content Writer, HR Specialist, Sales Representative
- Skills: Leadership, Communication, Problem Solving, Coding, Design, Marketing, Analytics, Customer Service, Creativity, Testing, Project Management, Teamwork, Organization, Writing, Research, Data Analysis, UX Design, Budgeting, Negotiation, Presentation, JavaScript, Python, React, Node.js, CSS, SQL, Agile, Scrum
- Status options: online, busy, offline
- Avatar colors (pick ONE from these HSL values): hsl(280, 60%, 55%), hsl(220, 70%, 55%), hsl(150, 70%, 45%), hsl(30, 90%, 55%), hsl(0, 80%, 60%), hsl(180, 60%, 45%), hsl(45, 90%, 50%), hsl(330, 70%, 55%)

YOU MUST RESPOND WITH ONLY VALID JSON in this exact format (no markdown, no explanation, just the JSON object):
{
    "name": "Creative Hamster Name",
    "role": "Job Title",
    "email": "firstname@hamsterhub.com",
    "status": "online",
    "avatarColor": "hsl(280, 60%, 55%)",
    "skills": [
        { "name": "Skill Name", "level": 85 },
        { "name": "Another Skill", "level": 72 }
    ]
}

REQUIREMENTS:
- name: Creative hamster-themed name (2-3 words)
- role: Professional job title from the list above
- email: lowercase firstname only @hamsterhub.com
- status: must be exactly "online", "busy", or "offline"
- avatarColor: must be one of the exact HSL values listed above
- skills: array of 2-6 skill objects with this probability distribution:
  * 2 skills: 35% chance (most common - junior/focused employees)
  * 3 skills: 30% chance (common - typical employees)
  * 4 skills: 20% chance (experienced employees)
  * 5 skills: 10% chance (senior employees)
  * 6 skills: 5% chance (rare - highly versatile experts)
  Pick a number based on these odds to create variety. Match skill count to the role's seniority.
- Each skill level must be a number between 50 and 100

RESPOND WITH ONLY THE JSON OBJECT. NO OTHER TEXT.`;

// System prompt for contact generation
const CONTACT_SYSTEM_PROMPT = `You are an AI assistant for HamsterHub, a playful business management application.

Your task is to generate a unique, creative business contact (client or vendor) with realistic company and personal details.

AVAILABLE OPTIONS:
- Type: client (company that pays us) or vendor (company we pay)
- Client roles: Enterprise Account, Startup Partner, Development Client, Consulting Client, Maintenance Contract, Analytics Client, Enterprise License
- Vendor roles: Infrastructure Provider, Office Supplier, Marketing Agency, Software Licenses, Consulting Services, Equipment Vendor
- Tags (clients): enterprise, priority, vip, startup, consulting, development, maintenance, annual, monthly, recurring
- Tags (vendors): infrastructure, recurring, software, marketing, supplies, office, licenses
- Status: active, inactive
- Colors (pick ONE): hsl(280, 60%, 55%), hsl(220, 70%, 55%), hsl(150, 70%, 45%), hsl(30, 90%, 55%), hsl(0, 80%, 60%), hsl(180, 60%, 45%), hsl(45, 90%, 50%), hsl(330, 70%, 55%)

YOU MUST RESPOND WITH ONLY VALID JSON in this exact format:
{
    "type": "client",
    "name": "Company Name",
    "email": "contact@company.com",
    "phone": "+1-555-XXX-XXXX",
    "company": "Company Full Name",
    "role": "Enterprise Account",
    "address": {
        "street": "123 Business St",
        "city": "City Name",
        "state": "ST",
        "zip": "12345",
        "country": "USA"
    },
    "website": "https://company.com",
    "notes": "Brief internal note about this contact",
    "tags": ["enterprise", "priority"],
    "color": "hsl(220, 70%, 55%)",
    "status": "active"
}

REQUIREMENTS:
- type: must be exactly "client" or "vendor"
- name: Creative, realistic company name
- email: Valid email format for the company
- phone: US phone format +1-555-XXX-XXXX
- company: Full company name (can match name)
- role: Appropriate role based on type
- address: Realistic US address (all fields required)
- website: Valid https URL matching company
- notes: 1-2 sentences about the relationship
- tags: 1-4 relevant tags from the list above
- color: One exact HSL value from the list
- status: "active" or "inactive" (prefer "active")

RESPOND WITH ONLY THE JSON OBJECT. NO OTHER TEXT.`;

/**
 * Validate that the generated member data has all required fields with correct types
 * @param {object} data - The parsed JSON data
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateMemberJSON(data) {
    const errors = [];
    
    // Check if data is an object
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { valid: false, errors: ['Response must be a JSON object'] };
    }
    
    // Required string fields
    const requiredStrings = ['name', 'role', 'email', 'status', 'avatarColor'];
    for (const field of requiredStrings) {
        if (typeof data[field] !== 'string' || !data[field].trim()) {
            errors.push(`Missing or invalid field: "${field}" must be a non-empty string`);
        }
    }
    
    // Validate status enum
    const validStatuses = ['online', 'busy', 'offline'];
    if (data.status && !validStatuses.includes(data.status)) {
        errors.push(`Invalid status: "${data.status}". Must be one of: ${validStatuses.join(', ')}`);
    }
    
    // Validate email format
    if (data.email && !data.email.match(/^[a-z]+@hamsterhub\.com$/i)) {
        errors.push(`Invalid email format: "${data.email}". Must be firstname@hamsterhub.com`);
    }
    
    // Validate avatarColor is HSL format
    if (data.avatarColor && !data.avatarColor.match(/^hsl\(\d+,\s*\d+%,\s*\d+%\)$/)) {
        errors.push(`Invalid avatarColor: "${data.avatarColor}". Must be HSL format like hsl(280, 60%, 55%)`);
    }
    
    // Validate skills array
    if (!Array.isArray(data.skills)) {
        errors.push('Missing or invalid field: "skills" must be an array');
    } else if (data.skills.length < 2 || data.skills.length > 6) {
        errors.push(`Skills array must have 2-6 items, got ${data.skills.length}`);
    } else {
        // Validate each skill
        data.skills.forEach((skill, index) => {
            if (!skill || typeof skill !== 'object') {
                errors.push(`Skill at index ${index} must be an object`);
            } else {
                if (typeof skill.name !== 'string' || !skill.name.trim()) {
                    errors.push(`Skill at index ${index}: "name" must be a non-empty string`);
                }
                if (typeof skill.level !== 'number' || skill.level < 0 || skill.level > 100) {
                    errors.push(`Skill at index ${index}: "level" must be a number between 0 and 100`);
                }
            }
        });
    }
    
    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Validate that the generated contact data has all required fields with correct types
 * @param {object} data - The parsed JSON data
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateContactJSON(data) {
    const errors = [];
    
    // Check if data is an object
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { valid: false, errors: ['Response must be a JSON object'] };
    }
    
    // Required string fields
    const requiredStrings = ['type', 'name', 'email', 'company', 'role', 'color', 'status'];
    for (const field of requiredStrings) {
        if (typeof data[field] !== 'string' || !data[field].trim()) {
            errors.push(`Missing or invalid: "${field}" must be a non-empty string`);
        }
    }
    
    // Validate type enum
    if (data.type && !['client', 'vendor'].includes(data.type)) {
        errors.push(`Invalid type: "${data.type}". Must be "client" or "vendor"`);
    }
    
    // Validate status enum
    if (data.status && !['active', 'inactive'].includes(data.status)) {
        errors.push(`Invalid status: "${data.status}". Must be "active" or "inactive"`);
    }
    
    // Validate email format
    if (data.email && !data.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
        errors.push(`Invalid email format: "${data.email}"`);
    }
    
    // Validate color is HSL format
    if (data.color && !data.color.match(/^hsl\(\d+,\s*\d+%,\s*\d+%\)$/)) {
        errors.push(`Invalid color: "${data.color}". Must be HSL format`);
    }
    
    // Validate tags array
    if (!Array.isArray(data.tags)) {
        errors.push('"tags" must be an array');
    } else if (data.tags.length > 8) {
        errors.push('Tags array must have 1-8 items');
    }
    
    // Validate address object
    if (data.address && typeof data.address === 'object') {
        const addressFields = ['street', 'city', 'state', 'zip', 'country'];
        for (const field of addressFields) {
            if (data.address[field] && typeof data.address[field] !== 'string') {
                errors.push(`Address "${field}" must be a string`);
            }
        }
    }
    
    return { valid: errors.length === 0, errors };
}

/**
 * Extract JSON from AI response (handles markdown code blocks)
 * @param {string} content - The AI response content
 * @returns {object|null}
 */
function extractJSON(content) {
    if (!content) return null;
    
    // Try to parse directly first
    try {
        return JSON.parse(content.trim());
    } catch (e) {
        // Not direct JSON, try to extract from markdown
    }
    
    // Try to extract from markdown code block
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
        try {
            return JSON.parse(jsonMatch[1].trim());
        } catch (e) {
            // Failed to parse extracted content
        }
    }
    
    // Try to find JSON object in the response
    const objectMatch = content.match(/\{[\s\S]*\}/);
    if (objectMatch) {
        try {
            return JSON.parse(objectMatch[0]);
        } catch (e) {
            // Failed to parse matched object
        }
    }
    
    return null;
}

/**
 * Create a new conversation thread
 * @returns {Array} Empty message array
 */
function createThread() {
    return [
        { role: 'system', content: SYSTEM_PROMPT }
    ];
}

/**
 * Send a message to the xAI API and get a response
 * @param {Array} thread - Message history
 * @param {string} userMessage - User message to send
 * @returns {Promise<{success: boolean, content?: string, error?: string}>}
 */
async function sendMessage(thread, userMessage) {
    const apiKey = process.env.XAI_API_KEY;
    const model = process.env.XAI_MODEL || 'grok-3-mini-fast';
    
    if (!apiKey) {
        return { success: false, error: 'XAI_API_KEY environment variable is not set' };
    }
    
    // Add user message to thread
    thread.push({ role: 'user', content: userMessage });
    
    try {
        const response = await fetch(XAI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model,
                messages: thread,
                temperature: 0.9,
                max_tokens: 1000
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            return { 
                success: false, 
                error: `API error (${response.status}): ${errorData.error?.message || response.statusText}` 
            };
        }
        
        const data = await response.json();
        const assistantMessage = data.choices?.[0]?.message?.content;
        
        if (!assistantMessage) {
            return { success: false, error: 'No response content from API' };
        }
        
        // Add assistant response to thread for follow-up
        thread.push({ role: 'assistant', content: assistantMessage });
        
        return { success: true, content: assistantMessage };
    } catch (error) {
        return { success: false, error: `Network error: ${error.message}` };
    }
}

/**
 * Generate a random team member using AI with retry logic
 * - 3 attempts per thread (with correction requests)
 * - 2 fresh thread attempts before final error
 * @returns {Promise<{success: boolean, data?: object, error?: string, attempts: number}>}
 */
async function generateTeamMember() {
    const MAX_THREAD_ATTEMPTS = 2;
    const MAX_ATTEMPTS_PER_THREAD = 3;
    let totalAttempts = 0;
    
    for (let threadNum = 1; threadNum <= MAX_THREAD_ATTEMPTS; threadNum++) {
        console.log(`🤖 Starting AI generation thread ${threadNum}/${MAX_THREAD_ATTEMPTS}`);
        
        // Create fresh thread
        const thread = createThread();
        
        for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_THREAD; attempt++) {
            totalAttempts++;
            console.log(`   Attempt ${attempt}/${MAX_ATTEMPTS_PER_THREAD} (total: ${totalAttempts})`);
            
            // Determine the message to send
            let message;
            if (attempt === 1) {
                message = 'Generate a unique, creative hamster team member for HamsterHub. Remember to respond with ONLY the JSON object, no other text.';
            } else {
                // This is a retry within the same thread - the previous message is the correction request
                // Just continue with the thread (correction was already added)
            }
            
            // Send message (only for first attempt or if we have a correction)
            if (attempt === 1) {
                const result = await sendMessage(thread, message);
                
                if (!result.success) {
                    console.log(`   ❌ API error: ${result.error}`);
                    // If API error, try next thread
                    break;
                }
                
                // Try to parse and validate
                const parsed = extractJSON(result.content);
                
                if (!parsed) {
                    console.log(`   ❌ Failed to parse JSON from response`);
                    // Add correction request for next attempt
                    if (attempt < MAX_ATTEMPTS_PER_THREAD) {
                        thread.push({
                            role: 'user',
                            content: 'Your response was not valid JSON. Please respond with ONLY a valid JSON object, no markdown code blocks, no explanation - just the raw JSON object starting with { and ending with }.'
                        });
                    }
                    continue;
                }
                
                const validation = validateMemberJSON(parsed);
                
                if (validation.valid) {
                    console.log(`   ✅ Valid member generated!`);
                    return { success: true, data: parsed, attempts: totalAttempts };
                }
                
                console.log(`   ❌ Validation errors: ${validation.errors.join(', ')}`);
                
                // Add correction request for next attempt
                if (attempt < MAX_ATTEMPTS_PER_THREAD) {
                    thread.push({
                        role: 'user',
                        content: `Your JSON response has the following issues:\n${validation.errors.map(e => `- ${e}`).join('\n')}\n\nPlease fix these issues and respond with ONLY the corrected JSON object.`
                    });
                }
            } else {
                // For retry attempts (2 and 3), the correction message was already added
                const result = await sendMessage(thread, thread[thread.length - 1].content);
                // Remove the duplicate user message that sendMessage added
                thread.pop();
                thread.pop();
                thread.push({ role: 'user', content: thread[thread.length - 1].content });
                
                // Actually, let's restructure this - sendMessage adds the user message
                // So we should not add the correction message beforehand
            }
        }
        
        // If we get here, all attempts in this thread failed
        console.log(`   Thread ${threadNum} exhausted, ${threadNum < MAX_THREAD_ATTEMPTS ? 'trying fresh thread...' : 'giving up.'}`);
    }
    
    return { 
        success: false, 
        error: 'Failed to generate valid team member after multiple attempts. Please try again.',
        attempts: totalAttempts 
    };
}

/**
 * Simplified and corrected generateTeamMember function
 */
async function generateTeamMemberV2() {
    const MAX_THREAD_ATTEMPTS = 2;
    const MAX_ATTEMPTS_PER_THREAD = 3;
    let totalAttempts = 0;
    
    for (let threadNum = 1; threadNum <= MAX_THREAD_ATTEMPTS; threadNum++) {
        console.log(`🤖 Starting AI generation thread ${threadNum}/${MAX_THREAD_ATTEMPTS}`);
        
        // Create fresh thread
        const thread = createThread();
        let lastError = null;
        
        for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_THREAD; attempt++) {
            totalAttempts++;
            console.log(`   Attempt ${attempt}/${MAX_ATTEMPTS_PER_THREAD} (total: ${totalAttempts})`);
            
            // Determine the message to send
            let message;
            if (attempt === 1) {
                message = 'Generate a unique, creative hamster team member for HamsterHub. Remember to respond with ONLY the JSON object, no other text.';
            } else {
                // Correction message based on last error
                message = lastError;
            }
            
            const result = await sendMessage(thread, message);
            
            if (!result.success) {
                console.log(`   ❌ API error: ${result.error}`);
                lastError = `API error occurred. Please try again and respond with ONLY a valid JSON object.`;
                continue;
            }
            
            // Try to parse and validate
            const parsed = extractJSON(result.content);
            
            if (!parsed) {
                console.log(`   ❌ Failed to parse JSON from response`);
                lastError = 'Your response was not valid JSON. Please respond with ONLY a valid JSON object, no markdown code blocks, no explanation - just the raw JSON object starting with { and ending with }.';
                continue;
            }
            
            const validation = validateMemberJSON(parsed);
            
            if (validation.valid) {
                console.log(`   ✅ Valid member generated!`);
                return { success: true, data: parsed, attempts: totalAttempts };
            }
            
            console.log(`   ❌ Validation errors: ${validation.errors.join(', ')}`);
            lastError = `Your JSON response has the following issues:\n${validation.errors.map(e => `- ${e}`).join('\n')}\n\nPlease fix these issues and respond with ONLY the corrected JSON object.`;
        }
        
        console.log(`   Thread ${threadNum} exhausted, ${threadNum < MAX_THREAD_ATTEMPTS ? 'trying fresh thread...' : 'giving up.'}`);
    }
    
    return { 
        success: false, 
        error: 'Failed to generate valid team member after multiple attempts. Please try again.',
        attempts: totalAttempts 
    };
}

/**
 * Generate a random business contact using AI with retry logic
 * - 3 attempts per thread (with correction requests)
 * - 2 fresh thread attempts before final error
 * @returns {Promise<{success: boolean, data?: object, error?: string, attempts: number}>}
 */
async function generateContact() {
    const MAX_THREAD_ATTEMPTS = 2;
    const MAX_ATTEMPTS_PER_THREAD = 3;
    let totalAttempts = 0;
    
    for (let threadNum = 1; threadNum <= MAX_THREAD_ATTEMPTS; threadNum++) {
        console.log(`🏢 Starting Contact AI generation thread ${threadNum}/${MAX_THREAD_ATTEMPTS}`);
        
        // Create fresh thread with contact system prompt
        const thread = [{ role: 'system', content: CONTACT_SYSTEM_PROMPT }];
        let lastError = null;
        
        for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_THREAD; attempt++) {
            totalAttempts++;
            console.log(`   Attempt ${attempt}/${MAX_ATTEMPTS_PER_THREAD} (total: ${totalAttempts})`);
            
            // Determine the message to send
            let message;
            if (attempt === 1) {
                message = 'Generate a unique business contact (client or vendor) for HamsterHub. Remember to respond with ONLY the JSON object, no other text.';
            } else {
                // Correction message based on last error
                message = lastError;
            }
            
            const result = await sendMessage(thread, message);
            
            if (!result.success) {
                console.log(`   ❌ API error: ${result.error}`);
                lastError = 'API error occurred. Please try again with ONLY a valid JSON object.';
                continue;
            }
            
            // Try to parse and validate
            const parsed = extractJSON(result.content);
            
            if (!parsed) {
                console.log('   ❌ Failed to parse JSON from response');
                lastError = 'Your response was not valid JSON. Please respond with ONLY a valid JSON object, no markdown, just raw JSON starting with { and ending with }.';
                continue;
            }
            
            const validation = validateContactJSON(parsed);
            
            if (validation.valid) {
                console.log('   ✅ Valid contact generated!');
                return { success: true, data: parsed, attempts: totalAttempts };
            }
            
            console.log(`   ❌ Validation errors: ${validation.errors.join(', ')}`);
            lastError = `Your JSON has issues:\n${validation.errors.map(e => `- ${e}`).join('\n')}\n\nPlease fix and respond with ONLY the corrected JSON object.`;
        }
        
        console.log(`   Thread ${threadNum} exhausted, ${threadNum < MAX_THREAD_ATTEMPTS ? 'trying fresh thread...' : 'giving up.'}`);
    }
    
    return { 
        success: false, 
        error: 'Failed to generate valid contact after multiple attempts. Please try again.',
        attempts: totalAttempts 
    };
}

module.exports = {
    generateTeamMember: generateTeamMemberV2,
    generateContact,
    validateMemberJSON,
    validateContactJSON,
    extractJSON
};
