const path = require('path');
const { runProcess } = require('./runProcess');

const COMPILE_TIMEOUT_MS = 20000;

// The source is saved as Main.java in its own job directory, so `public class Main`
// compiles and concurrent submissions never overwrite each other's Main.class.
const executeJava = async (jobDir, input) => {
    const sourcePath = path.join(jobDir, 'Main.java');

    try {
        await runProcess('javac', ['-d', jobDir, sourcePath], { timeoutMs: COMPILE_TIMEOUT_MS });
    } catch (stderr) {
        throw `Compilation Error:\n${String(stderr).split(jobDir + path.sep).join("")}`;
    }

    return runProcess('java', ['-cp', jobDir, 'Main'], { input, cwd: jobDir });
};

module.exports = { executeJava, sourceFile: 'Main.java' };
