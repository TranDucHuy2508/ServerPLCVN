const { handleRouteError, sendError } = require('../../http/errors');
const { validateSoftwareUpsertBody, validateVersionCreateBody } = require('../../http/validators');
const multer = require('multer');
function registerSoftwareRoutes(app, deps) {
  const {
    fs,
    path,
    INSTALLERS_DIR,
    readJsonArray,
    writeJsonArray,
    DATA_FILE,
    withDownloadUrl,
    normalizeCategoryText,
    getBaseUrl,
    filterSoftwareByPermission,
    mapSoftwareWithToken,
    normalizeSoftware,
    scanInstallersAndMerge,
    upload,
    computeSha256,
    normalizeRelativePath,
    slugify,
    inferInstallType,
    defaultSilentCommand,
    authenticateToken,
    getSoftwareDownloadMetrics
  } = deps;

  const ICONS_DIR = path.resolve(INSTALLERS_DIR, '..', 'public', 'icons');
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  const iconUpload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, ICONS_DIR),
      filename: (_req, file, cb) => {
        const ext = String(path.extname(file.originalname || '') || '').toLowerCase() || '.png';
        const safeBase = slugify(path.basename(file.originalname || 'icon', ext)) || 'icon';
        cb(null, `${safeBase}-${Date.now()}${ext}`);
      }
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const mime = String(file.mimetype || '').toLowerCase();
      cb(mime.startsWith('image/') ? null : new Error('icon must be image file'), mime.startsWith('image/'));
    }
  });

  app.post('/api/admin/software/icon-upload', iconUpload.single('icon'), (req, res) => {
    try {
      if (!req.file) {
        sendError(res, req, 400, 'icon file is required', 'ICON_FILE_REQUIRED');
        return;
      }
      res.status(201).json({
        ok: true,
        icon: `/admin-assets/icons/${req.file.filename}`
      });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  function ensurePathInsideInstallers(relativePath) {
    const safeRelative = normalizeRelativePath(relativePath);
    const fullPath = path.resolve(INSTALLERS_DIR, safeRelative);
    const rootPath = path.resolve(INSTALLERS_DIR);
    if (!fullPath.startsWith(rootPath)) {
      throw new Error('invalid installers path');
    }
    return { safeRelative, fullPath };
  }

  function toFolderSegment(value, fallback) {
    const normalized = slugify(String(value || '').trim());
    return normalized || fallback;
  }

  function ensureSoftwareStorageFolder(payload, existing = null) {
    const softwareId = String(payload.id || existing?.id || '').trim();
    const softwareName = String(payload.name || existing?.name || softwareId).trim();
    const categoryName = normalizeCategoryText(payload.category || existing?.category || 'Khác', softwareId);

    const categoryFolder = toFolderSegment(categoryName, 'khac');
    const softwareFolder = toFolderSegment(softwareName || softwareId, 'software');
    const softwareRelativeFolder = normalizeRelativePath(`${categoryFolder}/${softwareFolder}`);
    const { fullPath: softwareFullPath } = ensurePathInsideInstallers(softwareRelativeFolder);
    fs.mkdirSync(softwareFullPath, { recursive: true });

    return {
      categoryName,
      categoryFolder,
      softwareFolder,
      softwareRelativeFolder,
      softwareFullPath
    };
  }

  function copySourceToFolder(sourcePath, targetFolder) {
    const sourceAbs = path.resolve(String(sourcePath || '').trim());
    if (!sourceAbs || !fs.existsSync(sourceAbs)) {
      throw new Error('source_path not found');
    }

    const stat = fs.statSync(sourceAbs);
    if (stat.isFile()) {
      const fileName = path.basename(sourceAbs);
      const targetPath = path.join(targetFolder, fileName);
      fs.copyFileSync(sourceAbs, targetPath);
      return { copiedFiles: 1, mainFileName: fileName };
    }

    if (stat.isDirectory()) {
      let copiedFiles = 0;
      const walk = (sourceDir, targetDir) => {
        fs.mkdirSync(targetDir, { recursive: true });
        const entries = fs.readdirSync(sourceDir, { withFileTypes: true });
        for (const entry of entries) {
          const srcChild = path.join(sourceDir, entry.name);
          const dstChild = path.join(targetDir, entry.name);
          if (entry.isDirectory()) {
            walk(srcChild, dstChild);
          } else {
            fs.copyFileSync(srcChild, dstChild);
            copiedFiles += 1;
          }
        }
      };

      walk(sourceAbs, targetFolder);
      return { copiedFiles, mainFileName: '' };
    }

    throw new Error('source_path must be file or directory');
  }

  function getSoftwareStorageFolder(item) {
    const storagePathRaw = String(item?.storage_path || '').trim();
    const fileNameRaw = String(item?.file_name || '').trim();
    let relative = '';

    if (storagePathRaw) {
      relative = storagePathRaw.replace(/^installers[\\/]/i, '');
      relative = normalizeRelativePath(relative);
      if (relative && path.extname(relative)) {
        relative = normalizeRelativePath(path.dirname(relative));
      }
    }

    if (!relative && fileNameRaw) {
      const fileRelative = normalizeRelativePath(fileNameRaw);
      const dir = path.dirname(fileRelative);
      if (dir && dir !== '.') {
        relative = normalizeRelativePath(dir);
      }
    }

    return relative;
  }

  function removeEmptyParents(startRelativeFolder) {
    let currentRelative = normalizeRelativePath(startRelativeFolder || '');
    while (currentRelative) {
      const { fullPath } = ensurePathInsideInstallers(currentRelative);
      if (!fs.existsSync(fullPath)) break;
      const entries = fs.readdirSync(fullPath);
      if (entries.length > 0) break;
      fs.rmdirSync(fullPath);

      const parentRaw = path.posix.dirname(currentRelative).replace(/\\/g, '/');
      if (!parentRaw || parentRaw === '.') break;
      currentRelative = normalizeRelativePath(parentRaw);
    }
  }

  app.post('/api/software/scan', (req, res) => {
    const list = readJsonArray(DATA_FILE);
    const merged = scanInstallersAndMerge(list);
    writeJsonArray(DATA_FILE, merged);
    const response = merged.map((item) =>
      withDownloadUrl(
        {
          ...item,
          category: normalizeCategoryText(item.category, item.id)
        },
        getBaseUrl(req)
      )
    );
    res.json({ count: response.length, items: response });
  });

  app.get('/api/software/all', (req, res) => {
    const list = readJsonArray(DATA_FILE);
    const response = list.map((item) =>
      withDownloadUrl(
        {
          ...item,
          category: normalizeCategoryText(item.category, item.id)
        },
        getBaseUrl(req)
      )
    );
    res.json(response);
  });

  app.get('/api/software', authenticateToken, async (req, res) => {
    try {
      const list = readJsonArray(DATA_FILE);
      const filtered = await filterSoftwareByPermission(list, req.auth);
      const response = mapSoftwareWithToken(filtered, req, req.token);
      res.json(response);
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/software', (req, res) => {
    try {
      const payload = validateSoftwareUpsertBody(req.body);
      const list = readJsonArray(DATA_FILE);

      const exists = list.find((item) => item.id === payload.id);
      if (exists) {
        sendError(res, req, 409, 'id already exists', 'SOFTWARE_ID_EXISTS');
        return;
      }

      const folderInfo = ensureSoftwareStorageFolder(payload);
      const sourcePath = String(payload.source_path || '').trim();
      const shouldCopy = Boolean(payload.copy_source) && Boolean(sourcePath);
      let copied = null;

      if (shouldCopy) {
        copied = copySourceToFolder(sourcePath, folderInfo.softwareFullPath);
      }

      const sourceFileName = String(payload.file_name || '').trim();
      const autoFileName = copied?.mainFileName
        ? normalizeRelativePath(`${folderInfo.softwareRelativeFolder}/${copied.mainFileName}`)
        : '';
      const resolvedFileName = sourceFileName
        ? (sourceFileName.includes('/') || sourceFileName.includes('\\')
            ? normalizeRelativePath(sourceFileName)
            : normalizeRelativePath(`${folderInfo.softwareRelativeFolder}/${sourceFileName}`))
        : autoFileName;

      const normalized = normalizeSoftware({
        ...payload,
        id: payload.id || slugify(payload.name),
        category: folderInfo.categoryName,
        file_name: resolvedFileName,
        storage_provider: payload.storage_provider || 'local',
        storage_path: payload.storage_path || `installers/${folderInfo.softwareRelativeFolder}`
      });
      list.push(normalized);
      writeJsonArray(DATA_FILE, list);

      res.status(201).json({
        ...withDownloadUrl(normalized, getBaseUrl(req)),
        storage_folder: folderInfo.softwareRelativeFolder,
        copied_files: copied ? copied.copiedFiles : 0
      });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.put('/api/software/:id', (req, res) => {
    try {
      const id = req.params.id;
      const payload = validateSoftwareUpsertBody(req.body, { requireIdentity: false });
      const list = readJsonArray(DATA_FILE);
      const idx = list.findIndex((item) => item.id === id);

      if (idx < 0) {
        sendError(res, req, 404, 'software not found', 'SOFTWARE_NOT_FOUND');
        return;
      }

      const folderInfo = ensureSoftwareStorageFolder({ ...list[idx], ...payload }, list[idx]);
      const sourcePath = String(payload.source_path || '').trim();
      const shouldCopy = Boolean(payload.copy_source) && Boolean(sourcePath);
      let copied = null;

      if (shouldCopy) {
        copied = copySourceToFolder(sourcePath, folderInfo.softwareFullPath);
      }

      const sourceFileName = String(payload.file_name || '').trim();
      const autoFileName = copied?.mainFileName
        ? normalizeRelativePath(`${folderInfo.softwareRelativeFolder}/${copied.mainFileName}`)
        : '';
      const resolvedFileName = sourceFileName
        ? (sourceFileName.includes('/') || sourceFileName.includes('\\')
            ? normalizeRelativePath(sourceFileName)
            : normalizeRelativePath(`${folderInfo.softwareRelativeFolder}/${sourceFileName}`))
        : (autoFileName || list[idx].file_name || '');

      const updated = normalizeSoftware({
        ...payload,
        category: folderInfo.categoryName,
        file_name: resolvedFileName,
        storage_path: payload.storage_path || list[idx].storage_path || `installers/${folderInfo.softwareRelativeFolder}`
      }, list[idx]);
      updated.id = id;
      list[idx] = updated;
      writeJsonArray(DATA_FILE, list);

      res.json({
        ...withDownloadUrl(updated, getBaseUrl(req)),
        storage_folder: folderInfo.softwareRelativeFolder,
        copied_files: copied ? copied.copiedFiles : 0
      });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.delete('/api/software/:id', (req, res) => {
    try {
      const id = req.params.id;
      const list = readJsonArray(DATA_FILE);
      const existing = list.find((item) => item.id === id);
      const filtered = list.filter((item) => item.id !== id);

      if (!existing || filtered.length === list.length) {
        sendError(res, req, 404, 'software not found', 'SOFTWARE_NOT_FOUND');
        return;
      }

      const relativeFolder = getSoftwareStorageFolder(existing);
      if (relativeFolder) {
        const { fullPath } = ensurePathInsideInstallers(relativeFolder);
        if (fs.existsSync(fullPath)) {
          fs.rmSync(fullPath, { recursive: true, force: true });
          const parentFolder = path.posix.dirname(relativeFolder).replace(/\\/g, '/');
          removeEmptyParents(parentFolder);
        }
      } else if (existing.file_name) {
        const { fullPath } = ensurePathInsideInstallers(existing.file_name);
        if (fs.existsSync(fullPath)) {
          fs.rmSync(fullPath, { force: true });
        }
      }

      writeJsonArray(DATA_FILE, filtered);
      res.json({ ok: true, removed_storage: relativeFolder || '' });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/software/upload', upload.any(), async (req, res) => {
    try {
      const files = Array.isArray(req.files) ? req.files : [];
      const uploadedFiles = files.filter((f) => f && (f.fieldname === 'installers' || f.fieldname === 'installer'));
      if (!uploadedFiles.length) {
        sendError(res, req, 400, 'installer file is required', 'INSTALLER_FILE_REQUIRED');
        return;
      }

      const list = readJsonArray(DATA_FILE);
      const payload = req.body || {};
      const uploadFolder = req.uploadFolderRelative || '';
      const relativeFileNames = uploadedFiles.map((file) =>
        normalizeRelativePath(uploadFolder ? `${uploadFolder}/${file.filename}` : file.filename)
      );
      const firstRelativeFileName = relativeFileNames[0] || '';
      const explicitMainFile = String(payload.file_name || '').trim();
      const mainRelativeFileName = explicitMainFile
        ? (explicitMainFile.includes('/') || explicitMainFile.includes('\\')
            ? normalizeRelativePath(explicitMainFile)
            : normalizeRelativePath(uploadFolder ? `${uploadFolder}/${explicitMainFile}` : explicitMainFile))
        : firstRelativeFileName;
      const storageFolder = normalizeRelativePath(uploadFolder || path.dirname(mainRelativeFileName));
      const computedChecksums = await Promise.all(uploadedFiles.map((file) => computeSha256(file.path)));
      const computedChecksum = computedChecksums[0] || '';
      const totalUploadedBytes = uploadedFiles.reduce((acc, file) => acc + Number(file?.size || 0), 0);
      const totalUploadedMb = Number((totalUploadedBytes / 1024 / 1024).toFixed(1));
      const expectedChecksum = String(payload.expected_checksum || '')
        .trim()
        .toLowerCase();
      if (expectedChecksum && uploadedFiles.length !== 1) {
        res.status(400).json({
          ok: false,
          error: 'expected_checksum is only supported for single-file upload',
          code: 'EXPECTED_CHECKSUM_SINGLE_FILE_ONLY',
          requestId: req.requestId || ''
        });
        return;
      }
      if (expectedChecksum && expectedChecksum !== computedChecksum.toLowerCase()) {
        try {
          uploadedFiles.forEach((file) => {
            if (file?.path && fs.existsSync(file.path)) {
              fs.unlinkSync(file.path);
            }
          });
        } catch (_error) {
          // Ignore cleanup failure.
        }
        res.status(400).json({
          ok: false,
          error: 'checksum mismatch',
          code: 'CHECKSUM_MISMATCH',
          requestId: req.requestId || '',
          expected_checksum: expectedChecksum,
          actual_checksum: computedChecksum
        });
        return;
      }

      const normalized = normalizeSoftware({
        ...payload,
        estimated_size_mb: totalUploadedMb,
        file_name: mainRelativeFileName,
        file_type: path.extname(mainRelativeFileName).replace('.', '').toLowerCase(),
        storage_provider: 'local',
        storage_path: storageFolder ? `installers/${storageFolder}` : 'installers',
        name: payload.name || path.basename(mainRelativeFileName, path.extname(mainRelativeFileName)),
        id: payload.id || slugify(path.basename(mainRelativeFileName, path.extname(mainRelativeFileName))),
        checksum: {
          algorithm: 'sha256',
          value: computedChecksum
        }
      });

      const idx = list.findIndex((item) => item.id === normalized.id);
      if (idx >= 0) {
        list[idx] = normalizeSoftware(normalized, list[idx]);
      } else {
        list.push(normalized);
      }

      writeJsonArray(DATA_FILE, list);
      res.status(201).json({
        ...withDownloadUrl(normalized, getBaseUrl(req)),
        uploaded_files: relativeFileNames
      });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/admin/software/:id/versions', (req, res) => {
    try {
      const id = req.params.id;
      const list = readJsonArray(DATA_FILE);
      const idx = list.findIndex((item) => item.id === id);
      if (idx < 0) {
        sendError(res, req, 404, 'software not found', 'SOFTWARE_NOT_FOUND');
        return;
      }

      const {
        version,
        file_name,
        install_type,
        release_date,
        silent_install_command,
        notes,
        storage_provider,
        storage_url,
        storage_path
      } = validateVersionCreateBody(req.body);

      const item = list[idx];
      const versions = Array.isArray(item.versions) ? [...item.versions] : [];
      const versionId = `${slugify(version)}-${Date.now()}`;

      versions.push({
        version_id: versionId,
        version,
        file_name: file_name || '',
        install_type: install_type || (file_name ? inferInstallType(file_name) : item.install_type || 'exe'),
        release_date: release_date || '',
        silent_install_command: silent_install_command || item.silent_install_command || defaultSilentCommand(item.install_type || 'exe'),
        checksum: { algorithm: 'sha256', value: '' },
        notes: notes || '',
        is_recommended: false,
        storage_provider: storage_provider || (file_name ? 'local' : 'url'),
        storage_url: storage_url || '',
        storage_path: storage_path || (file_name ? `installers/${file_name}` : '')
      });

      list[idx] = { ...item, versions };
      writeJsonArray(DATA_FILE, list);
      res.status(201).json({ ok: true, version_id: versionId });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.delete('/api/admin/software/:id/versions/:versionId', (req, res) => {
    try {
      const id = req.params.id;
      const versionId = req.params.versionId;
      const list = readJsonArray(DATA_FILE);
      const idx = list.findIndex((item) => item.id === id);
      if (idx < 0) {
        sendError(res, req, 404, 'software not found', 'SOFTWARE_NOT_FOUND');
        return;
      }

      const item = list[idx];
      const versions = Array.isArray(item.versions) ? item.versions : [];
      const filtered = versions.filter((v) => v.version_id !== versionId);
      if (filtered.length === versions.length) {
        sendError(res, req, 404, 'version not found', 'VERSION_NOT_FOUND');
        return;
      }

      list[idx] = { ...item, versions: filtered };
      writeJsonArray(DATA_FILE, list);
      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.get('/api/admin/software/metrics', async (_req, res) => {
    try {
      const metrics = await getSoftwareDownloadMetrics();
      res.json(metrics);
    } catch (_error) {
      // When MSSQL is unavailable, keep admin UI usable.
      res.json([]);
    }
  });
}

module.exports = {
  registerSoftwareRoutes
};



