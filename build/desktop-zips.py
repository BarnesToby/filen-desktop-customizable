"""Wrap each unpacked Electron app in one directory, retaining Linux executable bits."""

from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile

platform, prefix = sys.argv[1:]
executable = {"linux": "filen-customizable", "win": "Filen Customizable.exe"}[platform]

for arch, suffix in (("x64", ""), ("arm64", "-arm64")):
    source = Path("prod") / f"{platform}{suffix}-unpacked"
    name = f"{prefix}-{arch}"
    for required in (executable, "resources/app.asar"):
        if not (source / required).is_file():
            raise FileNotFoundError(source / required)

    with ZipFile(Path("prod") / f"{name}.zip", "w", ZIP_DEFLATED, compresslevel=5) as archive:
        for entry in sorted(source.rglob("*")):
            archive.write(entry, Path(name) / entry.relative_to(source))
