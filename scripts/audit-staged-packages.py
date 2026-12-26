#!/usr/bin/env python3
"""Check exact, primed Ubuntu source-package versions against OSV.

Requires Ubuntu 24.04 apt metadata for the versions in the Snapcraft manifest.
Fails closed on missing metadata, truncated responses, and advisory matches.
Does not cover the base/content snaps or the embedded Chromium engine.
"""
import json
from pathlib import Path
import re
import subprocess
import sys
import urllib.request

import yaml


def staged_packages(manifest):
    entries = manifest.get("primed-stage-packages")
    if not isinstance(entries, list):
        raise ValueError("Missing primed-stage-packages inventory")
    result = set()
    for entry in entries:
        if not isinstance(entry, str) or "=" not in entry:
            raise ValueError(f"Unrecognized package entry: {entry!r}")
        name, version = entry.split("=", 1)
        if not re.fullmatch(r"[a-z0-9][a-z0-9+.-]*(?::[a-z0-9-]+)?", name) or not version:
            raise ValueError(f"Invalid staged package: {entry!r}")
        result.add((name, version))
    return sorted(result)


def parse_apt_source(metadata, name, version):
    for paragraph in metadata.split("\n\n"):
        fields = dict(line.split(": ", 1) for line in paragraph.splitlines()
                      if line and not line[0].isspace() and ": " in line)
        if fields.get("Package") != name.split(":")[0] or fields.get("Version") != version:
            continue
        source = fields.get("Source", name.split(":")[0])
        match = re.fullmatch(r"([a-z0-9][a-z0-9+.-]*)(?: \(([^)]+)\))?", source)
        if match:
            return match[1], match[2] or version
    raise ValueError(f"Exact Ubuntu source metadata not found for {name}={version}")


def resolve_source(name, version):
    result = subprocess.run(["apt-cache", "show", f"{name}={version}"], text=True,
                            capture_output=True, check=False)
    return parse_apt_source(result.stdout, name, version)


def osv_batch(sources):
    matches = []
    for offset in range(0, len(sources), 50):
        batch = sources[offset:offset + 50]
        queries = [{"package": {"name": name, "ecosystem": "Ubuntu:24.04:LTS"},
                    "version": version} for name, version in batch]
        request = urllib.request.Request(
            "https://api.osv.dev/v1/querybatch",
            data=json.dumps({"queries": queries}).encode(),
            headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(request, timeout=45) as response:
            results = json.load(response)["results"]
        if len(results) != len(batch):
            raise ValueError("Incomplete OSV response")
        for (name, version), result in zip(batch, results):
            if result.get("next_page_token"):
                raise ValueError("OSV response is truncated; perform a paginated review")
            if result.get("vulns"):
                matches.append({"source": name, "version": version, "advisories": result["vulns"]})
    return matches


def main():
    report = {"scope": "Primed Ubuntu 24.04 stage packages only; excludes base/content snaps and Electron",
              "packages": [], "unresolved": [], "matches": []}
    out = Path(sys.argv[2])
    try:
        manifest = yaml.safe_load(Path(sys.argv[1]).read_text(encoding="utf-8"))
        packages = staged_packages(manifest)
        sources = set()
        for name, version in packages:
            try:
                source = resolve_source(name, version)
                sources.add(source)
                report["packages"].append({"binary": name, "version": version,
                                           "source": source[0], "source_version": source[1]})
            except ValueError as error:
                report["unresolved"].append(str(error))
        report["matches"] = osv_batch(sorted(sources))
    except Exception as error:
        report["error"] = str(error)
    out.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    return int(bool(report.get("error") or report["unresolved"] or report["matches"]))


if __name__ == "__main__":
    sys.exit(main())
