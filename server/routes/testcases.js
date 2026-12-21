const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const TestCase = require('../models/TestCase');
const Problem = require('../models/Problem');
const { auth, admin } = require('../middleware/auth');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// @route   POST api/testcases
// @desc    Create a test case for a problem
// @access  Private (Admin only)
router.post('/', [auth, admin], async (req, res) => {
  const { problemId, input, expectedOutput, isSample } = req.body;

  if (typeof input !== 'string' || typeof expectedOutput !== 'string' || expectedOutput.trim() === '') {
    return res.status(400).json({ msg: 'Input and expected output are required' });
  }
  if (!isValidId(problemId)) {
    return res.status(404).json({ msg: 'Problem not found' });
  }

  try {
    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).json({ msg: 'Problem not found' });
    }
    const testCase = await new TestCase({
      problem: problemId,
      input,
      expectedOutput,
      isSample: Boolean(isSample),
    }).save();
    res.json(testCase);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

// @route   GET api/testcases/:problemId
// @desc    Get all test cases for a specific problem
// @access  Private (Admin only)
router.get('/:problemId', [auth, admin], async (req, res) => {
  if (!isValidId(req.params.problemId)) {
    return res.json([]);
  }
  try {
    const testCases = await TestCase.find({ problem: req.params.problemId });
    res.json(testCases);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

// @route   DELETE api/testcases/:id
// @desc    Delete a test case by its own ID
// @access  Private (Admin only)
router.delete('/:id', [auth, admin], async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ msg: 'Test case not found' });
  }
  try {
    const testCase = await TestCase.findByIdAndDelete(req.params.id);
    if (!testCase) {
      return res.status(404).json({ msg: 'Test case not found' });
    }
    res.json({ msg: 'Test case removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

module.exports = router;
