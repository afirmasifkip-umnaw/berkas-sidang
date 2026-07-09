<script>
// ==================== STATE ====================
let currentUser = null;
let currentPage = 1;
let searchTimeout = null;

// ==================== UTILITY FUNCTIONS ====================
function showLoading(text) {
  const overlay = document.getElementById('loadingOverlay');
  const spinnerText = overlay.querySelector('.spinner-text');
  if (text) spinnerText.textContent = text;
  else spinnerText.textContent = 'Memproses...';
  overlay.style.display = 'flex';
}

function hideLoading() {
  document.getElementById('loadingOverlay').style.display = 'none';
}

function showToast(message, type) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast ' + type + ' show';
  setTimeout(() => {
    toast.classList.remove('show');
  }, 4000);
}

function showSection(sectionId) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(sectionId);
  if (target) {
    target.classList.add('active');
    target.style.animation = 'none';
    target.offsetHeight; // trigger reflow
    target.style.animation = 'fadeIn 0.5s ease';
  }
}

function closeModal(modalId) {
  document.getElementById(modalId).style.display = 'none';
}

// ==================== DARK MODE ====================
function toggleDarkMode() {
  document.body.classList.toggle('dark-mode');
  const icon = document.getElementById('darkIcon');
  if (document.body.classList.contains('dark-mode')) {
    icon.className = 'fas fa-sun';
    localStorage.setItem('darkMode', 'true');
  } else {
    icon.className = 'fas fa-moon';
    localStorage.setItem('darkMode', 'false');
  }
}

// Init dark mode from localStorage
(function() {
  if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
    setTimeout(() => {
      document.getElementById('darkIcon').className = 'fas fa-sun';
    }, 0);
  }
})();

// ==================== USER LOGIN ====================
function userLogin() {
  const nama = document.getElementById('loginNama').value.trim();
  const npm = document.getElementById('loginNpm').value.trim();

  if (!nama || !npm) {
    showToast('Mohon isi semua field!', 'warning');
    return;
  }

  showLoading('Memverifikasi login...');
  google.script.run
    .withSuccessHandler(function(result) {
      hideLoading();
      if (result.success) {
        if (result.role === 'admin') {
          showToast('Akun ini adalah admin. Gunakan login admin.', 'warning');
          return;
        }
        currentUser = result;
        showToast('Selamat datang, ' + result.nama + '!', 'success');
        setupUserDashboard();
      } else {
        showToast(result.message, 'error');
      }
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Terjadi kesalahan: ' + error.message, 'error');
    })
    .loginUser(nama, npm);
}

// ==================== REGISTER ====================
function registerUser() {
  const nama = document.getElementById('regNama').value.trim();
  const npm = document.getElementById('regNpm').value.trim();
  const prodi = document.getElementById('regProdi').value.trim();

  if (!nama || !npm || !prodi) {
    showToast('Mohon isi semua field!', 'warning');
    return;
  }

  showLoading('Mendaftarkan akun...');
  google.script.run
    .withSuccessHandler(function(result) {
      hideLoading();
      if (result.success) {
        showToast(result.message, 'success');
        document.getElementById('regNama').value = '';
        document.getElementById('regNpm').value = '';
        document.getElementById('regProdi').value = '';
        showSection('sectionUserLogin');
      } else {
        showToast(result.message, 'error');
      }
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Terjadi kesalahan: ' + error.message, 'error');
    })
    .registerUser(nama, npm, prodi);
}

// ==================== ADMIN LOGIN ====================
function adminLogin() {
  const nama = document.getElementById('adminNama').value.trim();
  const npm = document.getElementById('adminNpm').value.trim();

  if (!nama || !npm) {
    showToast('Mohon isi semua field!', 'warning');
    return;
  }

  showLoading('Memverifikasi admin...');
  google.script.run
    .withSuccessHandler(function(result) {
      hideLoading();
      if (result.success) {
        if (result.role !== 'admin') {
          showToast('Akun ini bukan admin. Gunakan login mahasiswa.', 'warning');
          return;
        }
        currentUser = result;
        showToast('Selamat datang Admin ' + result.nama + '!', 'success');
        document.getElementById('userInfo').style.display = 'flex';
        document.getElementById('userNameDisplay').textContent = 'Admin: ' + result.nama;
        showSection('sectionAdminDashboard');
        loadAdminData(1);
      } else {
        showToast(result.message, 'error');
      }
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Terjadi kesalahan: ' + error.message, 'error');
    })
    .loginUser(nama, npm);
}

