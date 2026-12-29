const { spawn, spawnSync } = require('child_process');

const DEFAULT_TIMEOUT_MS = Number(process.env.EXECUTION_TIMEOUT_MS) || 5000;
const MAX_OUTPUT_BYTES = 1024 * 1024; // 1 MB

// Caps the submitted program at 64 processes, which stops fork bombs. The kernel
// counts per user, and each run has its own, so they do not share the cap.
//
// choom marks submitted code to be killed first when the container runs out of
// memory. Otherwise the kernel takes the largest process, which is this service
// when many small ones share the memory.
// shortcut: a program can undo its own mark, which only a container per run would
// prevent; the service can then be killed and has to be restarted by its host.
const LIMITER = ['choom', '-n', '1000', '--', 'prlimit', '--nproc=64'];

// Caps each process at 256 MB, so that one alone cannot fill the container: right
// after the kernel kills such a process its memory is still in use, and this
// service is next in line. Not for Java, which sizes its heap from the memory it
// can see: a fixed cap that works in a small container fails on a large machine.
const MEMORY_LIMIT = `--data=${256 * 1024 * 1024}`;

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
 * `uid` is the user the command runs as; see index.js. `limitMemory` is off for Java.
 */
const runProcess = (command, args, { input = '', cwd, uid, timeoutMs = DEFAULT_TIMEOUT_MS, limitMemory = true } = {}) =>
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
            ? spawn(LIMITER[0], [...LIMITER.slice(1), ...(limitMemory ? [MEMORY_LIMIT] : []), '--', command, ...args], options)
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
