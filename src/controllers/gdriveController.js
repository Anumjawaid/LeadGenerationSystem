const { logAndListAllFiles, ingestFileData } = require('../services/gdriveService');
const GOOGLE_FOLDER_ID = process.env.GOOGLE_FOLDER_ID || 'YOUR_GOOGLE_DRIVE_FOLDER_ID_HERE';

async function getPreviewByFileName(req, res, next) {
  try {
    const { filename } = req.query;
    if (!filename) return res.status(400).json({ success: false, message: 'Filename parameter is required.' });

    const allFiles = await logAndListAllFiles(GOOGLE_FOLDER_ID);
    const targetFile = allFiles.find(f => f.name.toLowerCase() === filename.toLowerCase());

    if (!targetFile) return res.status(404).json({ success: false, message: `File "${filename}" not found.` });

    const fullRecords = await ingestFileData(targetFile.id, targetFile.mimeType, targetFile.name);
    
    return res.status(200).json({
      success: true,
      fileInfo: { id: targetFile.id, name: targetFile.name, googleDriveLink: `https://drive.google.com/open?id=${targetFile.id}` },
      totalRowsFound: fullRecords.length,
      sample: fullRecords.slice(0, 3)
    });
  } catch (error) { next(error); }
}

async function getFolderManifest(req, res, next) {
  try {
    const allFiles = await logAndListAllFiles(GOOGLE_FOLDER_ID);
    return res.status(200).json({ success: true, count: allFiles.length, files: allFiles });
  } catch (error) { next(error); }
}

module.exports = { getPreviewByFileName, getFolderManifest };