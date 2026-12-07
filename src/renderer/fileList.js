window.FileList = (function () {
  const { escapeHtml, formatSize, formatDate, formatSpecDate, shortenName, getExtClass } = window.AppUtils;

  function parseVerNum(verStr) {
    if (!verStr) return [0];
    return verStr.replace(/^ver/i, '').split('.').map(n => parseInt(n, 10) || 0);
  }

  function compareFilesNewness(a, b) {
    const va = parseVerNum(a.version);
    const vb = parseVerNum(b.version);
    const len = Math.max(va.length, vb.length);
    for (let i = 0; i < len; i++) {
      const diff = (vb[i] || 0) - (va[i] || 0);
      if (diff !== 0) return diff;
    }
    const da = a.specDate || '';
    const db = b.specDate || '';
    if (db !== da) return db.localeCompare(da);
    return (b.modified || '').localeCompare(a.modified || '');
  }

  function getSpecGroupKey(f) {
    const dir = f.dirPath || (f.path ? f.path.replace(/[\\/][^\\/]+$/, '') : '');
    const base = f.name
      .replace(/^\(배포용\)\s*/i, '')
      .replace(/[_ ]*Ver[\d.]+/gi, '')
      .replace(/[_ ]*\d{8}/g, '')
      .replace(/\.(xlsx|xls|pdf|pptx)$/i, '')
      .trim()
      .toLowerCase();
    return `${dir}::${base}::${f.extension}`;
  }

  function applyFileFilters(files, state) {
    let list = files.filter(f => ['.xlsx', '.xls', '.pptx', '.pdf'].includes(f.extension));
    if (state.xlsxOnly) {
      list = list.filter(f => f.extension === '.xlsx' || f.extension === '.xls');
    }
    if (state.latestOnly) {
      const groups = new Map();
      for (const f of list) {
        const key = getSpecGroupKey(f);
        const existing = groups.get(key);
        if (!existing || compareFilesNewness(f, existing) < 0) {
          groups.set(key, f);
        }
      }
      list = [...groups.values()];
    }
    return list;
  }

  function renderFileList(files, state, onOpenExcel, isGlobal = false) {
    const tbody = document.getElementById('fileTableBody');
    const fileCount = document.getElementById('fileCount');
    const fileListTitle = document.getElementById('fileListTitle');
    tbody.innerHTML = '';

    const filtered = applyFileFilters(files, state);
    fileCount.textContent = filtered.length;
    fileListTitle.textContent = isGlobal ? 'Global Search Results (All Sites)' : 'Files';

    if (filtered.length === 0) {
      const hint = isGlobal
        ? 'Try a different equipment, site, or vendor keyword, or turn off active filters.'
        : 'Select another folder from the tree or turn off active filters.';
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="state-title">No matching files</div><div class="state-hint">${hint}</div></div></td></tr>`;
      return;
    }

    for (let i = 0; i < filtered.length; i++) {
      const f = filtered[i];
      const tr = document.createElement('tr');
      tr.setAttribute('tabindex', '0');
      if (i === state.selectedFileIndex) tr.classList.add('selected');

      const tdIcon = document.createElement('td');
      tdIcon.className = 'col-icon';
      tdIcon.innerHTML = `<span class="file-ext ${getExtClass(f.extension)}">${f.extension.replace('.', '')}</span>`;
      tr.appendChild(tdIcon);

      const tdName = document.createElement('td');
      tdName.className = 'col-name';
      const bilingual = containsKorean(f.name) ? translateKorean(f.name) : null;
      let nameHtml = `<div class="file-name">${escapeHtml(shortenName(f.name))}</div>`;
      if (bilingual && state.translationMode !== 'original') {
        nameHtml += `<span class="file-name-kr">${escapeHtml(bilingual)}</span>`;
      }
      if (isGlobal && f.relativePath) {
        const relDisplay = containsKorean(f.relativePath) ? (translateKorean(f.relativePath) || f.relativePath) : f.relativePath;
        nameHtml += `<span class="file-path-sub">${escapeHtml(relDisplay)}</span>`;
      }
      tdName.innerHTML = nameHtml;
      tdName.title = f.path || f.name;
      tr.appendChild(tdName);

      const tdVer = document.createElement('td');
      tdVer.className = 'col-ver';
      tdVer.textContent = f.version || '-';
      tr.appendChild(tdVer);

      const tdVendor = document.createElement('td');
      tdVendor.className = 'col-vendor';
      tdVendor.textContent = f.vendor || '-';
      tr.appendChild(tdVendor);

      const tdDate = document.createElement('td');
      tdDate.className = 'col-date';
      tdDate.textContent = f.specDate ? formatSpecDate(f.specDate) : formatDate(f.modified);
      tr.appendChild(tdDate);

      const tdSize = document.createElement('td');
      tdSize.className = 'col-size';
      tdSize.textContent = formatSize(f.size);
      tr.appendChild(tdSize);

      function openRow() {
        state.selectedFileIndex = i;
        tbody.querySelectorAll('tr.selected').forEach(el => el.classList.remove('selected'));
        tr.classList.add('selected');
        if (f.extension === '.xlsx' || f.extension === '.xls') {
          onOpenExcel(f.path, f.name);
        } else {
          window.api.openExternal(f.path);
        }
      }

      tr.addEventListener('click', openRow);
      tr.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openRow();
        }
      });
      tr.addEventListener('dblclick', () => window.api.openExternal(f.path));
      tbody.appendChild(tr);
    }
  }

  return { renderFileList };
})();
