const { spawn, spawnSync } = require('child_process');

const DEFAULT_TIMEOUT_MS = Number(process.env.EXECUTION_TIMEOUT_MS) || 5000;
const MAX_OUTPUT_BYTES = 1024 * 1024; // 1 MB

// Caps the submitted program at 64 processes, which stops fork bombs. The kernel
// counts per user, and each submission has its own, so they do not share the cap.
//
// There is deliberately no --as (address space) cap. The JVM reserves virtual
// memory in proportion to the RAM it can see, so any fixed ceiling either kills
// javac on a large machine or is too high to mean anything on a small one: the
// same limit passed in a 512 MB container and failed on an unconstrained one.
// Memory is capped by the container instead, which bounds real usage rather
// than reservations and is the mechanism cgroups exist for. Run this image with
// a memory limit (docker-compose and the CI job both set one); on Render the
// instance plan provides it.
const LIMIT_ARGS = ['--nproc=64', '--'];

// prlimit is Linux-only, so it is absent when running this service directly on
// macOS for development. The Docker image is Linux, so the deployed service
// always has it; warn loudly rather than dropping the limits unnoticed.
const HAS_PRLIMIT = spawnSync('prlimit', ['--version']).error === undefined;
if (!HAS_PRLIMIT) {
    console.warn('WARNING: prlimit not found. Submitted code runs WITHOUT a process limit. Development only - never deploy like this.');
}

// Kills everything a submission's user still runs, which the process group misses
// once a program calls setsid. Only the effective user is the submission's: that is
// enough to kill its processes, while they cannot kill this one first.
const KILL_ALL = `import os, sys
uid = int(sys.argv[1])
os.setresuid(uid + 10000, uid, uid + 10000)
try: os.kill(-1, 9)
except ProcessLookupError: pass`;

const killUser = (uid, done) => {
    const killer = spawn('python3', ['-I', '-S', '-c', KILL_ALL, String(uid)], { stdio: ['ignore', 'ignore', 'inherit'] });
    killer.on('error', (err) => { console.error('Clean-up failed:', err.message); done(); });
    killer.on('close', done);
};

/**
 * Runs a command, feeds it `input` on stdin and resolves with its stdout.
 * Rejects with a string message on a non-zero exit, a timeout or excessive output.
 * `uid` is the user the command runs as; see index.js.
 */
const runProcess = (command, args, { input = '', cwd, uid, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) =>
    new Promise((resolve, reject) => {
        const options = {
            cwd,
            // Makes the child its own process group leader, so the kill below can
            // take its whole tree.
            detached: true,
            // Never this service's own environment: it holds RUN_TOKEN.
            env: { PATH: process.env.PATH, HOME: cwd, TMPDIR: cwd },
            ...(uid && { uid, gid: uid }),
        };
        const child = HAS_PRLIMIT
            ? spawn('prlimit', [...LIMIT_ARGS, command, ...args], options)
            : spawn(command, args, options);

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
            // Wait for it: the next step of this submission runs as the same user.
            if (uid) killUser(uid, () => fn(value));
            else fn(value);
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
