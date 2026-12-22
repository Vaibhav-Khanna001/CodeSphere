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

/**
 * Wakes the compiler service without running anything, so a host that spins idle
 * services down has started it by the time a submission arrives. Best effort:
 * the request itself triggers the wake, so the reply is never needed.
 */
const warmCompiler = () =>
    axios
        .get(COMPILER_SERVICE_URL.replace(/\/run$/, '/health'), { timeout: 10000 })
        .catch(() => {});

/** Extracts a readable message and HTTP status from a failed compiler request. */
const describeCompilerError = (err) => {
    if (err.response) {
        const data = err.response.data;
        // A rejected RUN_TOKEN is our misconfiguration, not the user's session
        // expiring. Forwarding 401 would make the client sign the user out.
        if (err.response.status === 401 || err.response.status === 403) {
            return { status: 502, message: 'Compiler service rejected this server\'s credentials' };
        }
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

module.exports = { runCode, warmCompiler, describeCompilerError, normalizeOutput };
