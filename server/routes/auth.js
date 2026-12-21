const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { check, validationResult } = require('express-validator');
const User = require('../models/User');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');

const signToken = (user) =>
  jwt.sign({ user: { id: user.id } }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

const firstValidationError = (req) => {
  const errors = validationResult(req);
  return errors.isEmpty() ? null : errors.array()[0].msg;
};

// --- Route for User Registration ---
// @route   POST api/auth/register
router.post(
  '/register',
  [
    check('name', 'Name is required').trim().not().isEmpty(),
    check('email', 'Please enter a valid email').isEmail(),
    check('password', 'Password must be at least 6 characters').isLength({ min: 6 }),
  ],
  async (req, res) => {
    const validationError = firstValidationError(req);
    if (validationError) {
      return res.status(400).json({ msg: validationError });
    }

    const { name, email, password } = req.body;

    try {
      // 1. Check if user already exists
      let user = await User.findOne({ email });
      if (user) {
        return res.status(400).json({ msg: 'User already exists' });
      }

      // 2. Hash the password and save the new user
      const salt = await bcrypt.genSalt(10);
      user = new User({ name, email, password: await bcrypt.hash(password, salt) });
      await user.save();

      // 3. Return a JSON Web Token (JWT)
      res.json({ token: signToken(user) });
    } catch (err) {
      console.error(err.message);
      res.status(500).json({ msg: 'Server Error' });
    }
  }
);

// --- Route for User Login ---
// @route   POST api/auth/login
router.post(
  '/login',
  [
    check('email', 'Please enter a valid email').isEmail(),
    check('password', 'Password is required').not().isEmpty(),
  ],
  async (req, res) => {
    const validationError = firstValidationError(req);
    if (validationError) {
      return res.status(400).json({ msg: validationError });
    }

    const { email, password } = req.body;

    try {
      // 1. Check if user exists
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(400).json({ msg: 'Invalid Credentials' });
      }

      // 2. Compare the provided password with the hashed password in the DB
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ msg: 'Invalid Credentials' });
      }

      // 3. If credentials are correct, return a JWT
      res.json({ token: signToken(user) });
    } catch (err) {
      console.error(err.message);
      res.status(500).json({ msg: 'Server Error' });
    }
  }
);

module.exports = router;
