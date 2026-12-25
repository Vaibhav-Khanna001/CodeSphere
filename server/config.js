const dotenv = require('dotenv');

dotenv.config();

const required = ['MONGO_URI', 'JWT_SECRET', 'RUN_TOKEN'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}. See .env.example.`);
    process.exit(1);
}

module.exports = {
    MONGO_URI: process.env.MONGO_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    RUN_TOKEN: process.env.RUN_TOKEN,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    // Optional: without it, hints are switched off and everything else works.
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    PORT: process.env.PORT || 5000,
    COMPILER_SERVICE_URL: process.env.COMPILER_SERVICE_URL || 'http://localhost:5001/run',
};
