const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT_DIR, 'data', 'software.json');
const INSTALLERS_DIR = path.join(ROOT_DIR, 'installers');
const PORT = Number(process.env.INSTALLER_SERVER_PORT || 5050);

module.exports = {
  ROOT_DIR,
  DATA_FILE,
  INSTALLERS_DIR,
  PORT
};
