const path = require('path');
const AdmZip = require('adm-zip');
const XLSX = require('xlsx');

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function resolveZipPath(baseDir, target) {
  if (!target) return '';
  if (target.startsWith('/')) return target.slice(1);
  return path.posix.normalize(path.posix.join(baseDir, target));
}

function parseRels(zip, relsPath) {
  const entry = zip.getEntry(relsPath);
  if (!entry) return {};
  const xml = entry.getData().toString('utf8');
  const map = {};
  for (const m of xml.matchAll(/<Relationship\b[^>]*>/g)) {
    const tag = m[0];
    const id = tag.match(/Id="([^"]+)"/)?.[1];
    const target = tag.match(/Target="([^"]+)"/)?.[1];
    if (id && target) map[id] = target;
  }
  return map;
}

function parseDrawingXml(zip, drawingPath) {
  const entry = zip.getEntry(drawingPath);
  if (!entry) return { images: [], shapes: [] };

  const xml = entry.getData().toString('utf8');
  const drawingDir = path.posix.dirname(drawingPath);
  const relsPath = path.posix.join(drawingDir, '_rels', `${path.posix.basename(drawingPath)}.rels`);
  const rels = parseRels(zip, relsPath);

  const images = [];
  const shapes = [];
  const anchorBlocks = xml.match(/<xdr:(?:twoCellAnchor|oneCellAnchor)\b[\s\S]*?<\/xdr:(?:twoCellAnchor|oneCellAnchor)>/g) || [];

  for (const block of anchorBlocks) {
    const fromMatch = block.match(/<xdr:from>[\s\S]*?<xdr:col>(\d+)<\/xdr:col>[\s\S]*?<xdr:row>(\d+)<\/xdr:row>[\s\S]*?<\/xdr:from>/);
    const col = fromMatch ? parseInt(fromMatch[1], 10) : 0;
    const row = fromMatch ? parseInt(fromMatch[2], 10) : 0;

    // Extract embedded picture
    const embedId = block.match(/<a:blip[^>]*r:embed="([^"]+)"/)?.[1];
    if (embedId && rels[embedId]) {
      const mediaPath = resolveZipPath(drawingDir, rels[embedId]);
      const mediaEntry = zip.getEntry(mediaPath);
      if (mediaEntry) {
        const ext = path.extname(mediaPath).toLowerCase();
        const mime = MIME_MAP[ext];
        if (mime) {
          const picName = block.match(/<xdr:cNvPr[^>]*name="([^"]*)"/)?.[1] || path.basename(mediaPath);
          const base64 = mediaEntry.getData().toString('base64');
          images.push({
            row,
            col,
            name: decodeXmlEntities(picName),
            dataUrl: `data:${mime};base64,${base64}`,
          });
        }
      }
    }

    // Extract textbox / shape text
    if (/<xdr:sp[\s>]/.test(block)) {
      const paragraphs = block.match(/<a:p\b[\s\S]*?<\/a:p>/g) || [];
      const lines = [];
      for (const p of paragraphs) {
        const runs = [...p.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map(m => decodeXmlEntities(m[1]));
        const line = runs.join('').trim();
        if (line) lines.push(line);
      }
      const text = lines.join('\n').trim();
      if (text) {
        shapes.push({ row, col, text });
      }
    }
  }

  return { images, shapes };
}

/** Extract images and shape textboxes per sheet from an .xlsx archive. */
function extractSheetMedia(filePath) {
  const mediaBySheet = {};
  if (!filePath.toLowerCase().endsWith('.xlsx')) return mediaBySheet;

  try {
    const zip = new AdmZip(filePath);
    const wbEntry = zip.getEntry('xl/workbook.xml');
    if (!wbEntry) return mediaBySheet;

    const wbXml = wbEntry.getData().toString('utf8');
    const wbRels = parseRels(zip, 'xl/_rels/workbook.xml.rels');

    for (const m of wbXml.matchAll(/<sheet\b[^>]*>/g)) {
      const tag = m[0];
      const name = decodeXmlEntities(tag.match(/name="([^"]+)"/)?.[1] || '');
      const rId = tag.match(/r:id="([^"]+)"/)?.[1];
      if (!name || !rId || !wbRels[rId]) continue;

      const sheetPath = resolveZipPath('xl', wbRels[rId]);
      const sheetRelsPath = path.posix.join(path.posix.dirname(sheetPath), '_rels', `${path.posix.basename(sheetPath)}.rels`);
      const sheetRels = parseRels(zip, sheetRelsPath);

      const sheetImages = [];
      const sheetShapes = [];
      for (const target of Object.values(sheetRels)) {
        if (/drawing\d+\.xml$/i.test(target)) {
          const drawingPath = resolveZipPath(path.posix.dirname(sheetPath), target);
          const { images, shapes } = parseDrawingXml(zip, drawingPath);
          sheetImages.push(...images);
          sheetShapes.push(...shapes);
        }
      }

      if (sheetImages.length > 0 || sheetShapes.length > 0) {
        sheetImages.sort((a, b) => (a.row - b.row) || (a.col - b.col));
        sheetShapes.sort((a, b) => (a.row - b.row) || (a.col - b.col));
        mediaBySheet[name] = { images: sheetImages, shapes: sheetShapes };
      }
    }
  } catch (err) {
    console.warn('extractSheetMedia warning:', err.message);
  }

  return mediaBySheet;
}

/**
 * Read an Excel workbook (.xlsx / .xls) and return normalized sheet data,
 * merged cell ranges, background fill colors, and embedded media/shapes.
 */
function readExcelFile(filePath) {
  try {
    const workbook = XLSX.readFile(filePath, {
      cellStyles: true,
      cellDates: true,
      raw: false,
    });
    const mediaBySheet = extractSheetMedia(filePath);

    const sheets = {};
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
      const merges = (sheet['!merges'] || []).map(m => ({
        startRow: m.s.r,
        startCol: m.s.c,
        endRow: m.e.r,
        endCol: m.e.c,
      }));

      const data = [];
      const colors = {};
      for (let r = 0; r <= range.e.r; r++) {
        const row = [];
        for (let c = 0; c <= range.e.c; c++) {
          const addr = XLSX.utils.encode_cell({ r, c });
          const cell = sheet[addr];
          row.push(cell ? (cell.w || cell.v || '').toString() : '');
          if (cell?.s?.fgColor?.rgb && cell.s.patternType !== 'none') {
            const hex = cell.s.fgColor.rgb.replace(/^FF/i, '');
            if (/^[0-9A-Fa-f]{6}$/.test(hex)) {
              colors[`${r},${c}`] = '#' + hex;
            }
          }
        }
        data.push(row);
      }

      const colWidths = (sheet['!cols'] || []).map(c => (c ? (c.wpx || c.wch * 8 || 80) : 80));

      sheets[sheetName] = {
        data,
        colors,
        merges,
        colWidths,
        media: mediaBySheet[sheetName] || { images: [], shapes: [] },
        totalRows: range.e.r + 1,
        totalCols: range.e.c + 1,
      };
    }

    return { sheetNames: workbook.SheetNames, sheets };
  } catch (err) {
    console.error('read-excel error:', err);
    return { error: err.message };
  }
}

module.exports = { readExcelFile };