// ==================== SETUP USER DASHBOARD ====================
function setupUserDashboard() {
  document.getElementById('userInfo').style.display = 'flex';
  document.getElementById('userNameDisplay').textContent = currentUser.nama;
  document.getElementById('dashNama').textContent = currentUser.nama;
  document.getElementById('dashNpm').textContent = currentUser.npm;
  document.getElementById('dashProdi').textContent = currentUser.prodi;

  const btnDownload = document.getElementById('btnDownload');
  const btnUpload = document.getElementById('btnUpload');

  if (currentUser.hasDownloaded) {
    btnDownload.innerHTML = '<i class="fas fa-check-circle"></i> Sudah Diunduh';
    btnDownload.disabled = false;
    btnUpload.disabled = false;
  } else {
    btnDownload.innerHTML = '<i class="fas fa-download"></i> Download';
    btnDownload.disabled = false;
    btnUpload.disabled = true;
  }

  showSection('sectionUserDashboard');
}

// ==================== DOWNLOAD FORM SIDANG ====================
function downloadFormSidang() {
  showLoading('Mengunduh Form Sidang...');
  google.script.run
    .withSuccessHandler(function(result) {
      if (result.success) {
        // Create download link
        const byteCharacters = atob(result.data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: result.mimeType });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = result.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // Mark as downloaded
        google.script.run
          .withSuccessHandler(function(markResult) {
            hideLoading();
            if (markResult.success) {
              currentUser.hasDownloaded = true;
              document.getElementById('btnDownload').innerHTML = '<i class="fas fa-check-circle"></i> Sudah Diunduh';
              document.getElementById('btnUpload').disabled = false;
              showToast('Form Sidang berhasil diunduh!', 'success');
            }
          })
          .withFailureHandler(function(err) {
            hideLoading();
            showToast('File terunduh, tapi gagal update status.', 'warning');
            // Still enable upload
            currentUser.hasDownloaded = true;
            document.getElementById('btnUpload').disabled = false;
          })
          .markFormDownloaded(currentUser.npm);
      } else {
        hideLoading();
        showToast(result.message, 'error');
      }
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Gagal mengunduh: ' + error.message, 'error');
    })
    .getFormSidangFile();
}

// ==================== UPLOAD FORM ====================
function openUploadForm() {
  showLoading('Memuat form upload...');

  // Get upload fields and current status
  google.script.run
    .withSuccessHandler(function(fields) {
      google.script.run
        .withSuccessHandler(function(statusResult) {
          hideLoading();
          buildUploadForm(fields, statusResult.success ? statusResult.status : {});
          document.getElementById('uploadModal').style.display = 'flex';
        })
        .withFailureHandler(function(err) {
          hideLoading();
          buildUploadForm(fields, {});
          document.getElementById('uploadModal').style.display = 'flex';
        })
        .getUserUploadStatus(currentUser.npm);
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Gagal memuat form: ' + error.message, 'error');
    })
    .getUploadFields();
}

function buildUploadForm(fields, status) {
  const container = document.getElementById('uploadFormBody');
  container.innerHTML = '';

  if (fields.length === 0) {
    container.innerHTML = '<p style="text-align:center;color:var(--text-muted);">Tidak ada field upload yang tersedia.</p>';
    return;
  }

  fields.forEach(function(field, idx) {
    const isUploaded = status[field.name] && status[field.name].trim() !== '' && !status[field.name].includes('Sudah Diunduh');
    const card = document.createElement('div');
    card.className = 'upload-field-card';
    card.innerHTML = `
      <div class="field-header">
        <span class="field-name"><i class="fas fa-file-alt"></i> ${field.name}</span>
        <span class="field-status ${isUploaded ? 'status-uploaded' : 'status-pending'}">
          ${isUploaded ? '<i class="fas fa-check"></i> Uploaded' : '<i class="fas fa-clock"></i> Pending'}
        </span>
      </div>
      ${isUploaded ? '<p style="font-size:11px;color:var(--text-muted);margin-bottom:8px;"><a href="' + status[field.name] + '" target="_blank"><i class="fas fa-external-link-alt"></i> Lihat file</a></p>' : ''}
      <input type="file" id="uploadFile_${idx}" data-field="${field.name}" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xlsx,.xls">
      <div class="upload-btn-row">
        <button class="btn-primary btn-sm" onclick="uploadSingleFile(${idx}, '${field.name.replace(/'/g, "\\'")}')">
          <i class="fas fa-upload"></i> Upload
        </button>
        <span id="uploadStatus_${idx}" style="font-size:11px;color:var(--text-muted);"></span>
      </div>
    `;
    container.appendChild(card);
  });
}

