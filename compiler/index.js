const express = require('express');
const { v4: uuid } = require('uuid');
const fs = require('fs');
const path = require('path');

const cpp = require('./executeCpp');
const py = require('./executePy');
const java = require('./executeJava');

// Only these keys are accepted, so `language` can never be used to build an arbitrary file path.
const executors = {
    cpp: { run: cpp.executeCpp, sourceFile: cpp.sourceFile },
    py: { run: py.executePy, sourceFile: py.sourceFile },
    java: { run: java.executeJava, sourceFile: java.sourceFile },
};

// This service executes untrusted code, so it must never be reachable without the token.
const RUN_TOKEN = process.env.RUN_TOKEN;
if (!RUN_TOKEN) {
    console.error('Missing required environment variable: RUN_TOKEN. See .env.example.');
    process.exit(1);
}

// Each submission runs as a temporary user of its own, so it cannot read this
// service's memory and environment (/proc/<pid>/environ gives RUN_TOKEN away to
// the same user), stop it, or reach another submission. Only root can switch
// users, so the service runs as root and submitted code never does.
const IS_ROOT = process.getuid?.() === 0;
if (!IS_ROOT) {
    if (process.platform === 'linux') {
        console.error('This service must run as root, so that submitted code can run as another user. Use the Docker image.');
        process.exit(1);
    }
    console.warn('WARNING: not running as root. Submitted code runs as YOUR user. Development only - never deploy like this.');
}

// These users need no account. The range avoids the common UIDs, because the
// process cap in runProcess.js is counted per UID across the whole host.
let jobCount = 0;
const nextUid = () => 60000 + (jobCount++ % 5000);

// Submissions beyond this wait their turn. Starting them all at once runs the
// container out of memory; four compiles fit in 512 MB.
// shortcut: the line has no maximum length, add one if anything but our own
// backend, which gives up after 60 seconds, ever calls this service.
const MAX_RUNNING = 4;
let running = 0;
const waiting = [];
const takeSlot = () => {
    if (running < MAX_RUNNING) {
        running += 1;
        return Promise.resolve();
    }
    return new Promise((resolve) => waiting.push(resolve));
};
// Hands the slot straight to the next in line, so nobody can slip in between.
const freeSlot = () => {
    const next = waiting.shift();
    if (next) next();
    else running -= 1;
};

const requireToken = (req, res, next) => {
    if (req.get('x-run-token') !== RUN_TOKEN) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
    }
    next();
};

// No CORS: only the backend calls this service, never a browser.
const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '1mb' }));

const jobsRoot = path.join(__dirname, 'jobs');
fs.mkdirSync(jobsRoot, { recursive: true });
fs.chmodSync(jobsRoot, 0o711); // submissions can enter their own folder, but not list the others

// Deliberately unauthenticated: it runs no code and returns nothing about the
// host, so it is safe to expose, and the backend uses it to wake this service
// from an idle spin-down before a submission arrives.
app.get('/health', (req, res) => res.json({ ok: true }));

app.post('/run', requireToken, async (req, res) => {
    const { language = 'cpp', code, input } = req.body;

    if (typeof code !== 'string' || code.trim() === '') {
        return res.status(400).json({ success: false, error: 'Empty code body!' });
    }

    const executor = Object.prototype.hasOwnProperty.call(executors, language) ? executors[language] : null;
    if (!executor) {
        return res.status(400).json({ success: false, error: 'Unsupported language' });
    }

    const jobDir = path.join(jobsRoot, uuid());
    await takeSlot();

    try {
        if (req.socket.destroyed) return; // The caller gave up while waiting.
        fs.mkdirSync(jobDir);
        fs.writeFileSync(path.join(jobDir, executor.sourceFile), code);
        const uid = IS_ROOT ? nextUid() : undefined;
        if (uid) fs.chownSync(jobDir, uid, uid);
        fs.chmodSync(jobDir, 0o700);
        const output = await executor.run(jobDir, typeof input === 'string' ? input : '', uid);
        res.json({ output });
    } catch (err) {
        const message = typeof err === 'string' ? err : (err && err.message) || 'Execution failed';
        res.status(500).json({ error: message });
    } finally {
        // Remove the source file, compiled binaries and class files for this job.
        fs.rm(jobDir, { recursive: true, force: true }, () => {});
        freeSlot();
    }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`Compiler microservice running on port ${PORT}`);
});
