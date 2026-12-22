const { spawn, spawnSync } = require('child_process');

const DEFAULT_TIMEOUT_MS = Number(process.env.EXECUTION_TIMEOUT_MS) || 5000;
const MAX_OUTPUT_BYTES = 1024 * 1024; // 1 MB

// Caps on the submitted program: 64 processes stops fork bombs, and the address
// space ceiling stops absurd allocations. The ceiling has to be generous because
// the JVM *reserves* far more virtual memory than it uses: javac needs more than
// 1 GB just to allocate metaspace and dies with "Could not allocate metaspace"
// below roughly 2 GB, so this leaves headroom for larger instances too.
// shortcut: --as caps virtual, not resident, memory, so the container's own RAM
// limit is still what enforces real usage; move to cgroups if that is not enough.
const LIMIT_ARGS = ['--nproc=64', '--as=4294967296', '--'];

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
        // detached makes the child its own process group leader, so the kill below
        // can take its whole tree.
        const child = HAS_PRLIMIT
            ? spawn('prlimit', [...LIMIT_ARGS, command, ...args], { cwd, detached: true })
            : spawn(command, args, { cwd, detached: true });

        let stdout = '';
        let stderr = '';
        let settled = false;

        // Kill the group, never just the child: orphaned grandchildren survive,
        // and every one of them holds a slot against the process limit for all
        // later submissions until this service restarts.
        const killTree = () => {
            try {
                process.kill(-child.pid, 'SIGKILL');
            } catch {
                // Already gone.
            }
        };

        const finish = (fn, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            killTree();
            fn(value);
        };

        const timer = setTimeout(() => {
            finish(reject, `Time Limit Exceeded (${timeoutMs / 1000}s)`);
        }, timeoutMs);

        child.stdout.on('data', (data) => {
            stdout += data.toString();
            if (stdout.length > MAX_OUTPUT_BYTES) {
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
