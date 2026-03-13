const fs = require('fs');
const path = require('path');

function ensureJsonFile(filePath) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, '[]', 'utf8');
  }
}

function readJsonArray(filePath) {
  ensureJsonFile(filePath);
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(raw || '[]');
  if (!Array.isArray(parsed)) {
    throw new Error('software.json must be an array');
  }
  return parsed;
}

function writeJsonArray(filePath, arrayData) {
  ensureJsonFile(filePath);
  fs.writeFileSync(filePath, JSON.stringify(arrayData, null, 2), 'utf8');
}

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .trim();
}

function inferInstallType(fileName) {
  const ext = path.extname(fileName || '').toLowerCase();
  if (ext === '.msi') return 'msi';
  if (ext === '.zip') return 'zip';
  return 'exe';
}

function defaultSilentCommand(installType) {
  if (installType === 'msi') return 'msiexec /i "{file}" /qn /norestart';
  if (installType === 'zip') return 'powershell -Command "Expand-Archive -Path \"{file}\" -DestinationPath C:\\Tools -Force"';
  return '"{file}" /S';
}

function withDownloadUrl(item, baseUrl) {
  if (item.storage_provider === 'onedrive' && item.storage_url && item.id) {
    return {
      ...item,
      download_url: `${baseUrl}/files/cloud/${encodeURIComponent(item.id)}`
    };
  }

  if (item.download_url && item.download_url.startsWith('http')) {
    return item;
  }

  if (item.file_name) {
    const safePath = String(item.file_name)
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');
    return {
      ...item,
      download_url: `${baseUrl}/files/${safePath}`
    };
  }

  return item;
}

function parseListValue(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

module.exports = {
  readJsonArray,
  writeJsonArray,
  slugify,
  inferInstallType,
  defaultSilentCommand,
  withDownloadUrl,
  parseListValue
};
