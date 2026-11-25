"""PreToolUse hook: hard limits for an unattended hunt-run session.

Does nothing unless HUNT_RUN=1, which only scripts/hunt/run.py sets. Interactive sessions
are unaffected (human_gate.py still applies to them).

During a run it DENIES (never asks, because nobody is there to answer):
- any write to the authoritative design rules, the protected baseline, the test, lint and
  type configuration, the hook and skill definitions, and the project instruction files;
- any git command that changes anything. The driver owns git; agents only read it.

Gives an agent no way to turn a failing check green by loosening the check.
"""
import json
import os
import re
import sys

PROTECTED = [
    r"^docs/design-system/design-rules\.md$",
    r"^docs/design-system/design-rules-decisions\.md$",
    r"^scripts/hunt/",
    r"^hunt/baseline\.lock$",
    r"^hunt/checks\.json$",
    r"^\.claude/",
    r"^\.cursor/agents/",
    r"^\.cursor/skills/hunt-",
    r"^AGENTS\.md$",
    r"^CLAUDE\.md$",
    r"^phpunit\.xml$",
    r"^vitest\.config\.ts$",
    r"^eslint\.config\.js$",
    r"^tsconfig\.json$",
    r"^composer\.(json|lock)$",
    r"^package(-lock)?\.json$",
]
PROTECTED_RE = [re.compile(p) for p in PROTECTED]

GIT_WRITE = re.compile(
    r"\bgit\s+(?:-[a-zA-Z]\s+\S+\s+)*"
    r"(push|commit|add|merge|rebase|reset|checkout|restore|clean|stash|switch|tag|cherry-pick|"
    r"revert|rm|mv|worktree|pull|fetch|am|apply|branch\s+-[dDmM]|branch\s+--delete|config)\b"
)
INLINE_CODE = re.compile(r"\b(node\s+(-e|--eval|-p|--print)|php\s+-r|python3?\s+-c|ruby\s+-e|perl\s+-\w*e)\b")
WRITE_API = re.compile(r"(writeFile|appendFile|createWriteStream|copyFile|rename|unlink|rmSync|file_put_contents|fwrite|fopen|"
                       r"open\s*\([^)]*[\"'][wa]|\.write\s*\()", re.I)
NETWORK_TOOL = re.compile(r"\b(curl|wget)\b")
URL_HOST = re.compile(r"https?://([^/\s:'\"]+)", re.I)
LOCAL_HOSTS = {"127.0.0.1", "localhost", "[::1]", "0.0.0.0"}
DESTRUCTIVE_DB = re.compile(r"artisan\s+(migrate:(fresh|reset|rollback|refresh)|db:wipe)|DROP\s+(TABLE|DATABASE)", re.I)
SHELL_WRITES = (">", "sed -i", "perl -i", "tee ", "mv ", "cp ", "rm ", "ln ", "chmod ", "truncate ", "dd ")
PATH_IN_COMMAND = re.compile(r"[\w./-]+")


def deny(reason):
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "deny",
        "permissionDecisionReason": "hunt-run guard: " + reason,
    }}))
    sys.exit(0)


def relative(path):
    root = os.environ.get("CLAUDE_PROJECT_DIR", "") or os.getcwd()
    root = root.rstrip("/")
    if path.startswith(root + "/"):
        path = path[len(root) + 1:]
    return os.path.normpath(path)


def is_protected(rel):
    return any(rx.search(rel) for rx in PROTECTED_RE)


def main():
    if os.environ.get("HUNT_RUN") != "1":
        return
    event = json.load(sys.stdin)
    tool = event.get("tool_name", "")
    args = event.get("tool_input", {}) or {}

    if tool in ("Edit", "Write", "MultiEdit", "NotebookEdit"):
        target = args.get("file_path") or args.get("notebook_path") or ""
        if target and is_protected(relative(target)):
            deny("%s is protected during a run; record the problem in hunt/decisions.md instead" % relative(target))
        return

    if tool == "Bash":
        command = args.get("command", "")
        if GIT_WRITE.search(command):
            deny("git changes are made by the driver only; agents may read git state, not change it")
        if INLINE_CODE.search(command) and (WRITE_API.search(command) or any(
                is_protected(relative(tok)) for tok in PATH_IN_COMMAND.findall(command))):
            deny("inline interpreter code that writes files or names a protected path is not allowed during a run")
        if NETWORK_TOOL.search(command):
            hosts = URL_HOST.findall(command)
            if not hosts or any(h.lower() not in LOCAL_HOSTS for h in hosts):
                deny("curl and wget may only call a local server (127.0.0.1 or localhost) during a run")
        if DESTRUCTIVE_DB.search(command):
            deny("destructive database commands are not allowed during a run; use the test database through composer test")
        cleaned = command
        for harmless in ("2>&1", "2>/dev/null", ">/dev/null", "> /dev/null"):
            cleaned = cleaned.replace(harmless, "")
        if any(w in cleaned for w in SHELL_WRITES):
            for token in PATH_IN_COMMAND.findall(cleaned):
                if is_protected(relative(token)):
                    deny("shell write aimed at protected path %s" % relative(token))


if __name__ == "__main__":
    main()