function uploadSingleFile(idx, fieldName) {
  const fileInput = document.getElementById('uploadFile_' + idx);
  const statusSpan = document.getElementById('uploadStatus_' + idx);

  if (!fileInput.files || fileInput.files.length === 0) {
    showToast('Pilih file terlebih dahulu!', 'warning');
    return;
  }

  const file = fileInput.files[0];
  const maxSize = 10 * 1024 * 1024; // 10MB

  if (file.size > maxSize) {
    showToast('Ukuran file maksimal 10MB!', 'warning');
    return;
  }

  statusSpan.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengupload...';
  statusSpan.style.color = 'var(--primary)';

  const reader = new FileReader();
  reader.onload = function(e) {
    const base64 = e.target.result.split(',')[1];
    google.script.run
      .withSuccessHandler(function(result) {
        if (result.success) {
          statusSpan.innerHTML = '<i class="fas fa-check-circle"></i> Berhasil!';
          statusSpan.style.color = 'var(--success)';
          showToast(result.message, 'success');
          
          // Update the card status
          const card = fileInput.closest('.upload-field-card');
          const statusBadge = card.querySelector('.field-status');
          statusBadge.className = 'field-status status-uploaded';
          statusBadge.innerHTML = '<i class="fas fa-check"></i> Uploaded';
        } else {
          statusSpan.innerHTML = '<i class="fas fa-times-circle"></i> Gagal';
          statusSpan.style.color = 'var(--danger)';
          showToast(result.message, 'error');
        }
      })
      .withFailureHandler(function(error) {
        statusSpan.innerHTML = '<i class="fas fa-times-circle"></i> Error';
        statusSpan.style.color = 'var(--danger)';
        showToast('Error: ' + error.message, 'error');
      })
      .uploadFile(base64, file.name, file.type, currentUser.npm, fieldName);
  };

  reader.readAsDataURL(file);
}

function closeUploadModal() {
  document.getElementById('uploadModal').style.display = 'none';
}

// ==================== ADMIN FUNCTIONS ====================
function loadAdminData(page) {
  currentPage = page || 1;
  const searchNpm = document.getElementById('searchNpm').value;
  const searchProdi = document.getElementById('searchProdi').value;

  showLoading('Memuat data...');
  google.script.run
    .withSuccessHandler(function(result) {
      hideLoading();
      if (result.success) {
        renderAdminTable(result);
        renderPagination(result);
      } else {
        showToast(result.message, 'error');
      }
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Error: ' + error.message, 'error');
    })
    .getAllData(currentPage, 10, searchNpm, searchProdi);
}

function renderAdminTable(result) {
  const thead = document.getElementById('adminTableHead');
  const tbody = document.getElementById('adminTableBody');

  // Headers
  let headHtml = '<tr>';
  result.headers.forEach(function(h, idx) {
    const canManage = idx >= 4; // Kolom E dan seterusnya bisa dikelola
    headHtml += `<th>${h}`;
    if (canManage) {
      headHtml += `
        <span class="th-actions">
          <button class="btn-th edit-th" onclick="editFieldName(${idx}, '${h.replace(/'/g, "\\'")}')" title="Rename">
            <i class="fas fa-pen"></i>
          </button>
          <button class="btn-th delete-th" onclick="deleteFieldConfirm(${idx}, '${h.replace(/'/g, "\\'")}')" title="Hapus">
            <i class="fas fa-trash"></i>
          </button>
        </span>`;
    }
    headHtml += '</th>';
  });
  headHtml += '<th>Aksi</th></tr>';
  thead.innerHTML = headHtml;

  // Body
  if (result.data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${result.headers.length + 1}" style="text-align:center;padding:30px;color:var(--text-muted);">
      <i class="fas fa-inbox" style="font-size:30px;display:block;margin-bottom:10px;"></i>
      Tidak ada data ditemukan
    </td></tr>`;
    return;
  }

  let bodyHtml = '';
  result.data.forEach(function(item) {
    bodyHtml += '<tr>';
    item.data.forEach(function(cell, colIdx) {
      const displayCell = cell.length > 30 ? cell.substring(0, 30) + '...' : cell;
      if (cell.startsWith('http')) {
        bodyHtml += `<td><a href="${cell}" target="_blank" class="cell-link"><i class="fas fa-link"></i> Link</a></td>`;
      } else {
        bodyHtml += `<td title="${cell}" ondblclick="editCell(${item.row}, ${colIdx}, '${cell.replace(/'/g, "\\'").replace(/\n/g, ' ')}')">${displayCell}</td>`;
      }
    });
    bodyHtml += `<td class="row-actions">
      <button class="btn-icon edit" onclick="editRowPrompt(${item.row})" title="Edit"><i class="fas fa-pen"></i></button>
      <button class="btn-icon delete" onclick="deleteRowConfirm(${item.row})" title="Hapus"><i class="fas fa-trash"></i></button>
    </td></tr>`;
  });
  tbody.innerHTML = bodyHtml;
}

