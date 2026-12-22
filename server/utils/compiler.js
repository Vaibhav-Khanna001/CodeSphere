const axios = require('axios');
const { COMPILER_SERVICE_URL, RUN_TOKEN } = require('../config');

// Generous upper bound; the compiler service enforces its own per-run time limit.
const REQUEST_TIMEOUT_MS = 60000;

/** Sends code to the compiler microservice and resolves with the program's stdout. */
const runCode = async ({ language, code, input = '' }) => {
    const response = await axios.post(
        COMPILER_SERVICE_URL,
        { language, code, input },
        { timeout: REQUEST_TIMEOUT_MS, headers: { 'x-run-token': RUN_TOKEN } }
    );
    return response.data.output;
};

/** Extracts a readable message and HTTP status from a failed compiler request. */
const describeCompilerError = (err) => {
    if (err.response) {
        const data = err.response.data;
        return {
            status: err.response.status,
            message: (data && (data.error || data.msg)) || 'Error from compiler service',
        };
    }
    return { status: 503, message: 'Error communicating with compiler service' };
};

/** Normalises line endings and trailing whitespace so outputs compare fairly. */
const normalizeOutput = (text = '') =>
    String(text)
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map((line) => line.trimEnd())
        .join('\n')
        .trim();

module.exports = { runCode, describeCompilerError, normalizeOutput };
