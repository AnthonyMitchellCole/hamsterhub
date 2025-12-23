# xAI Grok API Integration Guide

A comprehensive guide to implementing AI-powered data generation using the xAI Grok API. This documentation covers the complete pattern used in HamsterHub and serves as a reusable blueprint for similar implementations.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Environment Configuration](#environment-configuration)
3. [Backend Implementation](#backend-implementation)
   - [AI Service Layer](#ai-service-layer)
   - [System Prompt Design](#system-prompt-design)
   - [JSON Extraction](#json-extraction)
   - [Validation Functions](#validation-functions)
   - [Retry Logic](#retry-logic)
   - [API Routes](#api-routes)
4. [Frontend Implementation](#frontend-implementation)
   - [API Wrapper](#api-wrapper)
   - [UI Component Integration](#ui-component-integration)
   - [Form Population Animation](#form-population-animation)
5. [CSS Animations](#css-animations)
   - [Button States](#button-states)
   - [Loading Overlay](#loading-overlay)
   - [Field Population Effects](#field-population-effects)
6. [Reusability Guide](#reusability-guide)
7. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

The AI integration follows a clean 3-tier architecture with clear separation of concerns:

```mermaid
flowchart TB
    subgraph frontend [Frontend Layer]
        UI[Modal Form UI]
        BTN[AI Generate Button]
        API[API Wrapper]
        ANIM[CSS Animations]
    end
    
    subgraph backend [Backend Layer]
        ROUTE[Express Route]
        SERVICE[AI Service]
        VALID[Validation]
        EXTRACT[JSON Extractor]
    end
    
    subgraph external [External Services]
        GROK[xAI Grok API]
    end
    
    BTN -->|Click| UI
    UI -->|Request| API
    API -->|POST /api/ai/generate| ROUTE
    ROUTE -->|Call| SERVICE
    SERVICE -->|Chat Completion| GROK
    GROK -->|Response| SERVICE
    SERVICE -->|Parse| EXTRACT
    EXTRACT -->|Validate| VALID
    VALID -->|Result| SERVICE
    SERVICE -->|Response| ROUTE
    ROUTE -->|JSON| API
    API -->|Data| UI
    UI -->|Trigger| ANIM
```

### Request Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant G as Grok API
    
    U->>F: Click "Generate" button
    F->>F: Show loading state
    F->>B: POST /api/ai/generate
    
    loop Up to 6 attempts (2 threads × 3 attempts)
        B->>G: Chat completion request
        G->>B: JSON response
        B->>B: Extract & validate JSON
        alt Valid response
            B->>F: Success + data
        else Invalid response
            B->>G: Correction request
        end
    end
    
    F->>F: Populate form with animation
    F->>F: Show success state
    F->>U: Display result
```

### Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Backend | Express.js | API routing |
| Backend | Node.js fetch | HTTP client for Grok API |
| Backend | dotenv | Environment configuration |
| Frontend | jQuery | DOM manipulation |
| Frontend | Vanilla CSS | Animations |
| External | xAI Grok API | AI text generation |

---

## Environment Configuration

### Required Environment Variables

Create a `.env` file in your project root:

```bash
# xAI API Configuration
XAI_API_KEY=your-api-key-here
XAI_MODEL=grok-4-1-fast-non-reasoning

# Optional: Server port
PORT=3000
```

### Available Models

#### Language Models

| Model | Context Window | Rate Limits | Pricing (per million tokens) |
|-------|----------------|-------------|------------------------------|
| `grok-4-1-fast-reasoning` | 2,000,000 | 4M tpm, 480 rpm | $0.20 input / $0.50 output |
| `grok-4-1-fast-non-reasoning` | 2,000,000 | 4M tpm, 480 rpm | $0.20 input / $0.50 output |
| `grok-code-fast-1` | 256,000 | 2M tpm, 480 rpm | $0.20 input / $1.50 output |
| `grok-4-fast-reasoning` | 2,000,000 | 4M tpm, 480 rpm | $0.20 input / $0.50 output |
| `grok-4-fast-non-reasoning` | 2,000,000 | 4M tpm, 480 rpm | $0.20 input / $0.50 output |
| `grok-4-0709` | 256,000 | 2M tpm, 480 rpm | $3.00 input / $15.00 output |
| `grok-3-mini` | 131,072 | 480 rpm | $0.30 input / $0.50 output |
| `grok-3` | 131,072 | 600 rpm | $3.00 input / $15.00 output |
| `grok-2-vision-1212` | 32,768 | 600 rpm | $2.00 input / $10.00 output |

#### Image Generation Models

| Model | Rate Limits | Pricing |
|-------|-------------|---------|
| `grok-2-image-1212` | 300 rpm | $0.07 per image |

**Model Selection Guide:**

- **Fast & Cost-Efficient**: Use `grok-4-1-fast-reasoning` or `grok-4-1-fast-non-reasoning` for most applications (default recommendation)
- **Coding Tasks**: Use `grok-code-fast-1` for agentic coding and code generation
- **High Quality**: Use `grok-4-0709` or `grok-3` for complex reasoning tasks requiring maximum quality
- **Budget-Conscious**: Use `grok-3-mini` for simple tasks with lower cost
- **Multimodal**: Use `grok-2-vision-1212` for image understanding tasks
- **Image Generation**: Use `grok-2-image-1212` for generating images

**Abbreviations:**
- **tpm**: Tokens per minute
- **rpm**: Requests per minute

### Loading Environment Variables

```javascript
// At the top of your main app.js
require('dotenv').config();

// Access in your code
const apiKey = process.env.XAI_API_KEY;
const model = process.env.XAI_MODEL || 'grok-4-1-fast-non-reasoning';
```

---

## Backend Implementation

### AI Service Layer

The AI service (`src/utils/ai.js`) handles all communication with the Grok API.

#### API Configuration

```javascript
/**
 * AI Service - xAI Grok API Integration
 * Handles AI-powered data generation with retry logic
 */

const XAI_API_URL = 'https://api.x.ai/v1/chat/completions';
```

#### Core Message Sending Function

```javascript
/**
 * Send a message to the xAI API and get a response
 * @param {Array} thread - Message history (conversation context)
 * @param {string} userMessage - User message to send
 * @returns {Promise<{success: boolean, content?: string, error?: string}>}
 */
async function sendMessage(thread, userMessage) {
    const apiKey = process.env.XAI_API_KEY;
    const model = process.env.XAI_MODEL || 'grok-4-1-fast-non-reasoning';
    
    if (!apiKey) {
        return { success: false, error: 'XAI_API_KEY environment variable is not set' };
    }
    
    // Add user message to thread for conversation context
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
                temperature: 0.9,  // Higher = more creative/varied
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
        
        // Add assistant response to thread for follow-up corrections
        thread.push({ role: 'assistant', content: assistantMessage });
        
        return { success: true, content: assistantMessage };
    } catch (error) {
        return { success: false, error: `Network error: ${error.message}` };
    }
}
```

### System Prompt Design

System prompts are critical for getting consistent, valid JSON responses. Follow these principles:

#### Prompt Structure Template

```javascript
const SYSTEM_PROMPT = `You are an AI assistant for [APP_NAME], a [APP_DESCRIPTION].

Your task is to generate a [ENTITY_TYPE] with the following characteristics.

AVAILABLE OPTIONS:
- Field1: option1, option2, option3
- Field2: optionA, optionB, optionC
- Colors (pick ONE from these HSL values): hsl(280, 60%, 55%), hsl(220, 70%, 55%)

YOU MUST RESPOND WITH ONLY VALID JSON in this exact format (no markdown, no explanation, just the JSON object):
{
    "field1": "value",
    "field2": "value",
    "nestedArray": [
        { "name": "Item Name", "value": 85 }
    ]
}

REQUIREMENTS:
- field1: Description of valid values
- field2: Must be exactly one of: "option1", "option2"
- nestedArray: Array of 2-6 items with specific structure

RESPOND WITH ONLY THE JSON OBJECT. NO OTHER TEXT.`;
```

#### Real Example: Team Member Generation

```javascript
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
```

#### Key Prompt Design Principles

1. **Context First**: Establish who the AI is and what the app does
2. **Enumerate Options**: List all valid values for enum fields
3. **Exact Schema**: Show the exact JSON structure expected
4. **Explicit Constraints**: State requirements for each field
5. **JSON-Only Instruction**: Repeat multiple times that only JSON should be returned
6. **Probability Hints**: Include distributions for variety in generated data

### JSON Extraction

AI responses may include markdown formatting or extra text. The extractor handles all cases:

```javascript
/**
 * Extract JSON from AI response (handles markdown code blocks)
 * @param {string} content - The AI response content
 * @returns {object|null} - Parsed JSON or null if extraction fails
 */
function extractJSON(content) {
    if (!content) return null;
    
    // Strategy 1: Try to parse directly (ideal case)
    try {
        return JSON.parse(content.trim());
    } catch (e) {
        // Not direct JSON, try other strategies
    }
    
    // Strategy 2: Extract from markdown code block
    // Handles: ```json {...} ``` or ``` {...} ```
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
        try {
            return JSON.parse(jsonMatch[1].trim());
        } catch (e) {
            // Failed to parse extracted content
        }
    }
    
    // Strategy 3: Find JSON object anywhere in response
    // Handles: "Here's your data: {...}" or explanatory text + JSON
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
```

### Validation Functions

Comprehensive validation ensures generated data matches your schema:

```javascript
/**
 * Validate that the generated data has all required fields with correct types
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
    
    // Validate email format with regex
    if (data.email && !data.email.match(/^[a-z]+@hamsterhub\.com$/i)) {
        errors.push(`Invalid email format: "${data.email}". Must be firstname@hamsterhub.com`);
    }
    
    // Validate HSL color format
    if (data.avatarColor && !data.avatarColor.match(/^hsl\(\d+,\s*\d+%,\s*\d+%\)$/)) {
        errors.push(`Invalid avatarColor: "${data.avatarColor}". Must be HSL format like hsl(280, 60%, 55%)`);
    }
    
    // Validate array field
    if (!Array.isArray(data.skills)) {
        errors.push('Missing or invalid field: "skills" must be an array');
    } else if (data.skills.length < 2 || data.skills.length > 6) {
        errors.push(`Skills array must have 2-6 items, got ${data.skills.length}`);
    } else {
        // Validate each item in the array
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
```

#### Validation Function Template

```javascript
/**
 * Template for entity validation
 * @param {object} data - The parsed JSON data
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateEntityJSON(data) {
    const errors = [];
    
    // 1. Check base type
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { valid: false, errors: ['Response must be a JSON object'] };
    }
    
    // 2. Required string fields
    const requiredStrings = ['field1', 'field2'];
    for (const field of requiredStrings) {
        if (typeof data[field] !== 'string' || !data[field].trim()) {
            errors.push(`Missing or invalid: "${field}" must be a non-empty string`);
        }
    }
    
    // 3. Enum validation
    const validOptions = ['option1', 'option2', 'option3'];
    if (data.enumField && !validOptions.includes(data.enumField)) {
        errors.push(`Invalid value: "${data.enumField}". Must be one of: ${validOptions.join(', ')}`);
    }
    
    // 4. Format validation (regex)
    if (data.email && !data.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
        errors.push(`Invalid email format: "${data.email}"`);
    }
    
    // 5. Array validation
    if (!Array.isArray(data.items)) {
        errors.push('"items" must be an array');
    } else if (data.items.length < 1 || data.items.length > 10) {
        errors.push('Items array must have 1-10 items');
    }
    
    // 6. Nested object validation
    if (data.address && typeof data.address === 'object') {
        const addressFields = ['street', 'city', 'zip'];
        for (const field of addressFields) {
            if (data.address[field] && typeof data.address[field] !== 'string') {
                errors.push(`Address "${field}" must be a string`);
            }
        }
    }
    
    return { valid: errors.length === 0, errors };
}
```

### Retry Logic

The retry system uses a two-level approach: multiple attempts per conversation thread, and multiple fresh threads:

```javascript
/**
 * Generate data using AI with comprehensive retry logic
 * - 3 attempts per thread (with correction requests)
 * - 2 fresh thread attempts before final error
 * - Total: up to 6 attempts
 * 
 * @returns {Promise<{success: boolean, data?: object, error?: string, attempts: number}>}
 */
async function generateWithRetry() {
    const MAX_THREAD_ATTEMPTS = 2;      // Number of fresh conversation threads
    const MAX_ATTEMPTS_PER_THREAD = 3;  // Attempts within each thread
    let totalAttempts = 0;
    
    for (let threadNum = 1; threadNum <= MAX_THREAD_ATTEMPTS; threadNum++) {
        console.log(`🤖 Starting AI generation thread ${threadNum}/${MAX_THREAD_ATTEMPTS}`);
        
        // Create fresh conversation thread with system prompt
        const thread = [{ role: 'system', content: SYSTEM_PROMPT }];
        let lastError = null;
        
        for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_THREAD; attempt++) {
            totalAttempts++;
            console.log(`   Attempt ${attempt}/${MAX_ATTEMPTS_PER_THREAD} (total: ${totalAttempts})`);
            
            // First attempt: initial request
            // Subsequent attempts: correction request based on last error
            let message;
            if (attempt === 1) {
                message = 'Generate a unique entity. Remember to respond with ONLY the JSON object, no other text.';
            } else {
                message = lastError;  // Send the correction/error message
            }
            
            const result = await sendMessage(thread, message);
            
            // Handle API errors
            if (!result.success) {
                console.log(`   ❌ API error: ${result.error}`);
                lastError = 'API error occurred. Please try again with ONLY a valid JSON object.';
                continue;
            }
            
            // Try to extract JSON from response
            const parsed = extractJSON(result.content);
            
            if (!parsed) {
                console.log('   ❌ Failed to parse JSON from response');
                lastError = 'Your response was not valid JSON. Please respond with ONLY a valid JSON object, no markdown code blocks, no explanation - just the raw JSON object starting with { and ending with }.';
                continue;
            }
            
            // Validate the parsed data
            const validation = validateEntityJSON(parsed);
            
            if (validation.valid) {
                console.log('   ✅ Valid data generated!');
                return { success: true, data: parsed, attempts: totalAttempts };
            }
            
            // Build correction message with specific errors
            console.log(`   ❌ Validation errors: ${validation.errors.join(', ')}`);
            lastError = `Your JSON response has the following issues:\n${validation.errors.map(e => `- ${e}`).join('\n')}\n\nPlease fix these issues and respond with ONLY the corrected JSON object.`;
        }
        
        console.log(`   Thread ${threadNum} exhausted, ${threadNum < MAX_THREAD_ATTEMPTS ? 'trying fresh thread...' : 'giving up.'}`);
    }
    
    // All attempts exhausted
    return { 
        success: false, 
        error: 'Failed to generate valid data after multiple attempts. Please try again.',
        attempts: totalAttempts 
    };
}
```

#### Retry Flow Diagram

```mermaid
flowchart TD
    START[Start Generation] --> T1[Thread 1]
    
    T1 --> A1[Attempt 1: Initial Request]
    A1 --> V1{Valid?}
    V1 -->|Yes| SUCCESS[Return Success]
    V1 -->|No| A2[Attempt 2: Correction]
    
    A2 --> V2{Valid?}
    V2 -->|Yes| SUCCESS
    V2 -->|No| A3[Attempt 3: Correction]
    
    A3 --> V3{Valid?}
    V3 -->|Yes| SUCCESS
    V3 -->|No| T2[Thread 2 Fresh Start]
    
    T2 --> A4[Attempt 4: Initial Request]
    A4 --> V4{Valid?}
    V4 -->|Yes| SUCCESS
    V4 -->|No| A5[Attempt 5: Correction]
    
    A5 --> V5{Valid?}
    V5 -->|Yes| SUCCESS
    V5 -->|No| A6[Attempt 6: Correction]
    
    A6 --> V6{Valid?}
    V6 -->|Yes| SUCCESS
    V6 -->|No| FAIL[Return Error]
```

### API Routes

Express routes provide clean endpoints for the frontend:

```javascript
const express = require('express');
const router = express.Router();
const { generateEntity, generateOtherEntity } = require('../utils/ai');

/**
 * POST /api/ai/generate-entity
 * Generate a random entity using AI
 * 
 * Response:
 * - Success: { success: true, data: {...entityData}, attempts: number }
 * - Error: { success: false, error: string, attempts: number }
 */
router.post('/generate-entity', async (req, res) => {
    console.log('🤖 AI Generate Entity request received');
    
    try {
        const result = await generateEntity();
        
        if (result.success) {
            console.log(`✅ Entity generated successfully in ${result.attempts} attempt(s)`);
            res.json({
                success: true,
                data: result.data,
                attempts: result.attempts
            });
        } else {
            console.log(`❌ Failed to generate entity: ${result.error}`);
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
    const model = process.env.XAI_MODEL || 'grok-4-1-fast-non-reasoning';
    
    res.json({
        configured: hasApiKey,
        model: hasApiKey ? model : null,
        message: hasApiKey 
            ? 'AI is configured and ready' 
            : 'XAI_API_KEY is not configured. Please add it to your .env file.'
    });
});

module.exports = router;
```

#### Register Routes in App

```javascript
// In app.js
const aiRoutes = require('./routes/ai');

// ... other middleware ...

app.use('/api/ai', aiRoutes);
```

---

## Frontend Implementation

### API Wrapper

Create a clean abstraction for all API calls:

```javascript
/**
 * API Service - AI Methods
 */
const API = {
    baseUrl: '/api',

    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const config = {
            headers: { 'Content-Type': 'application/json' },
            ...options,
        };

        if (options.body && typeof options.body === 'object') {
            config.body = JSON.stringify(options.body);
        }

        const response = await fetch(url, config);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'API request failed');
        }
        
        return data;
    },

    // AI API Methods
    ai: {
        /**
         * Generate a random entity using AI
         * @returns {Promise<{success: boolean, data?: object, error?: string, attempts: number}>}
         */
        async generateEntity() {
            return API.request('/ai/generate-entity', {
                method: 'POST',
            });
        },

        /**
         * Check AI configuration status
         * @returns {Promise<{configured: boolean, model?: string, message: string}>}
         */
        async getStatus() {
            return API.request('/ai/status');
        },
    },
};

// Make API available globally
window.HamsterAPI = API;
```

### UI Component Integration

Integrate AI generation into your form modals:

```javascript
const FormModule = {
    // Track generation state to prevent double-clicks
    isGenerating: false,
    
    /**
     * Initialize event handlers
     */
    init() {
        const self = this;
        
        // AI Generate button click handler
        $('#generateBtn').on('click', function() {
            if (!self.isGenerating) {
                SoundManager.play('lightPop');
                self.generateRandom();
            }
        });
    },

    /**
     * Generate random data using AI
     */
    async generateRandom() {
        if (this.isGenerating) return;
        
        const $btn = $('#generateBtn');
        const $btnText = $btn.find('.btn-generate-text');
        const originalText = $btnText.text();
        
        // ===== SET LOADING STATE =====
        this.isGenerating = true;
        $btn.addClass('generating');
        $btnText.text('Generating...');
        
        // Show hamster spinner overlay
        $('#modalLoading').addClass('active');
        
        try {
            // ===== CALL API =====
            const result = await HamsterAPI.ai.generateEntity();
            
            if (result.success && result.data) {
                // ===== SUCCESS =====
                // Populate form with animated field population
                this.populateFormWithAIData(result.data);
                
                // Play success sound
                SoundManager.play('heavyPop');
                
                // Show success toast
                ToastManager.success(
                    `AI generated in ${result.attempts} attempt${result.attempts > 1 ? 's' : ''}!`
                );
                
                // Button success animation
                $btn.addClass('success');
                $btnText.text('Generated!');
                
                setTimeout(() => {
                    $btn.removeClass('success');
                    $btnText.text(originalText);
                }, 1500);
            } else {
                throw new Error(result.error || 'Failed to generate');
            }
        } catch (error) {
            // ===== ERROR =====
            console.error('AI Generation failed:', error);
            SoundManager.play('tick');
            ToastManager.error(error.message || 'Failed to generate. Please try again.');
            
            // Button error animation
            $btn.addClass('error');
            $btnText.text('Failed');
            
            setTimeout(() => {
                $btn.removeClass('error');
                $btnText.text(originalText);
            }, 1500);
        } finally {
            // ===== CLEANUP =====
            this.isGenerating = false;
            $btn.removeClass('generating');
            
            // Hide loading overlay
            $('#modalLoading').removeClass('active');
        }
    },
};
```

### Form Population Animation

Create a delightful staggered animation when populating form fields:

```javascript
/**
 * Populate form fields with AI-generated data
 * Uses staggered animations for visual appeal
 * @param {object} data - Generated data object
 */
populateFormWithAIData(data) {
    // Define fields with their selectors, values, and delays
    const fields = [
        { selector: '#nameInput', value: data.name, delay: 0 },
        { selector: '#roleInput', value: data.role, delay: 100 },
        { selector: '#emailInput', value: data.email, delay: 200 }
    ];
    
    // Animate each text field
    fields.forEach(({ selector, value, delay }) => {
        setTimeout(() => {
            const $input = $(selector);
            $input.addClass('ai-populated');  // Trigger CSS animation
            $input.val(value);
            setTimeout(() => $input.removeClass('ai-populated'), 500);
        }, delay);
    });
    
    // Handle radio buttons / status selectors
    setTimeout(() => {
        this.selectedStatus = data.status || 'online';
        $(`input[name="status"][value="${this.selectedStatus}"]`).prop('checked', true);
        
        // Add animation class to label
        $(`.status-option-label.${this.selectedStatus}`).addClass('ai-populated');
        setTimeout(() => $(`.status-option-label`).removeClass('ai-populated'), 500);
    }, 300);
    
    // Handle color swatches
    setTimeout(() => {
        if (data.color) {
            this.selectedColor = data.color;
            $('#colorSwatches .color-swatch').removeClass('selected');
            
            const $matchingSwatch = $(`#colorSwatches .color-swatch[data-color="${data.color}"]`);
            if ($matchingSwatch.length) {
                $matchingSwatch.addClass('selected ai-populated');
                setTimeout(() => $matchingSwatch.removeClass('ai-populated'), 500);
            } else {
                // Fallback: select first if no exact match
                $('#colorSwatches .color-swatch').first().addClass('selected');
            }
        }
    }, 400);
    
    // Handle arrays (skills, tags, etc.) with cascading animation
    setTimeout(() => {
        this.items = [];  // Clear existing
        this.renderItems();
        
        if (data.skills && Array.isArray(data.skills)) {
            data.skills.forEach((skill, index) => {
                setTimeout(() => {
                    this.addItem(skill.name, skill.level);
                }, index * 150);  // 150ms between each item
            });
        }
    }, 500);
}
```

---

## CSS Animations

### Button States

```css
/* ========================================
   AI Generate Button Base Styles
   ======================================== */

.btn-generate-ai {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    border: none;
    border-radius: var(--radius-lg);
    background: linear-gradient(135deg, hsl(280, 70%, 55%), hsl(220, 70%, 55%));
    color: white;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--transition-fast);
    position: relative;
    overflow: hidden;
}

/* Shimmer/Shine Effect on Hover */
.btn-generate-ai::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(
        90deg,
        transparent,
        rgba(255, 255, 255, 0.2),
        transparent
    );
    transition: left 0.5s ease;
}

.btn-generate-ai:hover::before {
    left: 100%;
}

.btn-generate-ai:hover {
    background: linear-gradient(135deg, hsl(280, 75%, 50%), hsl(220, 75%, 50%));
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(150, 100, 200, 0.4);
}

.btn-generate-ai:active {
    transform: translateY(0);
    box-shadow: 0 2px 8px rgba(150, 100, 200, 0.3);
}

/* Icon Styles */
.btn-generate-icon {
    width: 16px;
    height: 16px;
    fill: currentColor;
    transition: transform var(--transition-fast);
}

.btn-generate-ai:hover .btn-generate-icon {
    transform: rotate(72deg) scale(1.1);
}

/* Spinner Icon (hidden by default) */
.btn-generate-spinner {
    width: 16px;
    height: 16px;
    display: none;
    animation: spinnerRotate 1s linear infinite;
}

@keyframes spinnerRotate {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}

/* ========================================
   Generating State (Loading)
   ======================================== */

.btn-generate-ai.generating {
    background: linear-gradient(135deg, hsl(280, 60%, 45%), hsl(220, 60%, 45%));
    pointer-events: none;
    animation: generatePulse 1.5s ease-in-out infinite;
}

.btn-generate-ai.generating .btn-generate-icon {
    display: none;
}

.btn-generate-ai.generating .btn-generate-spinner {
    display: block;
}

@keyframes generatePulse {
    0%, 100% {
        box-shadow: 0 0 0 0 rgba(150, 100, 200, 0.4);
    }
    50% {
        box-shadow: 0 0 0 10px rgba(150, 100, 200, 0);
    }
}

/* ========================================
   Success State
   ======================================== */

.btn-generate-ai.success {
    background: linear-gradient(135deg, hsl(150, 70%, 45%), hsl(150, 60%, 40%));
    animation: successBounce 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.btn-generate-ai.success .btn-generate-icon {
    display: block;
}

.btn-generate-ai.success .btn-generate-spinner {
    display: none;
}

@keyframes successBounce {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-4px); }
}

/* ========================================
   Error State
   ======================================== */

.btn-generate-ai.error {
    background: linear-gradient(135deg, hsl(0, 70%, 55%), hsl(0, 60%, 50%));
    animation: errorShake 0.4s ease;
}

@keyframes errorShake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-4px); }
    40% { transform: translateX(4px); }
    60% { transform: translateX(-3px); }
    80% { transform: translateX(3px); }
}
```

### Loading Overlay

```css
/* ========================================
   Modal Loading Overlay
   ======================================== */

.modal-loading-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
        135deg,
        hsla(280, 70%, 55%, 0.95),
        hsla(220, 70%, 55%, 0.95)
    );
    border-radius: var(--radius-lg);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.3s ease, visibility 0.3s ease;
    backdrop-filter: blur(4px);
}

.modal-loading-overlay.active {
    opacity: 1;
    visibility: visible;
}

.modal-loading-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
    animation: loadingContentFadeIn 0.4s ease forwards;
}

@keyframes loadingContentFadeIn {
    from {
        opacity: 0;
        transform: scale(0.9);
    }
    to {
        opacity: 1;
        transform: scale(1);
    }
}

.modal-loading-text {
    color: white;
    font-size: 1.1rem;
    font-weight: 600;
    margin: 0;
    text-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    animation: loadingTextPulse 1.5s ease-in-out infinite;
}

@keyframes loadingTextPulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
}

/* Dark Mode Override */
[data-theme="dark"] .modal-loading-overlay {
    background: linear-gradient(
        135deg,
        hsla(280, 60%, 35%, 0.97),
        hsla(220, 60%, 35%, 0.97)
    );
}
```

### Field Population Effects

```css
/* ========================================
   AI Populated Animation for Form Fields
   ======================================== */

.form-input.ai-populated {
    animation: aiFieldPopulate 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    border-color: hsl(280, 70%, 55%);
    box-shadow: 0 0 0 3px hsla(280, 70%, 55%, 0.15);
}

@keyframes aiFieldPopulate {
    0% {
        transform: scale(0.95);
        opacity: 0.5;
    }
    50% {
        transform: scale(1.02);
    }
    100% {
        transform: scale(1);
        opacity: 1;
    }
}

/* Status Option / Radio Button Populated */
.status-option-label.ai-populated {
    animation: aiFieldPopulate 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    box-shadow: 0 0 0 3px hsla(280, 70%, 55%, 0.15);
}

/* Color Swatch Populated */
.color-swatch.ai-populated {
    animation: aiSwatchPopulate 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    box-shadow: 0 0 0 4px hsla(280, 70%, 55%, 0.3);
}

@keyframes aiSwatchPopulate {
    0% { transform: scale(0.8); }
    50% { transform: scale(1.2); }
    100% { transform: scale(1); }
}

/* Textarea Populated */
textarea.form-input.ai-populated {
    animation: aiFieldPopulate 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    border-color: hsl(280, 70%, 55%);
    box-shadow: 0 0 0 3px hsla(280, 70%, 55%, 0.15);
}
```

### Button HTML Structure

```html
<!-- AI Generate Button -->
<button class="btn-generate-ai" id="generateBtn" title="Generate random data with AI">
    <!-- Star/Sparkle Icon (visible by default) -->
    <svg class="btn-generate-icon" viewBox="0 0 24 24">
        <path d="M12 2L9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2z"/>
    </svg>
    <!-- Spinner Icon (shown during generation) -->
    <svg class="btn-generate-spinner" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="31.4 31.4"/>
    </svg>
    <span class="btn-generate-text">AI Generate</span>
</button>
```

### Loading Overlay HTML Structure

```html
<!-- Inside your modal -->
<div class="modal">
    <!-- Loading Overlay (hidden by default) -->
    <div class="modal-loading-overlay" id="modalLoading">
        <div class="modal-loading-content">
            <!-- Your custom spinner/animation here -->
            <div class="spinner"></div>
            <p class="modal-loading-text">Generating...</p>
        </div>
    </div>
    
    <!-- Rest of modal content -->
    <div class="modal-header">
        <h3>Add New Item</h3>
        <div class="modal-header-actions">
            <button class="btn-generate-ai" id="generateBtn">
                <!-- ... button content ... -->
            </button>
        </div>
    </div>
    <!-- ... form fields ... -->
</div>
```

---

## Reusability Guide

### Adding a New Entity Type

Follow these steps to add AI generation for a new entity:

#### 1. Create System Prompt

```javascript
// In src/utils/ai.js
const NEW_ENTITY_SYSTEM_PROMPT = `You are an AI assistant for [AppName].

Your task is to generate a [entity description].

AVAILABLE OPTIONS:
- field1: option1, option2, option3
- field2: optionA, optionB

YOU MUST RESPOND WITH ONLY VALID JSON:
{
    "field1": "value",
    "field2": "value"
}

REQUIREMENTS:
- field1: [requirements]
- field2: [requirements]

RESPOND WITH ONLY THE JSON OBJECT.`;
```

#### 2. Create Validation Function

```javascript
function validateNewEntityJSON(data) {
    const errors = [];
    
    if (!data || typeof data !== 'object') {
        return { valid: false, errors: ['Must be a JSON object'] };
    }
    
    // Add your field validations...
    
    return { valid: errors.length === 0, errors };
}
```

#### 3. Create Generation Function

```javascript
async function generateNewEntity() {
    const MAX_THREAD_ATTEMPTS = 2;
    const MAX_ATTEMPTS_PER_THREAD = 3;
    let totalAttempts = 0;
    
    for (let threadNum = 1; threadNum <= MAX_THREAD_ATTEMPTS; threadNum++) {
        const thread = [{ role: 'system', content: NEW_ENTITY_SYSTEM_PROMPT }];
        let lastError = null;
        
        for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_THREAD; attempt++) {
            totalAttempts++;
            
            const message = attempt === 1
                ? 'Generate a new entity. Respond with ONLY JSON.'
                : lastError;
            
            const result = await sendMessage(thread, message);
            
            if (!result.success) {
                lastError = 'Please respond with valid JSON only.';
                continue;
            }
            
            const parsed = extractJSON(result.content);
            if (!parsed) {
                lastError = 'Invalid JSON. Respond with raw JSON only.';
                continue;
            }
            
            const validation = validateNewEntityJSON(parsed);
            if (validation.valid) {
                return { success: true, data: parsed, attempts: totalAttempts };
            }
            
            lastError = `Issues:\n${validation.errors.map(e => `- ${e}`).join('\n')}\n\nFix and respond with JSON only.`;
        }
    }
    
    return { success: false, error: 'Generation failed.', attempts: totalAttempts };
}
```

#### 4. Export Function

```javascript
module.exports = {
    generateNewEntity,
    validateNewEntityJSON,
    // ... existing exports
};
```

#### 5. Add API Route

```javascript
// In src/routes/ai.js
const { generateNewEntity } = require('../utils/ai');

router.post('/generate-new-entity', async (req, res) => {
    try {
        const result = await generateNewEntity();
        if (result.success) {
            res.json(result);
        } else {
            res.status(500).json(result);
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message, attempts: 0 });
    }
});
```

#### 6. Add Frontend API Method

```javascript
// In api.js
ai: {
    async generateNewEntity() {
        return API.request('/ai/generate-new-entity', { method: 'POST' });
    },
    // ... existing methods
}
```

#### 7. Integrate in Component

Copy the `generateRandom()` and `populateFormWithAIData()` patterns from existing components, adjusting field mappings.

### Checklist for New Entity

- [ ] System prompt with schema and options
- [ ] Validation function with all field checks
- [ ] Generation function with retry logic
- [ ] API route with error handling
- [ ] Frontend API wrapper method
- [ ] UI button with state management
- [ ] Form population with animations
- [ ] Loading overlay activation
- [ ] Sound and toast notifications

---

## Troubleshooting

### Common Issues

#### API Key Not Working

```
Error: XAI_API_KEY environment variable is not set
```

**Solution**: Ensure `.env` file exists in project root with `XAI_API_KEY=your-key`

#### JSON Parsing Failures

```
❌ Failed to parse JSON from response
```

**Solutions**:
1. Make prompt more explicit about JSON-only responses
2. Add more extraction strategies to `extractJSON()`
3. Check if model is returning markdown-wrapped JSON

#### Validation Errors Loop

AI keeps failing validation after multiple attempts.

**Solutions**:
1. Simplify the schema requirements
2. Provide more explicit examples in the prompt
3. Reduce the number of enum options
4. Check if validation regex is too strict

#### Slow Generation

Generation takes too long (>10 seconds).

**Solutions**:
1. Use faster model: `grok-4-1-fast-non-reasoning` or `grok-4-1-fast-reasoning`
2. Reduce `max_tokens` if responses are short
3. Simplify the prompt length

### Debug Logging

Add detailed logging to trace issues:

```javascript
async function generateWithDebug() {
    console.log('🤖 Starting generation...');
    console.log('📝 System prompt length:', SYSTEM_PROMPT.length);
    
    const result = await sendMessage(thread, message);
    console.log('📨 API Response:', result.success ? 'Success' : result.error);
    console.log('📄 Content preview:', result.content?.substring(0, 200));
    
    const parsed = extractJSON(result.content);
    console.log('🔍 Parsed JSON:', parsed ? 'Success' : 'Failed');
    
    const validation = validateJSON(parsed);
    console.log('✅ Validation:', validation.valid ? 'Passed' : validation.errors);
}
```

### Rate Limiting

If you hit rate limits:

```javascript
// Add delay between retries
await new Promise(resolve => setTimeout(resolve, 1000));
```

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2025-01 | Initial implementation with team member & contact generation |

---

## References

- [xAI API Documentation](https://docs.x.ai/)
- [Grok Model Capabilities](https://x.ai/blog)
- [JSON Schema Best Practices](https://json-schema.org/)

