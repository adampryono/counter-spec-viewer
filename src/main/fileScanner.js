const fs = require('fs');
const path = require('path');

const VIEWABLE_EXTENSIONS = new Set(['.xlsx', '.xls', '.pdf', '.pptx']);
const IGNORED_DIRS = new Set([
  'node_modules',
  'counter-spec-viewer',
  'dist',
  '$RECYCLE.BIN',
  'System Volume Information',
  'Recovery',
  'Config.Msi',
  'Windows',
  'AppData',
]);

let globalFileIndex = [];

/**
 * Return true if a folder under Process level is a non-equipment folder
 * (test results, inspections, history, unused), while always keeping PC/PLC.
 */
function isNonEquipmentFolder(folderName) {
  if (/\b(pc|plc)\b/i.test(folderName)) return false;
  return /단동|연동|입고전|검수|테스트|결과서|history|hiistory|hisotry|이력|사용\s*x|미사용|기존\s*폴더|폴더로\s*이동|test\s*result|inspection/i.test(folderName);
}

/** Parse Counter Spec metadata (version, vendor, date, equipment) from filename. */
function parseCounterSpecFilename(filename) {
  const match = filename.match(
    /Counter\s+Spec\s+for\s+LGES[_\s]+(\w+)[_\s]+(\w+)[_\s]+(\w[\w\s]*?)[_\s]+(\d+)[_\s]+(.*?)[_\s]+([\w]+)[_\s]+(Ver[\d.]+)[_\s]+(\d{8})/i
  );
  if (match) {
    return {
      siteCode: match[1],
      process: match[2],
      equipmentType: match[3].trim(),
      sequence: match[4],
      equipmentName: match[5].trim(),
      vendor: match[6],
      version: match[7],
      specDate: match[8],
    };
  }
  const verMatch = filename.match(/(Ver[\d.]+)/i);
  const dateMatch = filename.match(/(\d{8})/);
  return {
    version: verMatch ? verMatch[1] : '',
    specDate: dateMatch ? dateMatch[1] : '',
  };
}

/** Recursively build the folder tree and populate globalFileIndex. */
function buildTree(rootPath, depth = 0, maxDepth = 6, scanRoot = rootPath) {
  if (!rootPath) return null;
  if (depth === 0) globalFileIndex = [];
  if (depth > maxDepth) return null;

  const name = path.basename(rootPath) || rootPath;
  if (depth > 0 && (name.startsWith('.') || name.startsWith('$') || IGNORED_DIRS.has(name))) return null;
  if (depth >= 3 && isNonEquipmentFolder(name)) return null;

  let entries;
  try {
    entries = fs.readdirSync(rootPath, { withFileTypes: true });
  } catch {
    return null;
  }

  const dirs = entries.filter(e => e.isDirectory() && !e.name.startsWith('.') && !IGNORED_DIRS.has(e.name));
  const files = entries.filter(e => e.isFile());
  const excelFiles = files.filter(e => /\.(xlsx|xls)$/i.test(e.name));

  for (const f of files) {
    const ext = path.extname(f.name).toLowerCase();
    if (!VIEWABLE_EXTENSIONS.has(ext)) continue;

    const fullPath = path.join(rootPath, f.name);
    let size = 0;
    let modified = '';
    try {
      const stat = fs.statSync(fullPath);
      size = stat.size;
      modified = stat.mtime.toISOString();
    } catch { /* ignore stat errors */ }

    globalFileIndex.push({
      name: f.name,
      path: fullPath,
      dirPath: rootPath,
      relativePath: path.relative(scanRoot, rootPath),
      size,
      modified,
      extension: ext,
      ...parseCounterSpecFilename(f.name),
    });
  }

  const children = [];
  for (const d of dirs.sort((a, b) => a.name.localeCompare(b.name))) {
    const child = buildTree(path.join(rootPath, d.name), depth + 1, maxDepth, scanRoot);
    if (child) children.push(child);
  }

  const nodeType = depth === 0 ? 'root'
    : depth === 1 ? 'site'
    : depth === 2 ? 'line'
    : depth === 3 ? 'process'
    : 'equipment';

  return {
    name,
    path: rootPath,
    type: nodeType,
    fileCount: excelFiles.length,
    totalFileCount: files.length,
    children,
  };
}

/** List viewable files inside a single directory. */
function listFiles(dirPath) {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    return entries
      .filter(e => e.isFile())
      .map(e => {
        const fullPath = path.join(dirPath, e.name);
        const stat = fs.statSync(fullPath);
        return {
          name: e.name,
          path: fullPath,
          dirPath,
          size: stat.size,
          modified: stat.mtime.toISOString(),
          extension: path.extname(e.name).toLowerCase(),
          ...parseCounterSpecFilename(e.name),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (err) {
    console.error('list-files error:', err);
    return [];
  }
}

/** Search across all indexed sites, lines, and equipment. */
function searchGlobalIndex(query, { xlsxOnly = false } = {}) {
  if (!query || !query.trim()) return [];
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const matches = [];
  for (const item of globalFileIndex) {
    if (xlsxOnly && item.extension !== '.xlsx' && item.extension !== '.xls') continue;
    const haystack = `${item.name} ${item.relativePath} ${item.vendor || ''} ${item.version || ''} ${item.equipmentName || ''}`.toLowerCase();
    if (terms.every(t => haystack.includes(t))) {
      matches.push(item);
      if (matches.length >= 500) break;
    }
  }
  return matches;
}

/** Compute site and file count summary for the welcome screen. */
function getRootStats(rootPath) {
  try {
    let totalFiles = 0;
    let totalXlsx = 0;
    let totalSites = 0;

    const entries = fs.readdirSync(rootPath, { withFileTypes: true });
    for (const e of entries) {
      if (e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('$') && !IGNORED_DIRS.has(e.name)) {
        totalSites++;
      }
    }

    const walk = (dir) => {
      try {
        for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
          if (item.name.startsWith('.') || item.name.startsWith('$') || IGNORED_DIRS.has(item.name)) continue;
          const full = path.join(dir, item.name);
          if (item.isFile()) {
            totalFiles++;
            if (/\.(xlsx|xls)$/i.test(item.name)) totalXlsx++;
          } else if (item.isDirectory()) {
            walk(full);
          }
        }
      } catch { /* skip unreadable dirs */ }
    };
    walk(rootPath);

    return { totalFiles, totalXlsx, totalSites };
  } catch {
    return { totalFiles: 0, totalXlsx: 0, totalSites: 0 };
  }
}

module.exports = {
  buildTree,
  listFiles,
  searchGlobalIndex,
  getRootStats,
};
