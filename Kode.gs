// ==================== KONFIGURASI ====================
const SPREADSHEET_ID = '15s_UbDKIoBsBKk247M5RJSGjpQD0timIXYetoLuLNT8';
const DRIVE_FOLDER_ID = '1WVbc7mkBi5CQaZ2ypn_Ixb0HdjRYzs2u';
const DOCX_FILE_ID = '1Ol2cbK8k19lyIgAgIB27GZE_96zlYGvi';

// Daftar field yang HANYA boleh diakses admin (tidak muncul di form upload user)
const RESTRICTED_FIELDS = ['role', 'no', 'nama', 'npm', 'prodi'];

// ==================== HALAMAN UTAMA ====================
function doGet(e) {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('Sistem Akademik Afirmasi FKIP UMN Al Washliyah')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ==================== HELPER FUNCTIONS ====================
function getSheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID).getActiveSheet();
}

function getHeaders() {
  const sheet = getSheet();
  const lastCol = sheet.getLastColumn();
  if (lastCol < 1) return [];
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  return headers.map(h => h.toString().trim());
}

function findHeaderIndex(headers, targetName) {
  const target = targetName.toLowerCase().trim();
  for (let i = 0; i < headers.length; i++) {
    if (headers[i].toLowerCase().trim() === target) {
      return i;
    }
  }
  return -1;
}

/**
 * Cek apakah field boleh diakses oleh user (untuk upload)
 * Field seperti ROLE, NO, NAMA, NPM, PRODI tidak boleh muncul di form upload user
 */
function isUserAccessibleField(fieldName) {
  if (!fieldName || fieldName.trim() === '') return false;
  const lower = fieldName.toLowerCase().trim();
  return RESTRICTED_FIELDS.indexOf(lower) === -1;
}

/**
 * Mengambil field yang boleh diupload user
 * Dimulai dari kolom E (index 4) dan mengecualikan field restricted
 */
function getUploadFields() {
  const headers = getHeaders();
  const uploadFields = [];
  for (let i = 4; i < headers.length; i++) {
    if (headers[i] && headers[i].trim() !== '' && isUserAccessibleField(headers[i])) {
      uploadFields.push({
        index: i,
        name: headers[i]
      });
    }
  }
  return uploadFields;
}

