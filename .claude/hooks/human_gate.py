"""PreToolUse hook: route human-only spec changes from AGENTS.md to a permission prompt.

The spec folder is a contract. `spec-add` creates it; after that a human approves every
amendment. Returns `ask` (never `deny`) so the rule stays a human decision, made visibly.

Gated:
- Editing an existing spec contract file: spec.md, plan.md, research.md, data-model.md,
  source-brief.md, quickstart.md, or anything under contracts/.
- Changing tasks.md in any way other than flipping checkboxes.
- Rewriting an existing regression.md wholesale (it is append-only history).
- Shell writes (>, sed -i, tee, mv, cp, rm) aimed at any of those files.

Creating a new file passes, so `spec-add` can write a fresh folder after its file-plan gate.
"""
import json
import os
import re
import sys

CONTRACT = re.compile(
    r"(^|/)specs/[^/]+/(spec\.md|plan\.md|research\.md|data-model\.md|source-brief\.md"
    r"|quickstart\.md|contracts/[^\s'\"]+)"
)
TASKS = re.compile(r"(^|/)specs/[^/]+/tasks\.md$")
REGRESSION = re.compile(r"(^|/)specs/[^/]+/regression\.md$")
SHELL_TARGET = re.compile(r"specs/[^\s'\"]+")
SHELL_WRITES = (">", "sed -i", "perl -i", "tee ", "mv ", "cp ", "rm ")
CHECKBOX = re.compile(r"- \[[ xX]\]")


def ask(reason):
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "ask",
        "permissionDecisionReason": reason,
    }}))
    sys.exit(0)


def relative(path):
    root = os.environ.get("CLAUDE_PROJECT_DIR", "")
    if root and path.startswith(root.rstrip("/") + "/"):
        return path[len(root.rstrip("/")) + 1:]
    return path


def checkbox_only(old, new):
    return CHECKBOX.sub("- [ ]", old or "") == CHECKBOX.sub("- [ ]", new or "")


event = json.load(sys.stdin)
tool = event.get("tool_name", "")
args = event.get("tool_input", {}) or {}

if tool == "Bash":
    command = args.get("command", "")
    writes = command
    for harmless in ("2>&1", "2>/dev/null", ">/dev/null", "> /dev/null"):
        writes = writes.replace(harmless, "")
    if any(w in writes for w in SHELL_WRITES):
        targets = [t for t in SHELL_TARGET.findall(command)
                   if CONTRACT.search(t) or TASKS.search(t) or REGRESSION.search(t)]
        if targets:
            ask("AGENTS.md: %s is part of a spec contract; a human approves shell writes to it."
                % targets[0])
elif tool in ("Edit", "Write", "MultiEdit"):
    path = args.get("file_path", "")
    rel = relative(path)
    exists = os.path.exists(path)
    if CONTRACT.search(rel) and exists:
        ask("AGENTS.md: %s is a spec contract file. Only spec-add creates it; a human "
            "approves every amendment." % rel)
    if TASKS.search(rel) and exists:
        if tool == "Write":
            ask("AGENTS.md: rewriting %s whole. Only checkbox state may change outside spec-add."
                % rel)
        edits = args.get("edits") or [args]
        if not all(checkbox_only(e.get("old_string"), e.get("new_string")) for e in edits):
            ask("AGENTS.md: this edit to %s changes more than checkbox state." % rel)
    if REGRESSION.search(rel) and exists and tool == "Write":
        ask("AGENTS.md: %s is append-only history; rewriting it whole needs a human." % rel)
