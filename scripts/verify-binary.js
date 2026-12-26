'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { getCurrentFuseWire, FuseV1Options } = require('@electron/fuses');

(async () => {
  const binary = process.argv[2] ?? 'dist/linux-unpacked/istekram';
  const wire = await getCurrentFuseWire(binary);
  const expected = new Map([
    [FuseV1Options.RunAsNode, 48],
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable, 48],
    [FuseV1Options.EnableNodeCliInspectArguments, 48],
    [FuseV1Options.OnlyLoadAppFromAsar, 49],
    [FuseV1Options.GrantFileProtocolExtraPrivileges, 48]
  ]);
  for (const [key, value] of expected) {
    assert.equal(wire[key], value, `Unexpected packaged fuse: ${FuseV1Options[key]}`);
  }
  assert.ok(fs.existsSync(path.join(path.dirname(binary), 'resources', 'app.asar')),
    'Packaged ASAR is missing');
  console.log('Packaged Electron fuses and ASAR verified.');
})().catch(error => { console.error(error); process.exitCode = 1; });
