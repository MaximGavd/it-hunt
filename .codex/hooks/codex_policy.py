"""Supplement the existing hooks for Codex's apply_patch and non-interactive mode."""

import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHECKBOX = re.compile(r"- \[[ xX]\]")
CONTRACT = re.compile(
    r"^specs/[^/]+/(?:spec\.md|plan\.md|research\.md|data-model\.md|"
    r"source-brief\.md|quickstart\.md|contracts/)"
)
TASKS = re.compile(r"^specs/[^/]+/tasks\.md$")
REGRESSION = re.compile(r"^specs/[^/]+/regression\.md$")
PROTECTED = re.compile(
    r"^(?:\.codex/|\.claude/|\.agents/skills/|\.cursor/agents/|"
    r"\.cursor/skills/hunt-|scripts/hunt/|hunt/(?:baseline\.lock|checks\.json)$|"
    r"docs/design-system/design-rules(?:-decisions)?\.md$|"
    r"AGENTS\.md$|CLAUDE\.md$|phpunit\.xml$|vitest\.config\.ts$|"
    r"eslint\.config\.js$|tsconfig\.json$|composer\.(?:json|lock)$|"
    r"package(?:-lock)?\.json$)"
)
SENSITIVE = re.compile(r"(^|/)(?:\.env(?:\.[^/]*)?|auth\.json)(?:/|$)")


def deny(reason):
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "deny",
        "permissionDecisionReason": reason,
    }}))


def relative(path, cwd, root):
    return os.path.relpath(os.path.realpath(os.path.join(cwd, path)), root)


def check_patch(command, cwd, hunt):
    current = None
    removed, added = [], []
    root = os.path.realpath(os.environ.get("CLAUDE_PROJECT_DIR") or cwd)
    if "*** Begin Patch" not in command or "*** End Patch" not in command:
        return "Unrecognized patch format."

    def check_section():
        if not current:
            return None
        action, path = current
        if path == ".." or path.startswith("../") or SENSITIVE.search(path):
            return "Path is outside the workspace or sensitive: " + path
        if hunt and PROTECTED.search(path):
            return "Protected during hunt: " + path
        if CONTRACT.search(path) and os.path.exists(os.path.join(root, path)):
            return "Existing spec contracts require human approval: " + path
        if TASKS.search(path) and os.path.exists(os.path.join(root, path)):
            if action != "Update File" or [
                CHECKBOX.sub("- [ ]", line) for line in removed
            ] != [CHECKBOX.sub("- [ ]", line) for line in added]:
                return "Only checkbox changes are allowed in " + path
        if REGRESSION.search(path) and (action == "Delete File" or removed):
            return "Regression history is append-only: " + path
        return None

    for line in command.splitlines():
        header = re.match(r"^\*\*\* (Add File|Update File|Delete File|Move to): (.+)$", line)
        if header:
            problem = check_section()
            if problem:
                return problem
            action, path = header.groups()
            current = (action, relative(path, cwd, root))
            removed, added = [], []
        elif current and line.startswith("-"):
            removed.append(line[1:])
        elif current and line.startswith("+"):
            added.append(line[1:])
    return check_section()


def main():
    event = json.load(sys.stdin)
    tool = event.get("tool_name", "")
    args = event.get("tool_input") or {}
    cwd = os.path.abspath(event.get("cwd") or os.getcwd())
    hunt = os.environ.get("HUNT_RUN") == "1"
    if tool == "apply_patch":
        reason = check_patch(args.get("command", ""), cwd, hunt)
        if reason:
            deny(reason)
    elif tool == "Bash":
        command = args.get("command", "")
        if hunt and re.search(r"(?<![\w-])(?:\.env(?:\.[\w.-]+)?|auth\.json)(?![\w.-])", command):
            deny("Sensitive configuration files may not be accessed during a hunt run.")
            return
        if hunt and ".codex/" in command and re.search(
            r"(?:>|\b(?:tee|mv|cp|rm|sed\s+-i|chmod|ln)\b)", command
        ):
            deny("Codex configuration is protected during a hunt run.")
            return
        # Codex does not support PreToolUse "ask"; fail closed when the existing
        # human gate requests approval, instead of silently allowing the command.
        hook = os.path.join(ROOT, ".codex", "hooks", "human_gate.py")
        result = subprocess.run(
            [sys.executable, hook], input=json.dumps(event), text=True,
            capture_output=True, env=dict(os.environ, CLAUDE_PROJECT_DIR=cwd),
        )
        if result.returncode:
            deny("Human gate failed; cannot authorize this command.")
        elif result.stdout.strip():
            try:
                decision = json.loads(result.stdout)["hookSpecificOutput"]
                if decision.get("permissionDecision") in ("ask", "deny"):
                    deny(decision.get("permissionDecisionReason", "Human approval required."))
            except (ValueError, KeyError, TypeError):
                deny("Human gate returned an invalid response.")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        deny("Codex safety hook failed; action denied.")
