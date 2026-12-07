window.ExcelViewer = (function () {
  const { escapeHtml, shortenName, colLetter } = window.AppUtils;

  let findMatches = [];
  let findActiveIndex = -1;
  let renderGeneration = 0;

  function getSkipHowToWriteRows(data, merges) {
    const skipRows = new Set();
    const scanLimit = Math.min(data.length, 8);
    const howToWritePattern = /하단\s*작성\s*방법|작성\s*방법|작성방법|작성\s*요령|how\s*to\s*write/i;

    for (let r = 0; r < scanLimit; r++) {
      const row = data[r] || [];
      if (row.some(cell => cell && howToWritePattern.test(cell))) {
        skipRows.add(r);
        for (const m of merges) {
          if (m.startRow <= r && m.endRow >= r && m.endRow < 10) {
            for (let mr = m.startRow; mr <= m.endRow; mr++) skipRows.add(mr);
          }
        }
      }
    }
    return skipRows;
  }

  function detectHeaderEndRow(data, merges, skipRows, freezeHeader) {
    if (!freezeHeader || data.length === 0) return -1;
    const scanLimit = Math.min(data.length, 8);
    let headerStart = -1;
    let headerEnd = -1;

    const headerKeywords = /^(no\.?|seq(uence)?|direction|data|type|length|address|description|remarks?|note|item|name|category|version|date|author|subject|state|level|code|array|내용|비고|구분|주체|적용|번호|항목|설명|설비|태그|단위|대응여부)$/i;
    const dataRowPattern = /^\d+\.\d+(\.\d+)?\s*\[|^(E\s*->\s*H|H\s*->\s*E|Host|EQP|Trigger|Main\s+Mixer|COMM\s+ON)$/i;

    for (let r = 0; r < scanLimit; r++) {
      if (skipRows.has(r)) continue;
      const row = data[r] || [];

      // Stop once we enter data rows so section/item rows are never frozen as headers.
      if (row.some(cell => cell && dataRowPattern.test(cell.replace(/\s+/g, ' ').trim()))) break;

      let keywordHits = 0;
      for (const cell of row) {
        const val = (cell || '').replace(/\s+/g, ' ').trim();
        if (val && (headerKeywords.test(val) || /specification data list|data name|sequence|data description|alarm id|gmes|reason not supported|opc ua/i.test(val))) {
          keywordHits++;
        }
      }

      if (keywordHits >= 2) {
        if (headerStart === -1) headerStart = r;
        headerEnd = r;
      } else if (headerStart !== -1) {
        break;
      }
    }

    if (headerEnd === -1) return -1;

    // Expand across multi-row merged column headers (e.g. Sequence spanning rows 3-4).
    let changed = true;
    while (changed) {
      changed = false;
      for (const m of merges) {
        if (m.startRow >= headerStart && m.startRow <= headerEnd && m.endRow > headerEnd && m.endRow < 8) {
          headerEnd = m.endRow;
          changed = true;
        }
      }
    }
    return headerEnd;
  }

  function applyCellTranslation(td, original, translated, translationMode) {
    if (translationMode === 'translated') {
      td.classList.remove('has-translation');
      td.textContent = translated;
      td.title = original;
    } else {
      td.classList.add('has-translation');
      td.textContent = original;
      const span = document.createElement('span');
      span.className = 'cell-translation';
      span.textContent = translated;
      td.appendChild(span);
    }
  }

  async function openExcel(filePath, fileName, state) {
    const fileListPanel = document.getElementById('fileListPanel');
    const excelViewerPanel = document.getElementById('excelViewerPanel');
    const excelLoading = document.getElementById('excelLoading');
    const excelThead = document.getElementById('excelThead');
    const excelTbody = document.getElementById('excelTbody');
    const sheetTabs = document.getElementById('sheetTabs');
    const statusLeft = document.getElementById('statusLeft');
    const viewerFileNameEl = document.getElementById('viewerFileName');

    state.currentExcelPath = filePath;
    fileListPanel.style.display = 'none';
    excelViewerPanel.style.display = 'flex';
    excelViewerPanel.style.flex = '1';

    const translatedName = containsKorean(fileName) ? (translateKorean(fileName) || fileName) : fileName;
    viewerFileNameEl.textContent = state.translationMode === 'original' ? shortenName(fileName) : shortenName(translatedName);
    viewerFileNameEl.title = fileName;

    excelLoading.style.display = 'flex';
    excelThead.innerHTML = '';
    excelTbody.innerHTML = '';
    document.getElementById('sheetMediaPanel').style.display = 'none';
    statusLeft.textContent = `Opening ${fileName}...`;

    const data = await window.api.readExcel(filePath);
    excelLoading.style.display = 'none';

    if (data.error) {
      excelTbody.innerHTML = `<tr><td><div class="error-state"><div class="state-title">Unable to open workbook</div><div class="state-hint">${escapeHtml(data.error)}. Try opening the file in Excel or check file permissions.</div></div></td></tr>`;
      statusLeft.textContent = 'Error opening file';
      return;
    }

    state.currentExcelData = data;
    sheetTabs.innerHTML = '';
    const tabTextsToTranslate = [];

    for (let idx = 0; idx < data.sheetNames.length; idx++) {
      const name = data.sheetNames[idx];
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'sheet-tab';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      tab.dataset.sheet = name;

      const sheetMedia = data.sheets[name]?.media;
      const hasMedia = sheetMedia && (sheetMedia.images.length > 0 || sheetMedia.shapes.length > 0);
      const mediaTag = hasMedia ? ' [Diagram]' : '';

      const bilingual = getBilingualLabel(name);
      if (bilingual && state.translationMode !== 'original') {
        tab.textContent = (state.translationMode === 'translated' ? bilingual.translated : `${name} (${bilingual.translated})`) + mediaTag;
      } else {
        tab.textContent = name + mediaTag;
        if (containsKorean(name) && state.translationMode !== 'original') {
          tabTextsToTranslate.push({ tab, name, mediaTag });
        }
      }
      tab.title = name;

      tab.addEventListener('click', () => {
        sheetTabs.querySelectorAll('.sheet-tab').forEach(t => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        state.currentSheet = name;
        renderExcelSheet(name, state);
      });

      sheetTabs.appendChild(tab);
    }

    if (tabTextsToTranslate.length > 0 && window.api.translateBatch) {
      const uniqueTabNames = [...new Set(tabTextsToTranslate.map(t => t.name))];
      window.api.translateBatch(uniqueTabNames).then(map => {
        for (const { tab, name, mediaTag } of tabTextsToTranslate) {
          const en = map[name];
          if (en && en !== name) {
            tab.textContent = (state.translationMode === 'translated' ? en : `${name} (${en})`) + mediaTag;
          }
        }
      });
    }

    state.currentSheet = data.sheetNames[0];
    const firstTab = sheetTabs.querySelector('.sheet-tab');
    if (firstTab) firstTab.classList.add('active');
    renderExcelSheet(state.currentSheet, state);
    statusLeft.textContent = `${fileName} (${data.sheetNames.length} sheets)`;
  }

  function openLightbox(src, title) {
    const lb = document.getElementById('imageLightbox');
    document.getElementById('lightboxImg').src = src;
    document.getElementById('lightboxTitle').textContent = title || 'Diagram';
    lb.style.display = 'flex';
    document.getElementById('btnCloseLightbox').focus();
  }

  function closeLightbox() {
    document.getElementById('imageLightbox').style.display = 'none';
    document.getElementById('lightboxImg').src = '';
  }

  function renderSheetMedia(media, state) {
    const panel = document.getElementById('sheetMediaPanel');
    const images = media?.images || [];
    const shapes = (media?.shapes || []).filter(sh => sh.text && !/^\d{1,2}$/.test(sh.text.trim()));

    if (images.length === 0 && shapes.length === 0) {
      panel.style.display = 'none';
      panel.innerHTML = '';
      return;
    }

    panel.style.display = 'block';
    panel.innerHTML = '';

    const header = document.createElement('button');
    header.type = 'button';
    header.className = 'media-panel-header';
    header.setAttribute('aria-expanded', 'true');
    header.innerHTML = `<span>Diagrams &amp; Notes (${images.length} images, ${shapes.length} notes)</span><span aria-hidden="true">Hide</span>`;
    panel.appendChild(header);

    const body = document.createElement('div');
    body.className = 'media-panel-body';

    header.addEventListener('click', () => {
      const collapsed = body.classList.toggle('collapsed');
      header.setAttribute('aria-expanded', String(!collapsed));
      header.lastElementChild.textContent = collapsed ? 'Show' : 'Hide';
    });

    for (const img of images) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'media-card';
      const loc = `Row ${img.row + 1}, Col ${colLetter(img.col)}`;
      const displayName = img.name.replace(/^그림\s*/i, 'Diagram ').replace(/^Picture\s*/i, 'Diagram ');
      card.setAttribute('aria-label', `Zoom ${displayName} at ${loc}`);
      card.innerHTML = `
        <div class="media-card-caption">
          <span><strong>${escapeHtml(displayName)}</strong></span>
          <span>${loc}</span>
        </div>
        <img src="${img.dataUrl}" alt="${escapeHtml(displayName)}">`;
      card.addEventListener('click', () => openLightbox(img.dataUrl, `${displayName} (${loc})`));
      body.appendChild(card);
    }

    if (shapes.length > 0) {
      const notesWrap = document.createElement('div');
      notesWrap.className = 'shape-notes-list';
      const toTranslate = [];

      for (const sh of shapes) {
        const noteCard = document.createElement('div');
        noteCard.className = 'shape-note-card';
        const loc = `Row ${sh.row + 1}, Col ${colLetter(sh.col)}`;

        const locEl = document.createElement('div');
        locEl.className = 'shape-note-loc';
        locEl.textContent = loc;
        noteCard.appendChild(locEl);

        const textEl = document.createElement('div');
        const dictOut = (containsKorean(sh.text) && state.translationMode !== 'original')
          ? (translateKorean(sh.text) || sh.text)
          : sh.text;
        textEl.textContent = dictOut;
        textEl.title = sh.text;
        noteCard.appendChild(textEl);

        if (containsKorean(dictOut) && state.translationMode !== 'original') {
          toTranslate.push({ el: textEl, orig: sh.text, candidate: dictOut });
        }
        notesWrap.appendChild(noteCard);
      }

      if (toTranslate.length > 0 && window.api.translateBatch) {
        const unique = [...new Set(toTranslate.map(x => x.candidate))];
        window.api.translateBatch(unique).then(map => {
          for (const item of toTranslate) {
            const en = map[item.candidate];
            if (en) item.el.textContent = state.translationMode === 'bilingual' ? `${item.orig}\n${en}` : en;
          }
        });
      }

      body.appendChild(notesWrap);
    }

    panel.appendChild(body);
  }

  function renderExcelSheet(sheetName, state) {
    if (!state.currentExcelData?.sheets[sheetName]) return;

    const myGen = ++renderGeneration;
    const sheet = state.currentExcelData.sheets[sheetName];
    const { data, colors = {}, merges, media } = sheet;
    renderSheetMedia(media, state);

    const excelThead = document.getElementById('excelThead');
    const excelTbody = document.getElementById('excelTbody');
    const statusLeft = document.getElementById('statusLeft');
    const statusRight = document.getElementById('statusRight');

    const mergeMap = {};
    const hiddenCells = new Set();
    for (const m of merges) {
      mergeMap[`${m.startRow},${m.startCol}`] = {
        rowSpan: m.endRow - m.startRow + 1,
        colSpan: m.endCol - m.startCol + 1,
      };
      for (let r = m.startRow; r <= m.endRow; r++) {
        for (let c = m.startCol; c <= m.endCol; c++) {
          if (r !== m.startRow || c !== m.startCol) hiddenCells.add(`${r},${c}`);
        }
      }
    }

    let cols = 0;
    for (let r = 0; r < Math.min(data.length, 50); r++) {
      if (data[r] && data[r].length > cols) cols = data[r].length;
    }

    const skipRows = getSkipHowToWriteRows(data, merges);
    const headerEndRow = detectHeaderEndRow(data, merges, skipRows, state.freezeHeader);
    const pendingTranslations = [];

    function buildRowElement(r, isFrozen) {
      const tr = document.createElement('tr');
      if (isFrozen) tr.className = 'excel-frozen-row';

      const rowNum = document.createElement('td');
      rowNum.className = 'row-header';
      rowNum.textContent = r + 1;
      tr.appendChild(rowNum);

      for (let c = 0; c < cols; c++) {
        const key = `${r},${c}`;
        if (hiddenCells.has(key)) continue;

        const td = document.createElement('td');
        const merge = mergeMap[key];
        if (merge) {
          if (merge.rowSpan > 1) td.rowSpan = merge.rowSpan;
          if (merge.colSpan > 1) td.colSpan = merge.colSpan;
        }

        const cellValue = (data[r] && data[r][c]) || '';

        const bgHex = colors[key];
        if (!isFrozen && bgHex && !/^#?(ffffff|000000)$/i.test(bgHex) && merge && merge.colSpan >= 4) {
          td.style.backgroundColor = 'var(--excel-section-bg)';
          td.style.color = 'var(--excel-header-text)';
          td.style.fontWeight = '600';
        }

        if (!isFrozen && cellValue) {
          const v = cellValue.trim();
          if (v === 'N/A') td.classList.add('cell-na');
          else if (v === 'E -> H' || v === 'E->H' || v === 'H -> E' || v === 'H->E') td.classList.add('cell-dir');
          else if (v === 'Host' || v === 'EQP') td.classList.add('cell-owner');
          else if (v === 'Trigger' || v === 'Data') td.classList.add('cell-cat');
          else if (v === 'O' || v === 'X') td.classList.add('cell-flag');
        }

        if (cellValue && containsKorean(cellValue) && state.translationMode !== 'original') {
          const dictTranslated = translateKorean(cellValue);
          const candidate = dictTranslated || cellValue;

          if (!containsKorean(candidate)) {
            applyCellTranslation(td, cellValue, candidate, state.translationMode);
          } else {
            td.textContent = candidate;
            td.title = cellValue;
            pendingTranslations.push({ td, original: cellValue, textToTranslate: candidate });
          }
        } else {
          td.textContent = cellValue;
        }

        td.addEventListener('click', () => {
          const copyText = td.textContent || cellValue;
          navigator.clipboard.writeText(copyText).then(() => {
            statusLeft.textContent = `Copied: "${copyText.substring(0, 50)}${copyText.length > 50 ? '...' : ''}"`;
          });
        });

        tr.appendChild(td);
      }
      return tr;
    }

    excelThead.innerHTML = '';
    const letterTr = document.createElement('tr');
    const cornerTh = document.createElement('th');
    cornerTh.className = 'row-header';
    cornerTh.textContent = '#';
    letterTr.appendChild(cornerTh);
    for (let c = 0; c < cols; c++) {
      const th = document.createElement('th');
      th.textContent = colLetter(c);
      letterTr.appendChild(th);
    }
    excelThead.appendChild(letterTr);

    for (let r = 0; r <= headerEndRow; r++) {
      if (skipRows.has(r)) continue;
      const hasContent = (data[r] || []).some(v => v && v.trim() !== '');
      if (!hasContent && r < headerEndRow) continue;
      excelThead.appendChild(buildRowElement(r, true));
    }

    excelTbody.innerHTML = '';
    const totalDataRows = data.length;
    const CHUNK_SIZE = 350;
    let nextRow = headerEndRow + 1;

    function flushTranslations() {
      if (pendingTranslations.length === 0 || !window.api.translateBatch) return;
      const batchList = pendingTranslations.splice(0, pendingTranslations.length);
      const uniqueTexts = [...new Set(batchList.map(p => p.textToTranslate))];
      statusLeft.textContent = `Translating ${uniqueTexts.length} Korean terms to English...`;

      window.api.translateBatch(uniqueTexts).then(translationMap => {
        if (myGen !== renderGeneration || !state.currentExcelData) return;
        for (const item of batchList) {
          const en = translationMap[item.textToTranslate];
          if (en) applyCellTranslation(item.td, item.original, en, state.translationMode);
        }
        statusLeft.textContent = `Translated to English (${uniqueTexts.length} terms)`;
        if (document.getElementById('viewerFindBar').style.display !== 'none' && document.getElementById('viewerFindInput').value.trim()) {
          runFindInSheet(true);
        }
      });
    }

    function renderNextChunk() {
      if (myGen !== renderGeneration) return;
      const fragment = document.createDocumentFragment();
      const endRow = Math.min(nextRow + CHUNK_SIZE, totalDataRows);
      for (let r = nextRow; r < endRow; r++) {
        if (skipRows.has(r)) continue;
        fragment.appendChild(buildRowElement(r, false));
      }
      excelTbody.appendChild(fragment);
      nextRow = endRow;
      flushTranslations();

      if (nextRow < totalDataRows) {
        statusRight.textContent = `Loading ${nextRow} / ${totalDataRows} rows...`;
        requestAnimationFrame(renderNextChunk);
      } else {
        statusRight.textContent = `${totalDataRows} rows x ${cols} columns`;
        if (document.getElementById('viewerFindBar').style.display !== 'none' && document.getElementById('viewerFindInput').value.trim()) {
          runFindInSheet(true);
        }
      }
    }

    renderNextChunk();
    applyZoom(state.zoomLevel);
  }

  function closeViewer(state) {
    closeFindBar();
    renderGeneration++;
    document.getElementById('excelViewerPanel').style.display = 'none';
    const fileListPanel = document.getElementById('fileListPanel');
    fileListPanel.style.display = 'flex';
    fileListPanel.style.flex = '1';
    document.getElementById('treePanel').style.display = 'flex';
    document.getElementById('resizeHandle').style.display = 'block';
    document.getElementById('btnToggleSidebar').setAttribute('aria-expanded', 'true');
    state.currentExcelData = null;
    state.currentExcelPath = '';
    document.getElementById('statusRight').textContent = '';
  }

  function applyZoom(zoomLevel) {
    document.getElementById('excelTable').style.fontSize = `${12 * zoomLevel / 100}px`;
    document.getElementById('zoomLevel').textContent = `${zoomLevel}%`;
  }

  function openFindBar() {
    const bar = document.getElementById('viewerFindBar');
    bar.style.display = 'flex';
    const input = document.getElementById('viewerFindInput');
    input.focus();
    input.select();
  }

  function closeFindBar() {
    document.getElementById('viewerFindBar').style.display = 'none';
    clearFindHighlights();
    findMatches = [];
    findActiveIndex = -1;
    document.getElementById('viewerFindCount').textContent = '0 / 0';
  }

  function clearFindHighlights() {
    document.getElementById('excelGrid').querySelectorAll('td.find-match, td.find-match-active').forEach(td => {
      td.classList.remove('find-match', 'find-match-active');
    });
  }

  function runFindInSheet(preserveIndex = false) {
    clearFindHighlights();
    findMatches = [];
    const q = (document.getElementById('viewerFindInput').value || '').trim().toLowerCase();
    if (!q) {
      findActiveIndex = -1;
      document.getElementById('viewerFindCount').textContent = '0 / 0';
      return;
    }

    const cells = document.getElementById('excelGrid').querySelectorAll('td:not(.row-header)');
    for (const td of cells) {
      const text = (td.textContent || '').toLowerCase();
      const orig = (td.title || '').toLowerCase();
      if (text.includes(q) || orig.includes(q)) {
        td.classList.add('find-match');
        findMatches.push(td);
      }
    }

    if (findMatches.length === 0) {
      findActiveIndex = -1;
      document.getElementById('viewerFindCount').textContent = '0 / 0';
    } else {
      const targetIdx = preserveIndex && findActiveIndex >= 0 && findActiveIndex < findMatches.length ? findActiveIndex : 0;
      jumpToMatch(targetIdx);
    }
  }

  function jumpToMatch(index) {
    if (findMatches.length === 0) return;
    if (findActiveIndex >= 0 && findMatches[findActiveIndex]) {
      findMatches[findActiveIndex].classList.remove('find-match-active');
    }
    findActiveIndex = ((index % findMatches.length) + findMatches.length) % findMatches.length;
    const target = findMatches[findActiveIndex];
    target.classList.add('find-match-active');
    target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    document.getElementById('viewerFindCount').textContent = `${findActiveIndex + 1} / ${findMatches.length}`;
  }

  function stepMatch(delta) {
    jumpToMatch(findActiveIndex + delta);
  }

  return {
    openExcel,
    renderExcelSheet,
    closeViewer,
    closeLightbox,
    applyZoom,
    openFindBar,
    closeFindBar,
    runFindInSheet,
    stepMatch,
  };
})();
