function registerFileRoutes(app, deps) {
  const {
    fs,
    resolveInsideInstallers,
    listFilesInFolder,
    listFolders
  } = deps;

  app.get('/api/files', (req, res) => {
    try {
      const folder = req.query.folder ? String(req.query.folder) : '';
      const recursive = String(req.query.recursive || '').toLowerCase() === 'true';
      const files = listFilesInFolder(folder, recursive);
      res.json(files);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get('/api/folders', (_req, res) => {
    try {
      res.json(listFolders());
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/folders', (req, res) => {
    try {
      const folder = String(req.body?.path || '');
      const { safeRelative, fullPath } = resolveInsideInstallers(folder);
      if (!safeRelative) {
        res.status(400).json({ error: 'path is required' });
        return;
      }
      fs.mkdirSync(fullPath, { recursive: true });
      res.status(201).json({ ok: true, path: safeRelative });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete('/api/folders', (req, res) => {
    try {
      const folder = String(req.query.path || '');
      const { safeRelative, fullPath } = resolveInsideInstallers(folder);
      if (!safeRelative) {
        res.status(400).json({ error: 'root folder cannot be deleted' });
        return;
      }
      if (!fs.existsSync(fullPath)) {
        res.status(404).json({ error: 'folder not found' });
        return;
      }
      const children = fs.readdirSync(fullPath);
      if (children.length > 0) {
        res.status(400).json({ error: 'folder is not empty' });
        return;
      }
      fs.rmdirSync(fullPath);
      res.json({ ok: true, path: safeRelative });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });
}

module.exports = {
  registerFileRoutes
};
