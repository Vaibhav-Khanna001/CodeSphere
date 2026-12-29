const path = require('path');
const { runProcess } = require('./runProcess');

const COMPILE_TIMEOUT_MS = 15000;

const executeCpp = async (jobDir, input, uid) => {
    const sourcePath = path.join(jobDir, 'main.cpp');
    const binaryPath = path.join(jobDir, 'main');

    try {
        await runProcess('g++', ['-O2', sourcePath, '-o', binaryPath], { cwd: jobDir, uid, timeoutMs: COMPILE_TIMEOUT_MS });
    } catch (stderr) {
        throw `Compilation Error:\n${String(stderr).split(jobDir + path.sep).join("")}`;
    }

    return runProcess(binaryPath, [], { input, cwd: jobDir, uid });
};

module.exports = { executeCpp, sourceFile: 'main.cpp' };
