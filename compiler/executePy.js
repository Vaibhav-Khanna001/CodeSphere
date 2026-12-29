const path = require('path');
const { runProcess } = require('./runProcess');

const PYTHON = process.env.PYTHON_BIN || 'python3';

const executePy = (jobDir, input, uid) =>
    runProcess(PYTHON, [path.join(jobDir, 'main.py')], { input, cwd: jobDir, uid });

module.exports = { executePy, sourceFile: 'main.py' };
