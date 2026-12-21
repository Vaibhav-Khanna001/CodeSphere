const mongoose = require('mongoose');

const TestCaseSchema = new mongoose.Schema({
  problem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Problem', // Must match the name the Problem model is registered under
    required: true,
    index: true,
  },
  // Input may legitimately be empty (e.g. a problem that reads nothing from stdin).
  input: {
    type: String,
    default: '',
  },
  expectedOutput: {
    type: String,
    required: true,
  },
  isSample: { // To distinguish between default and hidden test cases
    type: Boolean,
    default: false,
  },
});

const TestCase = mongoose.model('testCase', TestCaseSchema);
module.exports = TestCase;
