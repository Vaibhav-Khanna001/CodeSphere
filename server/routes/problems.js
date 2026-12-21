const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { check, validationResult } = require('express-validator');
const { auth, admin } = require('../middleware/auth');

const Problem = require('../models/Problem');
const TestCase = require('../models/TestCase');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const problemValidators = [
    check('name', 'Name is required').trim().not().isEmpty(),
    check('statement', 'Statement is required').trim().not().isEmpty(),
    check('difficulty', 'Difficulty is required').isIn(['Easy', 'Medium', 'Hard']),
];

// Keep only the supported languages so arbitrary keys can't be written to the document.
const pickSolutionCode = (solutionCode = {}) => ({
    cpp: typeof solutionCode.cpp === 'string' ? solutionCode.cpp : '',
    py: typeof solutionCode.py === 'string' ? solutionCode.py : '',
    java: typeof solutionCode.java === 'string' ? solutionCode.java : '',
});

// @route   GET api/problems
// @desc    Get all problems (reference solutions are never sent to clients)
// @access  Public
router.get('/', async (req, res) => {
    try {
        const problems = await Problem.find().select('-solutionCode').sort({ name: 1 });
        res.json(problems);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   GET api/problems/:id/admin
// @desc    Get a single problem including its reference solutions, for editing
// @access  Private/Admin
router.get('/:id/admin', [auth, admin], async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(404).json({ msg: 'Problem not found' });
    }
    try {
        const problem = await Problem.findById(req.params.id);
        if (!problem) {
            return res.status(404).json({ msg: 'Problem not found' });
        }
        res.json(problem);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   GET api/problems/:id
// @desc    Get a single problem by ID with its sample test cases
// @access  Public
router.get('/:id', async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(404).json({ msg: 'Problem not found' });
    }
    try {
        const problem = await Problem.findById(req.params.id).select('-solutionCode');
        if (!problem) {
            return res.status(404).json({ msg: 'Problem not found' });
        }
        const testCases = await TestCase.find({ problem: req.params.id, isSample: true });
        res.json({ problem, testCases });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   POST api/problems
// @desc    Create a new problem
// @access  Private/Admin
router.post('/', [auth, admin, problemValidators], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ msg: errors.array()[0].msg, errors: errors.array() });
    }

    const { name, statement, difficulty, solutionCode } = req.body;

    try {
        const problem = await new Problem({
            name,
            statement,
            difficulty,
            solutionCode: pickSolutionCode(solutionCode),
        }).save();
        res.json(problem);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   PUT api/problems/:id
// @desc    Update an existing problem
// @access  Private/Admin
router.put('/:id', [auth, admin, problemValidators], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ msg: errors.array()[0].msg, errors: errors.array() });
    }
    if (!isValidId(req.params.id)) {
        return res.status(404).json({ msg: 'Problem not found' });
    }

    const { name, statement, difficulty, solutionCode } = req.body;
    const problemFields = { name, statement, difficulty };
    // Assigning the whole object lets an admin clear a solution by emptying its field.
    if (solutionCode) problemFields.solutionCode = pickSolutionCode(solutionCode);

    try {
        const problem = await Problem.findByIdAndUpdate(
            req.params.id,
            { $set: problemFields },
            { new: true, runValidators: true }
        );
        if (!problem) return res.status(404).json({ msg: 'Problem not found' });
        res.json(problem);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   DELETE api/problems/:id
// @desc    Delete a problem and its test cases
// @access  Private/Admin
router.delete('/:id', [auth, admin], async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(404).json({ msg: 'Problem not found' });
    }
    try {
        const problem = await Problem.findByIdAndDelete(req.params.id);
        if (!problem) {
            return res.status(404).json({ msg: 'Problem not found' });
        }
        await TestCase.deleteMany({ problem: req.params.id });
        res.json({ msg: 'Problem and associated test cases removed' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

module.exports = router;
