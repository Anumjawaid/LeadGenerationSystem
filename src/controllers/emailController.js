const { logAndListAllFiles, ingestFileData } = require('../services/gdriveService');
const GOOGLE_FOLDER_ID = process.env.GOOGLE_FOLDER_ID || 'YOUR_GOOGLE_DRIVE_FOLDER_ID_HERE';

async function processEmailBatch(req, res, next) {
  try {
    const { filename, batchSize } = req.body;
    const finalLimit = Math.min(parseInt(batchSize) || 30, 30); 

    if (!filename) return res.status(400).json({ success: false, message: 'Filename is required.' });

    const allFiles = await logAndListAllFiles(GOOGLE_FOLDER_ID);
    const targetFile = allFiles.find(f => f.name.toLowerCase() === filename.toLowerCase());

    if (!targetFile) return res.status(404).json({ success: false, message: `File "${filename}" not found.` });

    const fullRecords = await ingestFileData(targetFile.id, targetFile.mimeType, targetFile.name);
    const validLeads = fullRecords.filter(record => record.system_normalized_email && record.system_normalized_email.includes('@'));
    const batchToProcess = validLeads.slice(0, finalLimit);

    const runResults = batchToProcess.map(lead => ({
      email: lead.system_normalized_email,
      status: 'SUCCESS_SIMULATED',
      timestamp: new Date()
    }));

    return res.status(200).json({
      success: true,
      message: `Processed ${batchToProcess.length} emails using isolated domains.`,
      dispatchedCount: batchToProcess.length,
      details: runResults
    });
  } catch (error) { next(error); }
}

module.exports = { processEmailBatch };