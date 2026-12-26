#!/usr/bin/env python3
"""Inspect the actual Snap (without executing it) and preserve its build manifest."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile

import yaml


def read_snap(snap, filename):
    return subprocess.check_output(["unsquashfs", "-cat", str(snap), filename])


def verify_manifest(metadata, launcher, version):
    app = metadata["apps"]["istekram"]
    assert metadata["name"] == "istekram" and str(metadata["version"]) == version
    assert metadata["base"] == "core24" and metadata["confinement"] == "strict"
    assert "amd64" in metadata["architectures"]
    assert metadata["plugs"]["browser-support"]["interface"] == "browser-support"
    assert metadata["plugs"]["browser-support"]["allow-sandbox"] is True
    assert "browser-support" in app["plugs"] and app["command"] == "command.sh"
    assert b' "$SNAP/app/istekram" "$@"' in launcher
    assert b"--no-sandbox" not in launcher


def main():
    snap = Path(sys.argv[1]).resolve()
    output = Path(sys.argv[2])
    output.mkdir(parents=True, exist_ok=True)
    with open("package.json", encoding="utf-8") as f:
        version = json.load(f)["version"]
    metadata = read_snap(snap, "meta/snap.yaml")
    launcher = read_snap(snap, "command.sh")
    verify_manifest(yaml.safe_load(metadata), launcher, version)
    # An absent manifest is not a successful security audit.
    manifest = read_snap(snap, "snap/manifest.yaml")
    assert isinstance(yaml.safe_load(manifest), dict), "Invalid Snapcraft manifest"
    (output / "snap-metadata.yaml").write_bytes(metadata)
    (output / "snapcraft-manifest.yaml").write_bytes(manifest)
    with snap.open("rb") as f:
        digest = hashlib.file_digest(f, "sha256").hexdigest()
    (output / "SHA256SUMS").write_text(f"{digest}  {snap.name}\n", encoding="utf-8")
    # Inspect the actual binary in the Snap rather than trusting the pre-pack build.
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        (root / "resources").mkdir()
        (root / "istekram").write_bytes(read_snap(snap, "app/istekram"))
        (root / "resources/app.asar").write_bytes(read_snap(snap, "app/resources/app.asar"))
        subprocess.run(["node", "scripts/verify-binary.js", str(root / "istekram")], check=True)
    print("Strict Snap metadata, sandbox launcher, fuses, ASAR and build manifest verified.")


if __name__ == "__main__":
    main()
