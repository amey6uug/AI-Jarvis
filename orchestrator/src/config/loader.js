const fs = require('fs');
const path = require('path');

// Load configuration
const configPath = path.join(__dirname, '../config/config.json');
const exampleConfigPath = path.join(__dirname, '../config/config.example.json');

let config;

if (fs.existsSync(configPath)) {
  config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
} else {
  console.warn('config.json not found, using example config. Please copy config.example.json to config.json');
  config = JSON.parse(fs.readFileSync(exampleConfigPath, 'utf8'));
}

// Override with environment variables
if (process.env.JWT_SECRET) {
  config.security.jwtSecret = process.env.JWT_SECRET;
}

if (process.env.OPENAI_API_KEY) {
  config.llm.apiKey = process.env.OPENAI_API_KEY;
}

if (process.env.PORT) {
  config.server.port = parseInt(process.env.PORT);
}

module.exports = config;
