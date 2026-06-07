const express = require('express');
const router = express.Router();

const gdriveRoutes = require('./gdriveRoutes');
const emailRoutes = require('./emailRoutes');

// Establish clean API sub-domains
router.use('/drive', gdriveRoutes);
router.use('/emails', emailRoutes);

module.exports = router;