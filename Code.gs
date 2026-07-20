function doPost(e) {
  var action = e.parameter.action;
  var data = e.parameter.data ? JSON.parse(e.parameter.data) : {};
  var result = {};

  try {
    if (action === 'loginUser') {
      result = loginUser(data.nama, data.npm);
    } else if (action === 'registerUser') {
      result = registerUser(data.nama, data.npm, data.prodi);
    } else if (action === 'getFormSidangFile') {
      result = getFormSidangFile();
    } else if (action === 'markFormDownloaded') {
      result = markFormDownloaded(data.npm);
    } else if (action === 'getUploadFields') {
      result = getUploadFields();
    } else if (action === 'getUserUploadStatus') {
      result = getUserUploadStatus(data.npm);
    } else if (action === 'uploadFile') {
      result = uploadFile(data.base64, data.fileName, data.mimeType, data.npm, data.fieldName);
    } else if (action === 'getAllData') {
      result = getAllData(data.page, data.limit, data.searchNpm, data.searchProdi);
    } else if (action === 'updateCell') {
      result = updateCell(data.row, data.col, data.value);
    } else if (action === 'deleteRow') {
      result = deleteRow(data.row);
    } else if (action === 'addField') {
      result = addField(data.fieldName);
    } else if (action === 'renameField') {
      result = renameField(data.colIdx, data.newName);
    } else if (action === 'deleteField') {
      result = deleteField(data.colIdx);
    } else if (action === 'getHeaders') {
      result = getHeaders();
    } else if (action === 'addNewRow') {
      result = addNewRow(data.rowData);
    }
  } catch (err) {
    result = { success: false, message: err.toString() };
  }

  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}
