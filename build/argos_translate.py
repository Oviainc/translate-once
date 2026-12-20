# Argos Translate bridge for build/generate.js.
# Reads JSON lines on stdin: {"id": 0, "text": "..."} and writes one
# JSON line per input with the translated text, for the language pair
# given as arguments: argos_translate.py en de
# Requires the argostranslate package and its model for the pair,
# installed once (argospm or the package index) on the build machine.
# Nothing here runs at page run time: translation happens once, at
# build time, on the builder's own machine.
import sys
import json

import argostranslate.package
import argostranslate.translate


def ensure_package(from_code, to_code):
    installed = argostranslate.package.get_installed_packages()
    for pkg in installed:
        if pkg.from_code == from_code and pkg.to_code == to_code:
            return True
    argostranslate.package.update_package_index()
    available = argostranslate.package.get_available_packages()
    for pkg in available:
        if pkg.from_code == from_code and pkg.to_code == to_code:
            argostranslate.package.install_from_path(pkg.download())
            return True
    return False


def main():
    from_code, to_code = sys.argv[1], sys.argv[2]
    if not ensure_package(from_code, to_code):
        sys.stderr.write(f"no argos package for {from_code} -> {to_code}\n")
        return 1
    out = sys.stdout
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        row = json.loads(line)
        translated = argostranslate.translate.translate(row["text"], from_code, to_code)
        out.write(json.dumps({"id": row["id"], "text": translated}, ensure_ascii=False) + "\n")
    out.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main())
