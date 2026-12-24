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

// Reaching this route has already woken this service; pinging the compiler wakes
// that one too, so both are up by the time the user submits. Returns immediately
// because the caller does not need the result, and stays unauthenticated so it
// cannot log anyone out: it exposes neither the compiler's URL nor its token.
app.get('/api/warmup', (req, res) => {
    require('./utils/compiler').warmCompiler();
    res.json({ ok: true });
});
app.use('/api/auth', require('./routes/auth'));
app.use('/api/problems', require('./routes/problems'));
app.use('/api/users', require('./routes/users'));
app.use('/api/testcases', require('./routes/testcases'));
app.use('/api/run', require('./routes/run'));
app.use('/api/submit', require('./routes/submit'));
app.use('/api/hint', require('./routes/hint'));

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
