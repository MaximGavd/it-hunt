#!/usr/bin/env python3
"""Adapt the hunt driver's Claude CLI invocation to a Codex CLI invocation."""

import argparse
import json
import os
import re
import subprocess
import sys


def respond(text, error=False):
    print(json.dumps({"result": text, "is_error": error}))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("-p", required=True)
    parser.add_argument("--output-format")
    parser.add_argument("--permission-mode")
    parser.add_argument("--max-turns")
    parser.add_argument("--allowedTools", nargs="*")
    args = parser.parse_args()

    if args.max_turns:
        respond("Codex adapter cannot enforce Claude's --max-turns; remove that option.", True)
        return 1
    if os.environ.get("HUNT_CODEX_HOOKS_VERIFIED") != "1":
        respond(
            "Codex hunt is disabled until the project hooks have been reviewed, trusted, "
            "and verified in the actual run worktree. Set HUNT_CODEX_HOOKS_VERIFIED=1 "
            "only after that review.",
            True,
        )
        return 1

    prompt = (
        args.p
        + "\n\nThis session runs in Codex. For a full-tier phase read "
        ".cursor/skills/spec-implement/SKILL.md and use the project implementer and tester "
        "agents sequentially; the second must independently verify the first. Use the names "
        "defined in the worktree's .codex/agents files. Obey the HUNT MODE rules. "
        "Do not use Claude-specific tool names as evidence that a tool is available."
    )
    command = [
        "codex", "exec", "--json", "--sandbox", "workspace-write",
        "-c", 'approval_policy="never"', prompt,
    ]
    try:
        done = subprocess.run(command, capture_output=True, text=True)
    except OSError as exc:
        respond("Unable to start Codex: " + str(exc), True)
        return 1

    messages, errors = [], []
    completed = False
    for line in done.stdout.splitlines():
        try:
            event = json.loads(line)
        except ValueError:
            continue
        item = event.get("item") or {}
        if event.get("type") == "item.completed" and item.get("type") == "agent_message":
            messages.append(item.get("text", ""))
        if event.get("type") == "turn.completed":
            completed = True
        if event.get("type") in ("error", "turn.failed"):
            errors.append(str(event.get("error", event.get("message", ""))))
    failed = done.returncode != 0 or bool(errors) or not completed or not messages
    # The driver searches the result for HUNT_RESULT even on a non-limit error.
    # Never relay a success marker from an incomplete or failed Codex turn.
    text = "\n".join(errors if failed else messages[-1:])
    if failed and not errors:
        text = "Codex did not complete successfully."
    if not completed:
        text += "\nCodex did not report a completed turn."
    if failed:
        text += "\n" + done.stderr[-4000:]
        text = re.sub(r"HUNT_RESULT\s*:", "HUNT_RESULT (untrusted):", text)
    respond(text or "Codex produced no final message.", failed)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
