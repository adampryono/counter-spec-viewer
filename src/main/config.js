const { app } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CONFIG_FILE = path.join(app.getPath('userData'), 'config.json');

/** Load persisted user configuration from userData/config.json. */
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    }
  } catch { /* ignore corrupted config */ }
  return {};
}

/** Persist user configuration to userData/config.json. */
function saveConfig(cfg) {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf-8');
  } catch { /* ignore write errors */ }
}

/**
 * Resolve the initial Counter Spec root directory.
 * Returns null if no Counter Spec folder is configured/found (never scans C:\Users\<name>).
 */
function getInitialRoot(appDir) {
  const cfg = loadConfig();
  if (cfg.rootPath && fs.existsSync(cfg.rootPath)) return cfg.rootPath;

  const devParent = path.resolve(appDir, '..');
  if (!app.isPackaged && fs.existsSync(devParent)) return devParent;

  // Check common Counter Spec locations (C: and D:)
  const candidates = [
    path.join(os.homedir(), 'Downloads', 'Counter Spec'),
    'D:\\Counter Spec',
    'C:\\Counter Spec',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }

  return null;
}

module.exports = { loadConfig, saveConfig, getInitialRoot };