function renderPagination(result) {
  const container = document.getElementById('paginationContainer');
  if (result.totalPages <= 1) {
    container.innerHTML = `<span class="page-info">Menampilkan ${result.totalRows} data</span>`;
    return;
  }

  let html = '';

  // Previous button
  html += `<button ${result.currentPage <= 1 ? 'disabled' : ''} onclick="loadAdminData(${result.currentPage - 1})">
    <i class="fas fa-chevron-left"></i>
  </button>`;

  // Page numbers
  const maxVisible = 5;
  let startPage = Math.max(1, result.currentPage - Math.floor(maxVisible / 2));
  let endPage = Math.min(result.totalPages, startPage + maxVisible - 1);
  if (endPage - startPage < maxVisible - 1) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  if (startPage > 1) {
    html += `<button onclick="loadAdminData(1)">1</button>`;
    if (startPage > 2) html += `<button disabled>...</button>`;
  }

  for (let i = startPage; i <= endPage; i++) {
    html += `<button class="${i === result.currentPage ? 'active-page' : ''}" onclick="loadAdminData(${i})">${i}</button>`;
  }

  if (endPage < result.totalPages) {
    if (endPage < result.totalPages - 1) html += `<button disabled>...</button>`;
    html += `<button onclick="loadAdminData(${result.totalPages})">${result.totalPages}</button>`;
  }

  // Next button
  html += `<button ${result.currentPage >= result.totalPages ? 'disabled' : ''} onclick="loadAdminData(${result.currentPage + 1})">
    <i class="fas fa-chevron-right"></i>
  </button>`;

  html += `<span class="page-info">${result.totalRows} data total</span>`;

  container.innerHTML = html;
}

// ==================== SEARCH ====================
function debounceSearch() {
  if (searchTimeout) clearTimeout(searchTimeout);
  searchTimeout = setTimeout(function() {
    loadAdminData(1);
  }, 500);
}

function clearSearch() {
  document.getElementById('searchNpm').value = '';
  document.getElementById('searchProdi').value = '';
  loadAdminData(1);
}

// ==================== EDIT CELL ====================
let editingRow = null;
let editingCol = null;

function editCell(row, colIdx, currentValue) {
  editingRow = row;
  editingCol = colIdx;
  document.getElementById('editCellLabel').textContent = 'Edit nilai:';
  document.getElementById('editCellValue').value = currentValue;
  document.getElementById('editCellModal').style.display = 'flex';
}

function saveEditCell() {
  const value = document.getElementById('editCellValue').value;
  showLoading('Menyimpan...');
  google.script.run
    .withSuccessHandler(function(result) {
      hideLoading();
      closeModal('editCellModal');
      if (result.success) {
        showToast(result.message, 'success');
        loadAdminData(currentPage);
      } else {
        showToast(result.message, 'error');
      }
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Error: ' + error.message, 'error');
    })
    .updateCell(editingRow, editingCol, value);
}

function editRowPrompt(row) {
  // Use editCell for simplicity - double click on cell to edit
  showToast('Klik dua kali pada sel untuk mengedit data.', 'info');
}

// ==================== DELETE ROW ====================
function deleteRowConfirm(row) {
  if (confirm('Apakah Anda yakin ingin menghapus baris ini?')) {
    showLoading('Menghapus data...');
    google.script.run
      .withSuccessHandler(function(result) {
        hideLoading();
        if (result.success) {
          showToast(result.message, 'success');
          loadAdminData(currentPage);
        } else {
          showToast(result.message, 'error');
        }
      })
      .withFailureHandler(function(error) {
        hideLoading();
        showToast('Error: ' + error.message, 'error');
      })
      .deleteRow(row);
  }
}

// ==================== FIELD MANAGEMENT ====================
function showAddFieldModal() {
  document.getElementById('newFieldName').value = '';
  document.getElementById('addFieldModal').style.display = 'flex';
}

function addNewField() {
  const fieldName = document.getElementById('newFieldName').value.trim();
  if (!fieldName) {
    showToast('Nama field tidak boleh kosong!', 'warning');
    return;
  }

  showLoading('Menambah field...');
  google.script.run
    .withSuccessHandler(function(result) {
      hideLoading();
      closeModal('addFieldModal');
      if (result.success) {
        showToast(result.message, 'success');
        loadAdminData(currentPage);
      } else {
        showToast(result.message, 'error');
      }
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Error: ' + error.message, 'error');
    })
    .addField(fieldName);
}

