const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const { readJsonArray } = require('../src/repository-utils');

test('health: software repository json is readable array', () => {
  const filePath = path.join(__dirname, '..', 'data', 'software.json');
  const rows = readJsonArray(filePath);
  assert.ok(Array.isArray(rows));
  assert.ok(rows.length > 0);
});

test('health: package json has required scripts', () => {
  const packagePath = path.join(__dirname, '..', 'package.json');
  const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  assert.ok(pkg.scripts);
  assert.ok(pkg.scripts.start);
  assert.ok(pkg.scripts.test);
});
