<div align="center">
  <h1>Istekram</h1>
  <img width="128" height="128" src="res/img/icon.png" alt="Istekram icon"/>
  <p>A simple, unofficial Instagram website wrapper for Linux.</p>
</div>

<p align="center">
  <a href="https://snapcraft.io/istekram">
    <img src="https://raw.githubusercontent.com/snapcore/snap-store-badges/67b9079ba70d64936315fb7e3c4d9c6acc956385/EN/%5BEN%5D-snap-store-black-uneditable.svg" alt="Get it from the Snap Store">
  </a>
</p>

> The 0.4.0 modernization is a release candidate. Until its release checks
> are complete and a new Snap is available, use Instagram in a supported
> browser rather than relying on older Istekram releases.

## Develop and verify

Use Node.js 24 and npm on Linux. Install dependencies without lifecycle
scripts, verify their registry signatures and known advisory status, then
explicitly download the pinned Electron development binary.

```sh
npm ci --ignore-scripts
npm audit
npm audit signatures
node node_modules/electron/install.js
npm test
npm start
```

Run the real Electron smoke test on a Linux desktop or with Xvfb
(`xvfb-run -a npm run test:electron`). It uses local synthetic web responses,
not Instagram credentials or a live account. Do not pass `--no-sandbox`.

Build and inspect an unpacked Linux application:

```sh
npm run build:linux
npm run verify:binary
```

The packaging tool overrides address known advisories while keeping older
tool APIs compatible. The tests cover those APIs; revisit the overrides
when Electron Builder adopts patched compatible versions.

## Snap candidate

Install Snapcraft and configure its local build provider (LXD or Multipass).
Build a local Snap with its Ubuntu package manifest:

```sh
SNAPCRAFT_BUILD_INFO=1 npm run dist
python3 scripts/verify-snap.py dist/istekram_0.4.0_amd64.snap dist/verification
python3 scripts/audit-staged-packages.py dist/verification/snapcraft-manifest.yaml dist/verification/staged-package-audit.json
```

The inspection script requires `squashfs-tools` and Python 3 with PyYAML.
The staged package audit requires up-to-date Ubuntu 24.04 apt metadata and
access to OSV. It resolves exact binary package versions to Ubuntu source
packages, reports matches and fails if the inventory or lookup is incomplete.
It is not a scan of the separate base/content snaps or embedded Chromium.

The build never publishes to the Snap Store. Electron Builder generates a
strict core24 Snap. The `browser-support` plug explicitly requests
`allow-sandbox: true` to preserve Chromium's sandbox. This requires Snap Store
approval and connection of the interface on test systems. Do not remove this
attribute or use `--no-sandbox` to make the Snap launch.

For an unsigned test artifact on a disposable Linux desktop only:

```sh
sudo snap install --dangerous ./dist/istekram_0.4.0_amd64.snap
sudo snap connect istekram:browser-support
snap connections istekram
snap run istekram
```

If the interface or sandbox cannot be established, stop and investigate; do
not choose classic/devmode confinement or weaken Chromium.

## Security and release checks

Istekram runs Instagram's site in a sandboxed renderer with Node integration
disabled, restricts in-app navigation to Instagram, sends other web links to
the default browser, and denies native permission requests by default.
Camera and microphone features and authentication that requires cross-site
navigation may require a regular browser.

Before merging a release candidate or publishing:

- Pass CI's unit tests, real Electron smoke test, full npm audit and registry
  signature verification, unpacked packaging and packaged fuse inspection.
- Build the actual Snap and inspect its strict manifest, browser-sandbox
  launcher, actual binary fuses, hash and staged package advisory report.
  Review separate core24 and GNOME/GPU content Snap security updates, and
  recheck Electron and Chromium advisories near release. The version checks
  are scoped, not proof of absence of vulnerabilities.
- Verify install and launch under confinement, sandbox interface connection
  and renderer isolation on a real supported Linux desktop. Test clean
  install and upgrade from 0.3.1, Instagram sign-in/sign-out, feed, direct
  messages, external links, file picker and persistence after restart.
- Confirm any Snap Store permission grant before distributing the candidate.
  Never share credentials, session cookies or verification codes in logs,
  issues or pull requests.

The GitHub workflow runs checks and retains local build artifacts for review;
it never publishes or uses Snap Store credentials.
