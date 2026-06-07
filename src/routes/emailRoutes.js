const express = require('express');
const router = express.Router();
const { processEmailBatch } = require('../controllers/emailController');

// POST /api/v1/emails/process-batch
router.post('/process-batch', processEmailBatch);

module.exports = router;