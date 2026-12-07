(function () {
  'use strict';

  const { debounce } = window.AppUtils;
  const { renderTree, updateBreadcrumb, collapseAll } = window.TreeView;
  const { renderFileList } = window.FileList;
  const { openExcel, renderExcelSheet, closeViewer, closeLightbox, applyZoom, openFindBar, closeFindBar, runFindInSheet, stepMatch } = window.ExcelViewer;

  const THEME_STORAGE_KEY = 'csv-theme';

  const state = {
    currentRoot: '',
    treeData: null,
    currentPath: '',
    currentFiles: [],
    currentExcelData: null,
    currentExcelPath: '',
    currentSheet: '',
    translationMode: 'translated',
    theme: localStorage.getItem(THEME_STORAGE_KEY) || 'dark',
    zoomLevel: 100,
    freezeHeader: true,
    latestOnly: false,
    xlsxOnly: false,
    isGlobalSearchMode: false,
    searchQuery: '',
    selectedFileIndex: -1,
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem(THEME_STORAGE_KEY, state.theme);

    const btn = $('#btnThemeToggle');
    if (btn) {
      btn.textContent = state.theme === 'dark' ? 'Light' : 'Dark';
      btn.setAttribute('aria-pressed', String(state.theme === 'light'));
    }
  }

  async function init() {
    applyTheme(state.theme);
    state.currentRoot = await window.api.getDefaultRoot();
    setupEventListeners();

    if (state.currentRoot) {
      updateBreadcrumb(state.currentRoot, state, openFolderByPath);
      await loadTree();
      await loadStats();
    } else {
      $('#treeLoading').style.display = 'none';
      $('#treeContainer').innerHTML = '<div class="empty-state"><div class="state-title">No folder selected</div><div class="state-hint">Click Folder in the top bar to select your Counter Spec directory.</div></div>';
      $('#statusLeft').textContent = 'Select a Counter Spec folder to begin';
    }
  }

  async function loadTree() {
    $('#treeLoading').style.display = 'flex';
    $('#statusLeft').textContent = 'Scanning directory tree...';

    state.treeData = await window.api.scanTree(state.currentRoot);
    $('#treeLoading').style.display = 'none';

    if (state.treeData) {
      renderTree(state.treeData, state, openFolder);
      $('#statusLeft').textContent = 'Ready';
    } else {
      $('#treeContainer').innerHTML = '<div class="error-state"><div class="state-title">Unable to scan folder</div><div class="state-hint">Check folder permissions or choose another directory via Folder.</div></div>';
      $('#statusLeft').textContent = 'Error scanning folder';
    }
  }

  async function loadStats() {
    const stats = await window.api.getStats(state.currentRoot);
    $('#statSites').textContent = stats.totalSites;
    $('#statFiles').textContent = stats.totalFiles.toLocaleString();
    $('#statExcel').textContent = stats.totalXlsx.toLocaleString();
    $('#statusRight').textContent = `${stats.totalFiles.toLocaleString()} files indexed | ${stats.totalSites} sites`;
  }

  async function openFolder(node) {
    if ($('#excelViewerPanel').style.display !== 'none') closeViewer(state);
    state.isGlobalSearchMode = false;
    updateBreadcrumb(node.path, state, openFolderByPath);
    $('#welcomeScreen').style.display = 'none';
    $('#fileTable').style.display = 'table';
    $('#statusLeft').textContent = `Loading files from ${node.name}...`;

    state.currentFiles = await window.api.listFiles(node.path);
    renderFileList(state.currentFiles, state, (p, n) => openExcel(p, n, state), false);
    $('#statusLeft').textContent = `${state.currentFiles.length} files in ${node.name}`;
  }

  async function openFolderByPath(folderPath) {
    state.currentPath = folderPath;
    state.isGlobalSearchMode = false;
    state.currentFiles = await window.api.listFiles(folderPath);
    renderFileList(state.currentFiles, state, (p, n) => openExcel(p, n, state), false);
    updateBreadcrumb(folderPath, state, openFolderByPath);
    $('#welcomeScreen').style.display = 'none';
    $('#fileTable').style.display = 'table';
  }

  async function runGlobalSearch(query) {
    if ($('#excelViewerPanel').style.display !== 'none') closeViewer(state);
    state.isGlobalSearchMode = true;
    $('#welcomeScreen').style.display = 'none';
    $('#fileTable').style.display = 'table';
    $('#statusLeft').textContent = `Searching all sites for "${query}"...`;

    const results = await window.api.globalSearch(query, { xlsxOnly: state.xlsxOnly });
    renderFileList(results, state, (p, n) => openExcel(p, n, state), true);
    $('#statusLeft').textContent = `Global search: ${results.length} matches for "${query}"`;
  }

  function refreshCurrentFileView() {
    if (state.isGlobalSearchMode && state.searchQuery.length >= 2) {
      runGlobalSearch(state.searchQuery);
    } else if (state.currentFiles.length > 0) {
      renderFileList(state.currentFiles, state, (p, n) => openExcel(p, n, state), false);
    }
  }

  function resetToFolderHome() {
    state.isGlobalSearchMode = false;
    if (state.currentFiles.length > 0) {
      renderFileList(state.currentFiles, state, (p, n) => openExcel(p, n, state), false);
    } else {
      $('#fileTable').style.display = 'none';
      $('#welcomeScreen').style.display = 'flex';
      $('#fileListTitle').textContent = 'Files';
      $('#fileCount').textContent = '0';
    }
  }

  function setupResize() {
    const handle = $('#resizeHandle');
    const treePanel = $('#treePanel');
    let startX;
    let startWidth;

    handle.addEventListener('mousedown', (e) => {
      startX = e.clientX;
      startWidth = treePanel.offsetWidth;
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    });

    handle.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const delta = e.key === 'ArrowRight' ? 20 : -20;
        treePanel.style.width = `${Math.max(200, Math.min(500, treePanel.offsetWidth + delta))}px`;
      }
    });

    function onMouseMove(e) {
      treePanel.style.width = `${Math.max(200, Math.min(500, startWidth + e.clientX - startX))}px`;
    }
    function onMouseUp() {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  }

  function setupEventListeners() {
    $('#btnThemeToggle').addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    $('#btnChangeFolder').addEventListener('click', async () => {
      const folder = await window.api.selectFolder();
      if (!folder) return;

      if ($('#excelViewerPanel').style.display !== 'none') closeViewer(state);
      state.currentRoot = folder;
      state.currentPath = '';
      state.currentFiles = [];
      state.isGlobalSearchMode = false;
      state.searchQuery = '';
      state.selectedFileIndex = -1;
      $('#globalSearch').value = '';
      $('#clearSearch').style.display = 'none';
      $('#fileTable').style.display = 'none';
      $('#welcomeScreen').style.display = 'flex';
      $('#fileListTitle').textContent = 'Files';
      $('#fileCount').textContent = '0';
      updateBreadcrumb(folder, state, openFolderByPath);
      await loadTree();
      await loadStats();
    });

    $('#btnRefresh').addEventListener('click', async () => {
      if (!state.currentRoot) return;
      await loadTree();
      await loadStats();
    });

    $('#btnCollapseAll').addEventListener('click', collapseAll);

    $$('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.lang-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        state.translationMode = btn.dataset.mode;
        refreshCurrentFileView();
        if (state.currentExcelData) renderExcelSheet(state.currentSheet, state);
        renderTree(state.treeData, state, openFolder);
      });
    });

    $('#btnLatestOnly').addEventListener('click', () => {
      state.latestOnly = !state.latestOnly;
      const btn = $('#btnLatestOnly');
      btn.classList.toggle('active', state.latestOnly);
      btn.setAttribute('aria-pressed', String(state.latestOnly));
      refreshCurrentFileView();
    });

    $('#btnXlsxOnly').addEventListener('click', () => {
      state.xlsxOnly = !state.xlsxOnly;
      const btn = $('#btnXlsxOnly');
      btn.classList.toggle('active', state.xlsxOnly);
      btn.setAttribute('aria-pressed', String(state.xlsxOnly));
      refreshCurrentFileView();
    });

    $('#globalSearch').addEventListener('input', debounce(async (e) => {
      state.searchQuery = e.target.value.trim().toLowerCase();
      $('#clearSearch').style.display = state.searchQuery ? 'inline-flex' : 'none';
      if (state.treeData) renderTree(state.treeData, state, openFolder);

      if (state.searchQuery.length >= 2) {
        await runGlobalSearch(state.searchQuery);
      } else {
        resetToFolderHome();
      }
    }, 250));

    $('#clearSearch').addEventListener('click', () => {
      $('#globalSearch').value = '';
      state.searchQuery = '';
      $('#clearSearch').style.display = 'none';
      if (state.treeData) renderTree(state.treeData, state, openFolder);
      resetToFolderHome();
      $('#globalSearch').focus();
    });

    $('#btnFindInSheet').addEventListener('click', openFindBar);
    $('#btnCloseFind').addEventListener('click', closeFindBar);
    $('#btnFindNext').addEventListener('click', () => stepMatch(1));
    $('#btnFindPrev').addEventListener('click', () => stepMatch(-1));
    $('#viewerFindInput').addEventListener('input', debounce(() => runFindInSheet(), 150));
    $('#viewerFindInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        stepMatch(e.shiftKey ? -1 : 1);
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        closeFindBar();
      }
    });

    $('#btnFreezeHeader').addEventListener('click', () => {
      state.freezeHeader = !state.freezeHeader;
      const btn = $('#btnFreezeHeader');
      btn.classList.toggle('active', state.freezeHeader);
      btn.setAttribute('aria-pressed', String(state.freezeHeader));
      if (state.currentExcelData && state.currentSheet) renderExcelSheet(state.currentSheet, state);
    });

    $('#btnZoomIn').addEventListener('click', () => { state.zoomLevel = Math.min(200, state.zoomLevel + 10); applyZoom(state.zoomLevel); });
    $('#btnZoomOut').addEventListener('click', () => { state.zoomLevel = Math.max(50, state.zoomLevel - 10); applyZoom(state.zoomLevel); });
    $('#btnCloseViewer').addEventListener('click', () => closeViewer(state));
    $('#btnBackToFiles').addEventListener('click', () => closeViewer(state));

    $('#btnToggleSidebar').addEventListener('click', () => {
      const treePanel = $('#treePanel');
      const resizeHandle = $('#resizeHandle');
      const isHidden = treePanel.style.display === 'none';
      treePanel.style.display = isHidden ? 'flex' : 'none';
      resizeHandle.style.display = isHidden ? 'block' : 'none';
      $('#btnToggleSidebar').setAttribute('aria-expanded', String(isHidden));
    });

    $('#btnOpenExternal').addEventListener('click', () => {
      if (state.currentExcelPath) window.api.openExternal(state.currentExcelPath);
    });

    $('#btnCloseLightbox').addEventListener('click', closeLightbox);
    $('#imageLightbox .lightbox-backdrop').addEventListener('click', closeLightbox);

    setupResize();

    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        if ($('#excelViewerPanel').style.display !== 'none') openFindBar();
        else $('#globalSearch').focus();
      }
      if (e.key === 'Escape') {
        if ($('#imageLightbox').style.display !== 'none') closeLightbox();
        else if ($('#viewerFindBar').style.display !== 'none') closeFindBar();
        else if ($('#excelViewerPanel').style.display !== 'none') closeViewer(state);
        else {
          $('#globalSearch').value = '';
          state.searchQuery = '';
          $('#clearSearch').style.display = 'none';
          if (state.treeData) renderTree(state.treeData, state, openFolder);
          resetToFolderHome();
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
