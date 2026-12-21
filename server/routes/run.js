const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { check, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const Problem = require('../models/Problem');
const { runCode, describeCompilerError } = require('../utils/compiler');

const SUPPORTED_LANGUAGES = ['cpp', 'py', 'java'];

// @route   POST api/run
// @desc    Send user-submitted code to the compiler microservice
// @access  Private
router.post(
    '/',
    [
        auth,
        [
            check('language', 'Unsupported language').isIn(SUPPORTED_LANGUAGES),
            check('code', 'Code is required').isString().not().isEmpty(),
        ],
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: errors.array()[0].msg });
        }

        const { language, code, input } = req.body;

        try {
            const output = await runCode({ language, code, input: input || '' });
            res.json({ output });
        } catch (err) {
            const { status, message } = describeCompilerError(err);
            console.error('Compiler Service Error:', message);
            res.status(status).json({ error: message });
        }
    }
);

// @route   POST api/run/solution
// @desc    Run the problem's reference solution on custom input to produce the expected output
// @access  Private
router.post(
    '/solution',
    [
        auth,
        [
            check('problemId', 'Problem ID is required').not().isEmpty(),
            check('input', 'Input is required').isString(),
            check('language', 'Unsupported language').isIn(SUPPORTED_LANGUAGES),
        ],
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: errors.array()[0].msg });
        }

        const { problemId, input, language } = req.body;

        if (!mongoose.Types.ObjectId.isValid(problemId)) {
            return res.status(404).json({ error: 'Problem not found' });
        }

        let problem;
        try {
            problem = await Problem.findById(problemId);
        } catch (err) {
            console.error(err.message);
            return res.status(500).json({ error: 'Server Error' });
        }
        if (!problem) {
            return res.status(404).json({ error: 'Problem not found' });
        }

        // Fall back to any available reference solution: the expected output is the same
        // whichever language produced it.
        const solutions = (problem.solutionCode && problem.solutionCode.toObject
            ? problem.solutionCode.toObject()
            : problem.solutionCode) || {};
        const solutionLanguage = solutions[language] ? language : SUPPORTED_LANGUAGES.find((lang) => solutions[lang]);

        if (!solutionLanguage) {
            return res.status(400).json({ error: 'No reference solution is available for this problem.' });
        }

        try {
            const output = await runCode({ language: solutionLanguage, code: solutions[solutionLanguage], input });
            res.json({ output });
        } catch (err) {
            const { status, message } = describeCompilerError(err);
            console.error('Compiler Service Error:', message);
            res.status(status).json({ error: message });
        }
    }
);

module.exports = router;
