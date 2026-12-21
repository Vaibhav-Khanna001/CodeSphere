const express = require('express');
const { v4: uuid } = require('uuid');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const cpp = require('./executeCpp');
const py = require('./executePy');
const java = require('./executeJava');

// Only these keys are accepted, so `language` can never be used to build an arbitrary file path.
const executors = {
    cpp: { run: cpp.executeCpp, sourceFile: cpp.sourceFile },
    py: { run: py.executePy, sourceFile: py.sourceFile },
    java: { run: java.executeJava, sourceFile: java.sourceFile },
};

const app = express();
app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '1mb' }));

const jobsRoot = path.join(__dirname, 'jobs');
fs.mkdirSync(jobsRoot, { recursive: true });

app.post('/run', async (req, res) => {
    const { language = 'cpp', code, input } = req.body;

    if (typeof code !== 'string' || code.trim() === '') {
        return res.status(400).json({ success: false, error: 'Empty code body!' });
    }

    const executor = Object.prototype.hasOwnProperty.call(executors, language) ? executors[language] : null;
    if (!executor) {
        return res.status(400).json({ success: false, error: 'Unsupported language' });
    }

    const jobDir = path.join(jobsRoot, uuid());
    fs.mkdirSync(jobDir);

    try {
        fs.writeFileSync(path.join(jobDir, executor.sourceFile), code);
        const output = await executor.run(jobDir, typeof input === 'string' ? input : '');
        res.json({ output });
    } catch (err) {
        const message = typeof err === 'string' ? err : (err && err.message) || 'Execution failed';
        res.status(500).json({ error: message });
    } finally {
        // Remove the source file, compiled binaries and class files for this job.
        fs.rm(jobDir, { recursive: true, force: true }, () => {});
    }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`Compiler microservice running on port ${PORT}`);
});