function editFieldName(colIdx, currentName) {
  const newName = prompt('Ubah nama field "' + currentName + '" menjadi:', currentName);
  if (newName && newName.trim() !== '' && newName.trim() !== currentName) {
    showLoading('Mengubah nama field...');
    google.script.run
      .withSuccessHandler(function(result) {
        hideLoading();
        if (result.success) {
          showToast(result.message, 'success');
          loadAdminData(currentPage);
        } else {
          showToast(result.message, 'error');
        }
      })
      .withFailureHandler(function(error) {
        hideLoading();
        showToast('Error: ' + error.message, 'error');
      })
      .renameField(colIdx, newName.trim());
  }
}

function deleteFieldConfirm(colIdx, fieldName) {
  if (confirm('Hapus field "' + fieldName + '"? Semua data di kolom ini akan hilang!')) {
    showLoading('Menghapus field...');
    google.script.run
      .withSuccessHandler(function(result) {
        hideLoading();
        if (result.success) {
          showToast(result.message, 'success');
          loadAdminData(currentPage);
        } else {
          showToast(result.message, 'error');
        }
      })
      .withFailureHandler(function(error) {
        hideLoading();
        showToast('Error: ' + error.message, 'error');
      })
      .deleteField(colIdx);
  }
}

// ==================== ADD ROW ====================
function showAddRowModal() {
  showLoading('Memuat fields...');
  google.script.run
    .withSuccessHandler(function(headers) {
      hideLoading();
      const body = document.getElementById('addRowBody');
      body.innerHTML = '';

      headers.forEach(function(h, idx) {
        if (idx === 0) return; // Skip NO/index kolom
        if (idx >= 4) return; // Skip kolom upload, hanya NAMA, NPM, PRODI
        const div = document.createElement('div');
        div.className = 'input-group';
        div.innerHTML = `
          <label>${h}</label>
          <input type="text" id="newRow_${idx}" placeholder="Masukkan ${h}">
        `;
        body.appendChild(div);
      });

      document.getElementById('addRowModal').style.display = 'flex';
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Error: ' + error.message, 'error');
    })
    .getHeaders();
}

function saveNewRow() {
  showLoading('Memuat headers...');
  google.script.run
    .withSuccessHandler(function(headers) {
      const rowData = {};
      let valid = true;

      headers.forEach(function(h, idx) {
        if (idx === 0 || idx >= 4) return;
        const input = document.getElementById('newRow_' + idx);
        if (input) {
          if (!input.value.trim()) {
            valid = false;
          }
          rowData[h] = input.value.trim();
        }
      });

      if (!valid) {
        hideLoading();
        showToast('Semua field harus diisi!', 'warning');
        return;
      }

      google.script.run
        .withSuccessHandler(function(result) {
          hideLoading();
          closeModal('addRowModal');
          if (result.success) {
            showToast(result.message, 'success');
            loadAdminData(currentPage);
          } else {
            showToast(result.message, 'error');
          }
        })
        .withFailureHandler(function(error) {
          hideLoading();
          showToast('Error: ' + error.message, 'error');
        })
        .addNewRow(rowData);
    })
    .withFailureHandler(function(error) {
      hideLoading();
      showToast('Error: ' + error.message, 'error');
    })
    .getHeaders();
}

// ==================== LOGOUT ====================
function logout() {
  currentUser = null;
  document.getElementById('userInfo').style.display = 'none';
  document.getElementById('userNameDisplay').textContent = '';

  // Reset login forms
  document.getElementById('loginNama').value = '';
  document.getElementById('loginNpm').value = '';
  document.getElementById('adminNama').value = '';
  document.getElementById('adminNpm').value = '';

  // Reset upload button
  document.getElementById('btnUpload').disabled = true;
  document.getElementById('btnDownload').innerHTML = '<i class="fas fa-download"></i> Download';

  showToast('Berhasil logout!', 'info');
  showSection('sectionHome');
}

// ==================== KEYBOARD SHORTCUTS ====================
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    // Close any open modal
    document.querySelectorAll('.modal').forEach(function(modal) {
      modal.style.display = 'none';
    });
  }
});

// Close modal when clicking outside
document.addEventListener('click', function(e) {
  if (e.target.classList.contains('modal')) {
    e.target.style.display = 'none';
  }
});
</script>
