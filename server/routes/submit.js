const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { check, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const TestCase = require('../models/TestCase');
const { runCode, describeCompilerError, normalizeOutput } = require('../utils/compiler');

// @route   POST api/submit
// @desc    Submit user's code for judging against all test cases
// @access  Private
router.post(
    '/',
    [
        auth,
        [
            check('language', 'Unsupported language').isIn(['cpp', 'py', 'java']),
            check('code', 'Code is required').isString().not().isEmpty(),
            check('problemId', 'Problem ID is required').not().isEmpty(),
        ],
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ verdict: 'Error', message: errors.array()[0].msg });
        }

        const { language, code, problemId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(problemId)) {
            return res.status(404).json({ verdict: 'Error', message: 'Problem not found' });
        }

        try {
            // 1. Fetch ALL test cases for the problem
            const allTestCases = await TestCase.find({ problem: problemId });

            if (allTestCases.length === 0) {
                return res.status(400).json({ verdict: 'Error', message: 'No test cases found for this problem.' });
            }

            // 2. Judge the code against each test case, stopping at the first failure
            for (const [index, tc] of allTestCases.entries()) {
                const caseNumber = index + 1;
                let output;
                try {
                    output = await runCode({ language, code, input: tc.input || '' });
                } catch (compilerError) {
                    const { message } = describeCompilerError(compilerError);
                    return res.json({
                        verdict: 'Error',
                        message: `Error on test case #${caseNumber}: ${message}`,
                    });
                }

                if (normalizeOutput(output) !== normalizeOutput(tc.expectedOutput)) {
                    return res.json({
                        verdict: 'Failed',
                        message: `Wrong Answer on test case #${caseNumber}`,
                    });
                }
            }

            // 3. If all test cases pass, return a "Successful" verdict
            res.json({ verdict: 'Successful', message: 'All test cases passed!' });
        } catch (err) {
            console.error('Submission Error:', err.message);
            res.status(500).json({ verdict: 'Error', message: 'Server Error' });
        }
    }
);

module.exports = router;