// ==================== AUTENTIKASI ====================
function loginUser(nama, npm) {
  try {
    const sheet = getSheet();
    const headers = getHeaders();
    const data = sheet.getDataRange().getValues();

    const namaIdx = findHeaderIndex(headers, 'nama');
    const npmIdx = findHeaderIndex(headers, 'npm');

    if (namaIdx === -1 || npmIdx === -1) {
      return { success: false, message: 'Header NAMA atau NPM tidak ditemukan di spreadsheet.' };
    }

    for (let i = 1; i < data.length; i++) {
      const rowNama = data[i][namaIdx].toString().trim().toLowerCase();
      const rowNpm = data[i][npmIdx].toString().trim();

      if (rowNama === nama.trim().toLowerCase() && rowNpm === npm.trim()) {
        // Cek apakah ini admin
        const roleIdx = findHeaderIndex(headers, 'role');
        let role = 'user';
        if (roleIdx !== -1 && data[i][roleIdx].toString().trim().toLowerCase() === 'admin') {
          role = 'admin';
        }

        // Cek apakah sudah pernah download form
        const formIdx = findHeaderIndex(headers, 'form sidang');
        let hasDownloaded = false;
        if (formIdx !== -1 && data[i][formIdx] && data[i][formIdx].toString().trim() !== '') {
          hasDownloaded = true;
        }

        // Ambil data prodi
        const prodiIdx = findHeaderIndex(headers, 'prodi');
        let prodi = '';
        if (prodiIdx !== -1) {
          prodi = data[i][prodiIdx].toString().trim();
        }

        return {
          success: true,
          role: role,
          nama: data[i][namaIdx].toString().trim(),
          npm: data[i][npmIdx].toString().trim(),
          prodi: prodi,
          row: i + 1,
          hasDownloaded: hasDownloaded,
          message: 'Login berhasil!'
        };
      }
    }

    return { success: false, message: 'Nama atau NPM tidak cocok. Silakan cek kembali.' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

function registerUser(nama, npm, prodi) {
  try {
    const sheet = getSheet();
    const headers = getHeaders();
    const data = sheet.getDataRange().getValues();

    const namaIdx = findHeaderIndex(headers, 'nama');
    const npmIdx = findHeaderIndex(headers, 'npm');
    const prodiIdx = findHeaderIndex(headers, 'prodi');

    if (namaIdx === -1 || npmIdx === -1 || prodiIdx === -1) {
      return { success: false, message: 'Header NAMA, NPM, atau PRODI tidak ditemukan di spreadsheet.' };
    }

    // Cek apakah NPM sudah terdaftar
    for (let i = 1; i < data.length; i++) {
      if (data[i][npmIdx].toString().trim() === npm.trim()) {
        return { success: false, message: 'NPM sudah terdaftar!' };
      }
    }

    // Tambah baris baru
    const newRow = sheet.getLastRow() + 1;
    sheet.getRange(newRow, 1).setValue(newRow - 1);
    sheet.getRange(newRow, namaIdx + 1).setValue(nama.trim());
    sheet.getRange(newRow, npmIdx + 1).setValue(npm.trim());
    sheet.getRange(newRow, prodiIdx + 1).setValue(prodi.trim());

    return { success: true, message: 'Pendaftaran berhasil! Silakan login.' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

// ==================== DOWNLOAD FORM SIDANG ====================
function getFormSidangFile() {
  try {
    const file = DriveApp.getFileById(DOCX_FILE_ID);
    const blob = file.getBlob();
    const base64 = Utilities.base64Encode(blob.getBytes());
    return {
      success: true,
      data: base64,
      fileName: 'Form_Sidang.docx',
      mimeType: blob.getContentType()
    };
  } catch (error) {
    return { success: false, message: 'Error mengambil file: ' + error.toString() };
  }
}

function markFormDownloaded(npm) {
  try {
    const sheet = getSheet();
    const headers = getHeaders();
    const data = sheet.getDataRange().getValues();
    const npmIdx = findHeaderIndex(headers, 'npm');
    const formIdx = findHeaderIndex(headers, 'form sidang');

    if (npmIdx === -1) return { success: false, message: 'Header NPM tidak ditemukan.' };

    for (let i = 1; i < data.length; i++) {
      if (data[i][npmIdx].toString().trim() === npm.trim()) {
        if (formIdx !== -1) {
          sheet.getRange(i + 1, formIdx + 1).setValue('Sudah Diunduh - ' + new Date().toLocaleString('id-ID'));
        }
        return { success: true };
      }
    }
    return { success: false, message: 'Data tidak ditemukan.' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

// ==================== UPLOAD FILE ====================
function uploadFile(base64Data, fileName, mimeType, npm, fieldName) {
  try {
    // Validasi tambahan: field tidak boleh restricted
    if (!isUserAccessibleField(fieldName)) {
      return { success: false, message: 'Field ini tidak diizinkan untuk diupload oleh user.' };
    }

    const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);

    // Buat subfolder per NPM jika belum ada
    let npmFolder;
    const npmFolders = folder.getFoldersByName(npm);
    if (npmFolders.hasNext()) {
      npmFolder = npmFolders.next();
    } else {
      npmFolder = folder.createFolder(npm);
    }

    // Decode base64 dan simpan file
    const decoded = Utilities.base64Decode(base64Data);
    const blob = Utilities.newBlob(decoded, mimeType, fileName);
    const file = npmFolder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    const fileUrl = file.getUrl();

    // Update spreadsheet
    const sheet = getSheet();
    const headers = getHeaders();
    const data = sheet.getDataRange().getValues();
    const npmIdx = findHeaderIndex(headers, 'npm');
    const fieldIdx = findHeaderIndex(headers, fieldName);

    if (npmIdx === -1) return { success: false, message: 'Header NPM tidak ditemukan.' };
    if (fieldIdx === -1) return { success: false, message: 'Header "' + fieldName + '" tidak ditemukan.' };

    for (let i = 1; i < data.length; i++) {
      if (data[i][npmIdx].toString().trim() === npm.trim()) {
        sheet.getRange(i + 1, fieldIdx + 1).setValue(fileUrl);
        return { success: true, message: 'File berhasil diupload!', url: fileUrl };
      }
    }

    return { success: false, message: 'NPM tidak ditemukan di spreadsheet.' };
  } catch (error) {
    return { success: false, message: 'Error upload: ' + error.toString() };
  }
}

// ==================== USER UPLOAD STATUS ====================
function getUserUploadStatus(npm) {
  try {
    const sheet = getSheet();
    const headers = getHeaders();
    const data = sheet.getDataRange().getValues();
    const npmIdx = findHeaderIndex(headers, 'npm');

    if (npmIdx === -1) return { success: false, message: 'Header NPM tidak ditemukan.' };

    for (let i = 1; i < data.length; i++) {
      if (data[i][npmIdx].toString().trim() === npm.trim()) {
        const status = {};
        // Hanya ambil field yang bisa diakses user (mulai dari kolom E, dan bukan restricted)
        for (let j = 4; j < headers.length; j++) {
          if (headers[j] && headers[j].trim() !== '' && isUserAccessibleField(headers[j])) {
            status[headers[j]] = data[i][j] ? data[i][j].toString() : '';
          }
        }
        return { success: true, status: status };
      }
    }
    return { success: false, message: 'NPM tidak ditemukan.' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

// ==================== ADMIN FUNCTIONS ====================
function getAllData(page, perPage, searchNpm, searchProdi) {
  try {
    const sheet = getSheet();
    const headers = getHeaders();
    const allData = sheet.getDataRange().getValues();

    const npmIdx = findHeaderIndex(headers, 'npm');
    const prodiIdx = findHeaderIndex(headers, 'prodi');

    let filteredData = [];
    for (let i = 1; i < allData.length; i++) {
      let match = true;

      if (searchNpm && searchNpm.trim() !== '') {
        if (npmIdx === -1 || !allData[i][npmIdx].toString().toLowerCase().includes(searchNpm.toLowerCase().trim())) {
          match = false;
        }
      }

      if (searchProdi && searchProdi.trim() !== '') {
        if (prodiIdx === -1 || !allData[i][prodiIdx].toString().toLowerCase().includes(searchProdi.toLowerCase().trim())) {
          match = false;
        }
      }

      if (match) {
        filteredData.push({
          row: i + 1,
          data: allData[i].map(cell => cell.toString())
        });
      }
    }

    const totalRows = filteredData.length;
    const totalPages = Math.ceil(totalRows / perPage);
    const startIdx = (page - 1) * perPage;
    const endIdx = Math.min(startIdx + perPage, totalRows);
    const pageData = filteredData.slice(startIdx, endIdx);

    return {
      success: true,
      headers: headers,
      data: pageData,
      totalRows: totalRows,
      totalPages: totalPages,
      currentPage: page
    };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

function deleteRow(rowNumber) {
  try {
    const sheet = getSheet();
    sheet.deleteRow(rowNumber);
    return { success: true, message: 'Data berhasil dihapus!' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

function updateCell(row, colIndex, value) {
  try {
    const sheet = getSheet();
    sheet.getRange(row, colIndex + 1).setValue(value);
    return { success: true, message: 'Data berhasil diupdate!' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

function addField(fieldName) {
  try {
    const sheet = getSheet();
    const lastCol = sheet.getLastColumn();
    sheet.getRange(1, lastCol + 1).setValue(fieldName.trim());
    return { success: true, message: 'Field "' + fieldName + '" berhasil ditambahkan!' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

function deleteField(colIndex) {
  try {
    const sheet = getSheet();
    sheet.deleteColumn(colIndex + 1);
    return { success: true, message: 'Field berhasil dihapus!' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

function renameField(colIndex, newName) {
  try {
    const sheet = getSheet();
    sheet.getRange(1, colIndex + 1).setValue(newName.trim());
    return { success: true, message: 'Field berhasil diubah!' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}

function addNewRow(rowData) {
  try {
    const sheet = getSheet();
    const headers = getHeaders();
    const newRow = sheet.getLastRow() + 1;

    // Set nomor
    sheet.getRange(newRow, 1).setValue(newRow - 1);

    for (let key in rowData) {
      const idx = findHeaderIndex(headers, key);
      if (idx !== -1) {
        sheet.getRange(newRow, idx + 1).setValue(rowData[key]);
      }
    }

    return { success: true, message: 'Data berhasil ditambahkan!' };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  }
}