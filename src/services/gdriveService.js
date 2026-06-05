const { google } = require('googleapis');
const csv = require('csv-parser');
const ExcelJS = require('exceljs');
const path = require('path');

const KEY_FILE_PATH = path.join(__dirname, '../../service-account.json');
const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];
const auth = new google.auth.GoogleAuth({ keyFile: KEY_FILE_PATH, scopes: SCOPES });
const drive = google.drive({ version: 'v3', auth });

/**
 * Universal Unified Row Extractor
 * Normalizes differences between Excel and CSV row data
 */
/**
 * Advanced Dynamic Row Extractor
 * Captures ALL columns from the spreadsheet dynamically while ensuring 
 * standard keys exist for our email engine.
 */
function normalizeRow(row) {
  const dynamicRow = {};
  
  // 1. Capture every single column dynamically as they are written in your sheet
  for (let key in row) {
    if (row[key] !== undefined && row[key] !== null) {
      // Keep the original header name but clean up extra spaces
      const cleanHeader = key.trim();
      dynamicRow[cleanHeader] = String(row[key]).trim();
    }
  }

  // 2. Create lowercased helper references for our code logic to find the email safely
  const cleanKeys = Object.keys(dynamicRow).map(k => k.toLowerCase());
  
  // Find your email column (maps perfectly to your "Email" header)
  const emailKeyOriginal = Object.keys(dynamicRow).find(k => k.toLowerCase().includes('email') || k.toLowerCase() === 'mail');
  
  // Find your name column (maps perfectly to your "Agency Name" or "Contact Person" headers)
  // Let's check for "contact person" first, if empty, fall back to "agency name"
  const contactKey = Object.keys(dynamicRow).find(k => k.toLowerCase() === 'contact person');
  const agencyKey = Object.keys(dynamicRow).find(k => k.toLowerCase() === 'agency name');
  const finalNameKey = contactKey || agencyKey;

  // Find your template column if you ever add one
  const templateKeyOriginal = Object.keys(dynamicRow).find(k => k.toLowerCase().includes('template'));

  // 3. Attach standard normalized keys to the object without losing your original data
  dynamicRow.system_normalized_email = emailKeyOriginal ? dynamicRow[emailKeyOriginal] : '';
  dynamicRow.system_normalized_name = finalNameKey ? dynamicRow[finalNameKey] : 'Valued Client';
  dynamicRow.system_normalized_template = templateKeyOriginal ? dynamicRow[templateKeyOriginal] : 'default_template';

  return dynamicRow;
}

/**
 * Streams and parses a Standard CSV File
 */
async function parseCsvFile(fileStream) {
  return new Promise((resolve, reject) => {
    const records = [];
    fileStream
      .pipe(csv())
      .on('data', (row) => records.push(normalizeRow(row)))
      .on('end', () => resolve(records))
      .on('error', (err) => reject(err));
  });
}

/**
 * Streams and parses an Excel (.xlsx) file using ExcelJS WorkbookReader
 */
 
async function parseExcel(fileStream) {
  const records = [];
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.read(fileStream);
  
  const worksheet = workbook.worksheets[0];
  if (!worksheet) return [];

  const headers = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) {
      row.eachCell((cell) => headers.push(cell.text));
    } else {
      const rawRowObj = {};
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const headerName = headers[colNumber - 1];
        if (headerName) {
          rawRowObj[headerName] = cell.text;
        }
      });
      records.push(normalizeRow(rawRowObj));
    }
  });

  return records;
}

/**
 * Public function to handle files based on their type and name
 * @param {string} fileId
 * @param {string} mimeType
 * @param {string} fileName - Added for readable architectural logs
 */
async function ingestFileData(fileId, mimeType, fileName) {
  try {
    let stream;
    
    if (mimeType === 'application/vnd.google-apps.spreadsheet') {
      console.log(`\n🔄 [Processing] Exporting Google Sheet: "${fileName}"...`);
      const response = await drive.files.export(
        { fileId, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
        { responseType: 'stream' }
      );
      stream = response.data;
      return await parseExcel(stream);

    } else if (mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
      console.log(`\n📥 [Processing] Downloading Excel File: "${fileName}"...`);
      const response = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'stream' });
      stream = response.data;
      return await parseExcel(stream);

    } else if (mimeType === 'text/csv') {
      console.log(`\n📥 [Processing] Downloading CSV File: "${fileName}"...`);
      const response = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'stream' });
      stream = response.data;
      return await parseCsv(stream);

    } else {
      console.log(`⚠️ [Skipped] Unsupported file format: "${fileName}" (${mimeType})`);
      return [];
    }
  } catch (error) {
    console.error(`🔴 [Error] Ingestion failed on file "${fileName}":`, error.message);
    throw error;
  }
}
async function logAndListAllFiles(folderId) {
  try {
    console.log(`\n--- Scanning Google Drive Folder [${folderId}] ---`);
    
    // Requesting files without restricting the mimeType so we see everything
    const response = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'files(id, name, mimeType)',
    });

    const files = response.data.files;

    if (!files || files.length === 0) {
      console.log('⚠️ No files found in this folder. Make sure files exist and permissions are shared.');
      return [];
    }

    console.log(`📊 Found ${files.length} file(s) total. Content breakdown:`);
    console.log('---------------------------------------------------------');

    // Loop through and log what we have
    files.forEach((file, index) => {
      let fileType = 'Unknown File Type';
      
      // Determine user-friendly file types based on Google MimeTypes
      if (file.mimeType === 'text/csv') {
        fileType = 'CSV Spreadsheet (.csv)';
      } else if (file.mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
        fileType = 'Excel Workbook (.xlsx)';
      } else if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
        fileType = 'Google Sheet (Cloud Native)';
      }

      console.log(`[File #${index + 1}] Name: "${file.name}" | Type: ${fileType} | ID: ${file.id}`);
    });
    console.log('---------------------------------------------------------\n');

    return files;
  } catch (error) {
    console.error('🔴 Error auditing folder contents:', error.message);
    throw error;
  }
}

module.exports = {
  parseCsvFile,
  logAndListAllFiles,
  ingestFileData
};