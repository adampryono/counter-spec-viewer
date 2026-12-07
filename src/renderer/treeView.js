window.TreeView = (function () {
  const { escapeHtml, escapeAttr } = window.AppUtils;

  const LEVEL_TAGS = {
    site: 'SITE',
    line: 'LINE',
    process: 'PROC',
    equipment: 'EQP',
  };

  function nodeMatchesSearch(node, query) {
    const name = node.name.toLowerCase();
    if (name.includes(query)) return true;
    if (node.type === 'equipment') {
      const stdName = normalizeEquipmentName(node.name).toLowerCase();
      if (stdName.includes(query)) return true;
    }
    const bilingual = getBilingualLabel(node.name.replace(/^\d+\.\s*/, ''));
    return Boolean(bilingual && bilingual.translated.toLowerCase().includes(query));
  }

  function nodeOrChildMatchesSearch(node, query) {
    if (nodeMatchesSearch(node, query)) return true;
    return node.children.some(child => nodeOrChildMatchesSearch(child, query));
  }

  function renderTree(treeData, state, onSelectFolder) {
    const container = document.getElementById('treeContainer');
    if (!treeData) return;
    container.innerHTML = '';

    for (const child of treeData.children || []) {
      const el = createTreeNode(child, 0, state, container, onSelectFolder);
      if (el) container.appendChild(el);
    }

    if (container.children.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="state-title">No matching folders</div><div class="state-hint">Clear the search query or select a different root folder.</div></div>';
    }
  }

  function createTreeNode(node, depth, state, container, onSelectFolder) {
    if (state.searchQuery && !nodeOrChildMatchesSearch(node, state.searchQuery)) {
      return null;
    }

    const div = document.createElement('div');
    div.className = 'tree-node';

    const label = document.createElement('div');
    label.className = 'tree-label';
    label.setAttribute('role', 'treeitem');
    label.setAttribute('tabindex', '0');
    const isSelected = node.path === state.currentPath;
    label.setAttribute('aria-selected', String(isSelected));
    if (isSelected) label.classList.add('selected');
    label.style.setProperty('--depth', depth);

    const toggle = document.createElement('span');
    toggle.className = 'tree-toggle' + (node.children.length === 0 ? ' leaf' : '');
    toggle.setAttribute('aria-hidden', 'true');
    toggle.textContent = '▸';
    label.appendChild(toggle);

    const tag = document.createElement('span');
    tag.className = 'tree-level-tag';
    tag.setAttribute('aria-hidden', 'true');
    tag.textContent = LEVEL_TAGS[node.type] || 'DIR';
    label.appendChild(tag);

    const nameSpan = document.createElement('span');
    nameSpan.className = 'tree-name';

    if (node.type === 'equipment' && state.translationMode !== 'original') {
      const stdName = normalizeEquipmentName(node.name);
      nameSpan.textContent = stdName;
      if (state.translationMode === 'bilingual' && stdName !== node.name) {
        const origSpan = document.createElement('span');
        origSpan.className = 'tree-name-en';
        origSpan.textContent = `(${node.name})`;
        nameSpan.appendChild(origSpan);
      }
      label.title = node.name;
    } else {
      const cleanName = node.name.replace(/^\d+\.\s*/, '');
      const bilingual = getBilingualLabel(cleanName);
      if (bilingual && state.translationMode !== 'original') {
        if (state.translationMode === 'translated') {
          nameSpan.textContent = bilingual.translated;
        } else {
          nameSpan.textContent = node.name;
          const enSpan = document.createElement('span');
          enSpan.className = 'tree-name-en';
          enSpan.textContent = bilingual.translated;
          nameSpan.appendChild(enSpan);
        }
      } else {
        nameSpan.textContent = node.name;
      }
    }
    label.appendChild(nameSpan);

    if (node.fileCount > 0) {
      const badge = document.createElement('span');
      badge.className = 'tree-badge';
      badge.textContent = node.fileCount;
      label.appendChild(badge);
    }

    div.appendChild(label);

    const childrenDiv = document.createElement('div');
    childrenDiv.className = 'tree-children';
    childrenDiv.setAttribute('role', 'group');

    const startExpanded = (state.searchQuery && nodeOrChildMatchesSearch(node, state.searchQuery)) || depth < 1;
    if (node.children.length > 0) {
      label.setAttribute('aria-expanded', String(startExpanded));
      if (startExpanded) {
        childrenDiv.classList.add('expanded');
        toggle.classList.add('expanded');
      }
    }

    for (const child of node.children) {
      const childEl = createTreeNode(child, depth + 1, state, container, onSelectFolder);
      if (childEl) childrenDiv.appendChild(childEl);
    }
    div.appendChild(childrenDiv);

    function activateNode() {
      if (node.children.length > 0) {
        const expanded = childrenDiv.classList.toggle('expanded');
        toggle.classList.toggle('expanded', expanded);
        label.setAttribute('aria-expanded', String(expanded));
      }
      container.querySelectorAll('.tree-label.selected').forEach(el => {
        el.classList.remove('selected');
        el.setAttribute('aria-selected', 'false');
      });
      label.classList.add('selected');
      label.setAttribute('aria-selected', 'true');
      state.currentPath = node.path;
      onSelectFolder(node);
    }

    label.addEventListener('click', (e) => {
      e.stopPropagation();
      activateNode();
    });

    label.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        activateNode();
      }
    });

    return div;
  }

  function updateBreadcrumb(folderPath, state, onSelectPath) {
    const breadcrumb = document.getElementById('breadcrumb');
    if (!folderPath || !state.currentRoot) return;

    const relative = folderPath.replace(state.currentRoot, '').replace(/^[\\/]/, '');
    const parts = relative ? relative.split(/[\\/]/) : [];

    let html = `<button type="button" class="crumb" data-path="${escapeAttr(state.currentRoot)}">${escapeHtml(state.currentRoot)}</button>`;
    let accumulated = state.currentRoot;

    for (let i = 0; i < parts.length; i++) {
      accumulated = accumulated.replace(/[\\/]$/, '') + '\\' + parts[i];
      const part = parts[i];
      const cleanPart = part.replace(/^\d+\.\s*/, '');
      const bilingual = getBilingualLabel(cleanPart);
      const isLast = i === parts.length - 1;

      let label = part;
      if (bilingual && state.translationMode !== 'original') {
        label = state.translationMode === 'translated' ? bilingual.translated : `${part} / ${bilingual.translated}`;
      }

      html += `<span class="crumb-sep" aria-hidden="true">/</span>`;
      html += `<button type="button" class="crumb ${isLast ? 'active' : ''}" data-path="${escapeAttr(accumulated)}">${escapeHtml(label)}</button>`;
    }

    breadcrumb.innerHTML = html;
    breadcrumb.querySelectorAll('.crumb').forEach(crumb => {
      crumb.addEventListener('click', () => {
        const p = crumb.dataset.path;
        if (p) onSelectPath(p);
      });
    });
  }

  function collapseAll() {
    const container = document.getElementById('treeContainer');
    container.querySelectorAll('.tree-children.expanded, .tree-toggle.expanded').forEach(el => {
      el.classList.remove('expanded');
    });
    container.querySelectorAll('.tree-label[aria-expanded="true"]').forEach(el => {
      el.setAttribute('aria-expanded', 'false');
    });
  }

  return { renderTree, updateBreadcrumb, collapseAll };
})();
