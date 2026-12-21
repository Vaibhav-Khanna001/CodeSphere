const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { MONGO_URI, PORT } = require('./config');

const app = express();

// Connect to Database
const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB Connected...');
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
};
connectDB();

// Middlewares
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Define Routes
app.get('/', (req, res) => res.send('Backend Working'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/problems', require('./routes/problems'));
app.use('/api/users', require('./routes/users'));
app.use('/api/testcases', require('./routes/testcases'));
app.use('/api/run', require('./routes/run'));
app.use('/api/submit', require('./routes/submit'));

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
