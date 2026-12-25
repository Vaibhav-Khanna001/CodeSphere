const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { check, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const Problem = require('../models/Problem');
const TestCase = require('../models/TestCase');
const { GEMINI_API_KEY } = require('../config');
const { generateHint } = require('../utils/hint');

const MAX_HINTS = 10;
const WINDOW_MS = 60 * 60 * 1000;

// shortcut: held in memory, so a restart resets it and a second instance would
// count separately; move it to MongoDB if the server ever runs more than one.
const recentHints = new Map();

// @route   POST api/hint
// @desc    Explain a failed submission: the likely cause and a hint, not the solution
// @access  Private
router.post(
    '/',
    [
        auth,
        [
            check('language', 'Unsupported language').isIn(['cpp', 'py', 'java']),
            check('code', 'Code is required').isString().not().isEmpty(),
            check('code', 'Code is too long for a hint').isLength({ max: 20000 }),
            check('result', 'Submission result is required').isString().not().isEmpty(),
            check('problemId', 'Problem not found').custom((id) => mongoose.Types.ObjectId.isValid(id)),
        ],
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: errors.array()[0].msg });
        }
        if (!GEMINI_API_KEY) {
            return res.status(503).json({ error: 'Hints are not available right now.' });
        }

        const now = Date.now();
        const used = (recentHints.get(req.user.id) || []).filter((time) => now - time < WINDOW_MS);
        if (used.length >= MAX_HINTS) {
            const minutes = Math.ceil((used[0] + WINDOW_MS - now) / 60000);
            return res.status(429).json({ error: `Hint limit reached. Try again in ${minutes} min.` });
        }
        // Counted before the call so parallel requests cannot slip past the limit.
        used.push(now);
        recentHints.set(req.user.id, used);
        // Looked up again because an overlapping request may have replaced the list.
        const refund = () => {
            const times = recentHints.get(req.user.id);
            times.splice(times.indexOf(now), 1);
        };

        const { language, code, result, problemId } = req.body;
        try {
            const problem = await Problem.findById(problemId);
            if (!problem) {
                refund();
                return res.status(404).json({ error: 'Problem not found' });
            }
            // Samples only: anything the model is sent, it could repeat to the user.
            const samples = await TestCase.find({ problem: problemId, isSample: true });
            res.json(await generateHint({ problem, samples, language, code, result: result.slice(0, 2000) }));
        } catch (err) {
            // A failed hint does not use up the allowance.
            refund();
            console.error('Hint Error:', err.response ? err.response.status : err.message);
            // Never forward the provider's status: a 401 would sign the user out.
            res.status(502).json({ error: 'Could not get a hint right now. Please try again.' });
        }
    }
);

module.exports = router;
