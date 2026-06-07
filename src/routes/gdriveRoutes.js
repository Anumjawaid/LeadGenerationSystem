const express = require('express');
const router = express.Router();
const { getPreviewByFileName, getFolderManifest } = require('../controllers/gdriveController');

// GET /api/v1/drive/preview?filename=...
router.get('/preview', getPreviewByFileName);

// GET /api/v1/drive/manifest (Audits and lists all files in the directory)
router.get('/manifest', getFolderManifest);

module.exports = router;