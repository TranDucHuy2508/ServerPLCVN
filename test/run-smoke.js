const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');

const { readJsonArray } = require('../src/repository-utils');

function run() {
  const softwarePath = path.join(__dirname, '..', 'data', 'software.json');
  const rows = readJsonArray(softwarePath);
  assert.ok(Array.isArray(rows), 'software.json phải là mảng');
  assert.ok(rows.length > 0, 'software.json không được rỗng');

  const packagePath = path.join(__dirname, '..', 'package.json');
  const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  assert.ok(pkg.scripts && pkg.scripts.start, 'Thiếu script start');
  assert.ok(pkg.scripts && pkg.scripts.test, 'Thiếu script test');

  console.log('Smoke test PASSED');
}

try {
  run();
} catch (error) {
  console.error('Smoke test FAILED:', error.message);
  process.exit(1);
}
