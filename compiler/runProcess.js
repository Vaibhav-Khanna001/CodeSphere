const { spawn, spawnSync } = require('child_process');

const DEFAULT_TIMEOUT_MS = Number(process.env.EXECUTION_TIMEOUT_MS) || 5000;
const MAX_OUTPUT_BYTES = 1024 * 1024; // 1 MB

// Caps on the submitted program: 64 processes stops fork bombs, 1 GB of address
// space stops runaway allocation while still leaving room for the JVM to start.
// shortcut: --as caps virtual, not resident, memory, so the container's own RAM
// limit is still what enforces real usage; move to cgroups if that is not enough.
const LIMIT_ARGS = ['--nproc=64', '--as=1073741824', '--'];

// prlimit is Linux-only, so it is absent when running this service directly on
// macOS for development. The Docker image is Linux, so the deployed service
// always has it; warn loudly rather than dropping the limits unnoticed.
const HAS_PRLIMIT = spawnSync('prlimit', ['--version']).error === undefined;
if (!HAS_PRLIMIT) {
    console.warn('WARNING: prlimit not found. Submitted code runs WITHOUT process or memory limits. Development only - never deploy like this.');
}

/**
 * Runs a command, feeds it `input` on stdin and resolves with its stdout.
 * Rejects with a string message on a non-zero exit, a timeout or excessive output.
 */
const runProcess = (command, args, { input = '', cwd, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) =>
    new Promise((resolve, reject) => {
        const child = HAS_PRLIMIT
            ? spawn('prlimit', [...LIMIT_ARGS, command, ...args], { cwd })
            : spawn(command, args, { cwd });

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
