"""Deterministic tests for release inspection. No network or Snapcraft required."""
import importlib.util
import unittest
from pathlib import Path


def load(filename):
    spec = importlib.util.spec_from_file_location(filename, Path(__file__).parents[1] / "scripts" / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


verify = load("verify-snap.py")
audit = load("audit-staged-packages.py")


class ReleaseChecks(unittest.TestCase):
    def setUp(self):
        self.metadata = {
            "name": "istekram", "version": "0.4.0", "base": "core24",
            "confinement": "strict", "architectures": ["amd64"],
            "plugs": {"browser-support": {"interface": "browser-support", "allow-sandbox": True}},
            "apps": {"istekram": {"command": "command.sh", "plugs": ["browser-support"]}},
        }
        self.launcher = b'#!/bin/sh\nexec "$SNAP/app/istekram" "$@"\n'

    def test_strict_metadata_and_launcher(self):
        verify.verify_manifest(self.metadata, self.launcher, "0.4.0")
        with self.assertRaises(AssertionError):
            verify.verify_manifest(self.metadata, self.launcher + b' --no-sandbox', "0.4.0")
        self.metadata["plugs"]["browser-support"]["allow-sandbox"] = False
        with self.assertRaises(AssertionError):
            verify.verify_manifest(self.metadata, self.launcher, "0.4.0")

    def test_missing_or_unversioned_package_inventory_fails(self):
        for manifest in [{}, {"primed-stage-packages": ["libnss3"]}]:
            with self.assertRaises(ValueError):
                audit.staged_packages(manifest)

    def test_versioned_inventory_and_exact_source_resolution(self):
        self.assertEqual(audit.staged_packages({"primed-stage-packages": [
            "libnss3:amd64=2:3.98-1", "libnss3:amd64=2:3.98-1"]}),
            [("libnss3:amd64", "2:3.98-1")])
        metadata = "Package: libnss3\nSource: nss (2:3.98-1)\nVersion: 2:3.98-1\n"
        self.assertEqual(audit.parse_apt_source(metadata, "libnss3:amd64", "2:3.98-1"), ("nss", "2:3.98-1"))
        with self.assertRaises(ValueError):
            audit.parse_apt_source(metadata, "libnss3", "2:3.97-1")


if __name__ == "__main__":
    unittest.main()
