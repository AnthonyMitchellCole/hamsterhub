const fs = require('fs');
const path = require('path');

// Path to the data directory
const DATA_DIR = path.join(__dirname, '..', '..', 'data');

/**
 * Read data from a JSON file
 * @param {string} filename - Name of the JSON file (without path)
 * @returns {object} Parsed JSON data
 */
function readDB(filename) {
    const filePath = path.join(DATA_DIR, filename);
    try {
        const data = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error reading ${filename}:`, error.message);
        return null;
    }
}

/**
 * Write data to a JSON file
 * @param {string} filename - Name of the JSON file (without path)
 * @param {object} data - Data to write
 * @returns {boolean} Success status
 */
function writeDB(filename, data) {
    const filePath = path.join(DATA_DIR, filename);
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error(`Error writing ${filename}:`, error.message);
        return false;
    }
}

/**
 * Generate a unique ID
 * @returns {string} Unique ID
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

/**
 * Get current timestamp in ISO format
 * @returns {string} ISO timestamp
 */
function getTimestamp() {
    return new Date().toISOString();
}

module.exports = {
    readDB,
    writeDB,
    generateId,
    getTimestamp
};

