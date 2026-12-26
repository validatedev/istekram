<div>
    <h1 align="center">Istekram</h1>
    <h3 align="center"><img width="128" height="128" src="res/img/icon.png"/><br>A simple app for Instagram</h3>
</div>


<p align="center">
  <a href="https://snapcraft.io/istekram">
    <img src="https://raw.githubusercontent.com/snapcore/snap-store-badges/67b9079ba70d64936315fb7e3c4d9c6acc956385/EN/%5BEN%5D-snap-store-black-uneditable.svg" alt="Get it from the Snap Store">
  </a>
</p>

<p align="center">
  <img width= "70%" src="https://dashboard.snapcraft.io/site_media/appmedia/2020/07/istekram.png"/>
</p>

## Build from source

Use Node.js 24 and npm on Linux. For the Snap, install Snapcraft and
configure its local build provider (LXD or Multipass) before building.

```sh
npm ci
npm test
npm start
npm run dist
```

The last command builds a local Snap artifact in `dist/`; it does not
publish it. Electron Builder generates a strict core24 Snap manifest. To
preserve Chromium's renderer sandbox it explicitly requests the
`browser-support` plug with `allow-sandbox: true`. This requires Snap Store
approval and a connected interface on test systems. Do not remove this
attribute or work around launch failures with `--no-sandbox`.

The build-only dependency overrides remove advisories in the packaging
tooling; revisit them when Electron Builder adopts the patched versions.

Istekram is an unofficial wrapper for Instagram's website. The app keeps
Instagram in a sandboxed window, opens other web links in your default
browser, and denies native permission requests by default. Camera and
microphone features and authentication that requires cross-site navigation
may require a regular browser.

Before publishing a new release, test the built Snap on a supported Linux
desktop: clean install, upgrade from 0.3.1, Instagram sign-in/sign-out,
feed navigation, a direct message, opening an external link, and restart
with an existing session. Test with your own account; never include
credentials or cookies in logs or bug reports.
