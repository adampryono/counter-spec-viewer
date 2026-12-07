window.AppUtils = (function () {
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function escapeAttr(text) {
    return text.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function formatDate(isoDate) {
    if (!isoDate) return '-';
    return new Date(isoDate).toLocaleDateString('en-CA');
  }

  function formatSpecDate(dateStr) {
    if (!dateStr || dateStr.length !== 8) return dateStr || '-';
    return `${dateStr.substring(0, 4)}-${dateStr.substring(4, 6)}-${dateStr.substring(6, 8)}`;
  }

  function shortenName(name) {
    return name
      .replace(/^Counter Spec for LGES[_\s]+/i, 'CS: ')
      .replace(/^\(배포용\)/i, '[Dist] ')
      .replace(/^Equipment Communication Specification for LGES[_\s]*/i, 'ECS: ');
  }

  function getExtClass(ext) {
    switch (ext) {
      case '.xlsx': return 'ext-xlsx';
      case '.xls': return 'ext-xls';
      case '.pdf': return 'ext-pdf';
      case '.pptx': return 'ext-pptx';
      default: return 'ext-other';
    }
  }

  function colLetter(c) {
    let result = '';
    while (c >= 0) {
      result = String.fromCharCode(65 + (c % 26)) + result;
      c = Math.floor(c / 26) - 1;
    }
    return result;
  }

  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  return {
    escapeHtml,
    escapeAttr,
    formatSize,
    formatDate,
    formatSpecDate,
    shortenName,
    getExtClass,
    colLetter,
    debounce,
  };
})();
