const { spawn } = require('child_process');

const DEFAULT_TIMEOUT_MS = Number(process.env.EXECUTION_TIMEOUT_MS) || 5000;
const MAX_OUTPUT_BYTES = 1024 * 1024; // 1 MB

/**
 * Runs a command, feeds it `input` on stdin and resolves with its stdout.
 * Rejects with a string message on a non-zero exit, a timeout or excessive output.
 */
const runProcess = (command, args, { input = '', cwd, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) =>
    new Promise((resolve, reject) => {
        const child = spawn(command, args, { cwd });

        let stdout = '';
        let stderr = '';
        let settled = false;

        const finish = (fn, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            fn(value);
        };

        const timer = setTimeout(() => {
            child.kill('SIGKILL');
            finish(reject, `Time Limit Exceeded (${timeoutMs / 1000}s)`);
        }, timeoutMs);

        child.stdout.on('data', (data) => {
            stdout += data.toString();
            if (stdout.length > MAX_OUTPUT_BYTES) {
                child.kill('SIGKILL');
                finish(reject, 'Output Limit Exceeded');
            }
        });

        child.stderr.on('data', (data) => {
            stderr += data.toString();
        });

        child.on('error', (err) => finish(reject, err.message));

        child.on('close', (code) => {
            if (code === 0) {
                finish(resolve, stdout);
            } else {
                finish(reject, stderr || `Process exited with code ${code}`);
            }
        });

        // Ignore EPIPE if the program exits without reading all of its input.
        child.stdin.on('error', () => {});
        child.stdin.end(input || '');
    });

module.exports = { runProcess };
