#!/usr/bin/env python3
"""Design lint: a protected baseline check for the hunt-run loop.

Scans the frontend code (never the rules files) for the anti-patterns in
docs/design-system/design-rules.md section 5 that can be found statically.

It is a ratchet. `design_lint.baseline.json` records how many findings each rule
had when the baseline was last written. `check` fails when any rule has MORE
findings than that. Fixing violations is always welcome; adding one is not.

Only a human runs `baseline`. During a hunt run the hook in
.claude/hooks/hunt_guard.py denies writes to this folder.

Usage:
    design_lint.py check      exit 1 if any rule exceeds its baseline
    design_lint.py report     print every finding
    design_lint.py baseline   write the current counts as the new baseline
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
BASELINE = os.path.join(HERE, "design_lint.baseline.json")
SCAN_DIRS = ["resources/js", "resources/css"]
EXTS = (".tsx", ".ts", ".css")

# rule id -> (description, regex applied per line, optional extra line filter)
# EXEMPT: rule id -> regex of paths where the rule does not apply (the shared custom
# controls are the one legitimate place for the native element they replace).
EXEMPT = {
    "native-number-input": re.compile(r"(^|/)components/number-input\.tsx$|\.css$"),
}
COMMENT = re.compile(r"^\s*(\*|//|/\*|\{/\*)")
RULES = {
    "hover-motion": (
        "No transform, translate, scale or rotate on hover (design-rules 2.2, 3.5)",
        re.compile(r"(?:group-)?hover:-?(?:translate|scale|rotate|skew)\b"),
        None,
    ),
    "cta-gradient": (
        "No gradient on the main (brand red) button (design-rules 3.2)",
        re.compile(r"bg-gradient-to-|linear-gradient\("),
        re.compile(r"bg-brand|--brand|cta|brand-red", re.I),
    ),
    "cta-hover-shadow": (
        "No box-shadow on main button hover (design-rules 3.2)",
        re.compile(r"hover:shadow"),
        re.compile(r"bg-brand|cta|brand-red", re.I),
    ),
    "native-select": (
        "No native select element (design-rules 3.4, 4.2)",
        re.compile(r"<select[\s>]"),
        None,
    ),
    "native-number-input": (
        "No native number input spinner (design-rules 3.4)",
        re.compile(r"""type\s*=\s*\{?\s*["']number["']"""),
        None,
    ),
    "css-capitalize": (
        "Tags use the shared formatter, not CSS capitalize (decision Q6)",
        re.compile(r"(?:\bcapitalize\b|text-transform\s*:\s*capitalize)"),
        None,
    ),
}


def iter_files():
    for rel in SCAN_DIRS:
        base = os.path.join(ROOT, rel)
        for dirpath, _dirs, files in os.walk(base):
            if "node_modules" in dirpath:
                continue
            for name in files:
                if name.endswith(EXTS) and ".test." not in name:
                    yield os.path.join(dirpath, name)


def scan(files=None):
    """Return {rule: [(relpath, lineno, text), ...]}."""
    found = {rule: [] for rule in RULES}
    for path in (files if files is not None else iter_files()):
        try:
            with open(path, encoding="utf-8") as handle:
                lines = handle.read().splitlines()
        except (OSError, UnicodeDecodeError):
            continue
        rel = os.path.relpath(path, ROOT)
        for number, line in enumerate(lines, start=1):
            if COMMENT.match(line):
                continue
            for rule, (_desc, pattern, extra) in RULES.items():
                if rule in EXEMPT and EXEMPT[rule].search(rel):
                    continue
                if pattern.search(line) and (extra is None or extra.search(line)):
                    found[rule].append((rel, number, line.strip()[:160]))
    return found


def counts(found):
    return {rule: len(items) for rule, items in found.items()}


def load_baseline():
    try:
        with open(BASELINE, encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, ValueError):
        return None


def compare(found, baseline):
    """Return a list of (rule, now, allowed) for every rule that got worse."""
    worse = []
    now = counts(found)
    for rule in RULES:
        allowed = (baseline or {}).get(rule, 0)
        if now[rule] > allowed:
            worse.append((rule, now[rule], allowed))
    return worse


def main(argv):
    command = argv[1] if len(argv) > 1 else "check"
    found = scan()
    if command == "report":
        for rule, items in found.items():
            print("%s: %d  (%s)" % (rule, len(items), RULES[rule][0]))
            for rel, number, text in items:
                print("  %s:%d  %s" % (rel, number, text))
        return 0
    if command == "baseline":
        with open(BASELINE, "w", encoding="utf-8") as handle:
            json.dump(counts(found), handle, indent=2, sort_keys=True)
            handle.write("\n")
        print("baseline written:", counts(found))
        return 0
    baseline = load_baseline()
    if baseline is None:
        print("design-lint: no baseline file; run `design_lint.py baseline` once (human).")
        return 2
    worse = compare(found, baseline)
    if worse:
        for rule, now, allowed in worse:
            print("design-lint FAIL %s: %d findings, baseline allows %d  (%s)" % (rule, now, allowed, RULES[rule][0]))
            for rel, number, text in found[rule][-5:]:
                print("  %s:%d  %s" % (rel, number, text))
        return 1
    print("design-lint ok", counts(found))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
