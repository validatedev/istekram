'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('security overrides preserve the packaging tools’ older minimatch APIs', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'istekram-tooling-'));
  t.after(() => fs.rmSync(directory, {recursive: true, force: true}));
  fs.writeFileSync(path.join(directory, 'fixture.json'), '{}');
  assert.ok(require('glob').sync('*.json', {cwd: directory}).includes('fixture.json'));
  const list = new (require('filelist').FileList)();
  assert.ok(list.include(path.join(directory, '*.json')).toArray().includes(path.join(directory, 'fixture.json')));
  const result = require('dir-compare').compareSync(directory, directory, {includeFilter: '*.json'});
  assert.equal(result.same, true);
});
