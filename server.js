require('dotenv').config();
const {parseCsvFile,logAndListAllFiles,ingestFileData} = require('./src/services/gdriveService');

// Replace this with your actual Google Drive Folder ID from your browser URL string
const TEST_FOLDER_ID = "1OK5ak84YcU4jvLLf__r5W0kZQjtfdKOR";

async function testUniversalIngestion() {
  try {
    // Test File 1: Google Sheet
    const file1 = {
      id: '1nBu47vvHIumv4oXeC_0CHSy6DVr59KkIr5WpnU4wADA',
      name: 'wix agencies',
      mimeType: 'application/vnd.google-apps.spreadsheet'
    };

    // Test File 2: Native Excel Sheet
    const file2 = {
      id: '1n9awrcibMOR-MXPsxc-PAbHq4ylXAWPA',
      name: 'uk_business_leads_outreach.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    };

    // Run Test 1
    const cloudRecords = await ingestFileData(file1.id, file1.mimeType, file1.name);
    console.log(`✅ [Success] "${file1.name}" parser finished. Extracted ${cloudRecords.length} records.`);
    console.log('Sample Data:', cloudRecords.slice(0, 2));

    // Run Test 2
    const excelRecords = await ingestFileData(file2.id, file2.mimeType, file2.name);
    console.log(`✅ [Success] "${file2.name}" parser finished. Extracted ${excelRecords.length} records.`);
    console.log('Sample Data:', excelRecords.slice(0, 2));

  } catch (err) {
    console.error('System run encountered an unexpected halt:', err);
  }
}

async function runFolderAudit() {
  try {
    const allFiles = await logAndListAllFiles(TEST_FOLDER_ID);
    
    // Filter out only the files our system will care about processing
    const processableFiles = allFiles.filter(file => 
      file.mimeType === 'text/csv' || 
      file.mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    
    console.log(`Ready to proceed! Out of those files, ${processableFiles.length} can be safely processed by our ingestion layer.`);

  } catch (err) {
    console.error('Audit failed to execute:', err);
  }
}

// runFolderAudit();
testUniversalIngestion();

// testIngestion();