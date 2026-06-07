const express = require('express');
const app = express();
const apiRouter = require('./src/routes'); // Automatically points to src/routes/index.js

app.use(express.json());

// Bind all domains cleanly under version 1 namespace
app.use('/api/v1', apiRouter);

app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.message);
  res.status(500).json({ success: false, error: 'Internal Server Error' });
});

module.exports = app;