#!/usr/bin/env python3
"""hunt-run: the driver that works through an approved backlog, one phase per fresh session.

Plan: see "Planning new AI Approach" and "Autonomous redesign flow" in the redesign canvas.

    run.py status                 queue and per-slice progress
    run.py lock                   record hashes of the protected baseline (a human does this)
    run.py check                  verify the baseline and run the independent checks now
    run.py run [--execute]        work through hunt/queue.md. Dry run unless --execute
    run.py redesign [--execute]   the autonomous redesign: stages 2 to 4, then the loop

Hard rules, enforced here and by .claude/hooks/hunt_guard.py:
  - only on a branch named hunt/YYYY-MM-DD, with a clean tree
  - the driver owns git; each phase gets its own hunt/NNN-pX branch, merged only on GREEN
  - never pushes; never touches dev or main
  - phase and time caps; two RED phases in a row stop the run; a limit error saves state and exits 75
"""
import argparse
import datetime
import glob
import hashlib
import json
import os
import re
import subprocess
import sys
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HUNT = os.path.join(ROOT, "hunt")
STATE = os.path.join(HUNT, "state.json")
QUEUE = os.path.join(HUNT, "queue.md")
PROGRESS = os.path.join(HUNT, "progress.md")
DECISIONS = os.path.join(HUNT, "decisions.md")
SUMMARY = os.path.join(HUNT, "summary.md")
CHECKS = os.path.join(HUNT, "checks.json")
LOCK = os.path.join(HUNT, "baseline.lock")
REFERENCES = os.path.join(ROOT, "docs", "design-reference")
LINT = os.path.join(ROOT, "scripts", "hunt", "baseline", "design_lint.py")

RUN_BRANCH = re.compile(r"^hunt/\d{4}-\d{2}-\d{2}(-[a-z0-9]+)?$")
PHASE = re.compile(r"^##\s+Phase\s+(\d+)\s*[:.\-—–]?\s*(.*)$")
TASK = re.compile(r"^\s*-\s+\[( |x|X)\]\s+(.*)$")
RESULT = re.compile(r"HUNT_RESULT:\s*(GREEN|RED|OPEN_DECISION|BLOCKED)")
LIMIT = re.compile(r"(usage limit|rate.?limit|limit reached|too many requests|overloaded|quota)", re.I)
CHEAT = re.compile(
    r"(markTestSkipped|->skip\(|\bit\.skip\b|\btest\.skip\b|\bxit\(|eslint-disable|@ts-ignore|"
    r"@ts-expect-error|phpcs:ignore|@codeCoverageIgnore)"
)
FOUNDATIONAL = re.compile(r"setup|foundational", re.I)
TIERS = ("direct", "single", "full")
EXIT_LIMIT = 75

PROTECTED_LOCK = [
    "docs/design-system/design-rules.md",
    "docs/design-system/design-rules-decisions.md",
    "hunt/checks.json",
    ".claude/settings.json",
    ".claude/hooks/hunt_guard.py",
    ".claude/hooks/human_gate.py",
    "phpunit.xml",
    "vitest.config.ts",
    "eslint.config.js",
    "tsconfig.json",
]
PROTECTED_DIRS = ["scripts/hunt"]
# The driver's own files. They are written only while on the run branch and committed on their own,
# never into a phase commit: a phase branch that carried them would delete them on switching back.
BOOKKEEPING = ["hunt/state.json", "hunt/progress.md", "hunt/decisions.md", "hunt/summary.md"]

ALLOWED_TOOLS = [
    "Read", "Grep", "Glob", "Edit", "Write", "Skill", "Agent",
    "Bash(composer:*)", "Bash(php:*)", "Bash(npm:*)", "Bash(npx:*)", "Bash(node:*)",
    "Bash(git status:*)", "Bash(git diff:*)", "Bash(git log:*)", "Bash(git show:*)",
    "Bash(ls:*)", "Bash(cat:*)", "Bash(grep:*)", "Bash(find:*)", "Bash(wc:*)", "Bash(head:*)",
    "Bash(tail:*)", "Bash(sed -n:*)", "Bash(mkdir:*)", "Bash(playwright-cli:*)", "Bash(curl:*)",
]

HUNT_MODE = """HUNT MODE (unattended). Nobody can answer questions during this run, so never ask one.
- Work only on the phase named below. Do not start another phase.
- Do not run git. The driver makes every commit.
- Do not edit protected files: docs/design-system/design-rules.md, design-rules-decisions.md, scripts/hunt/,
  .claude/, project instruction files, or test, lint and type configuration. If a task needs that, stop and
  report OPEN_DECISION.
- If a choice would change behaviour or a contract and the spec does not settle it, do not guess:
  report OPEN_DECISION with the options and what each would commit the code to.
- At most ONE remediation round, then report RED. Never weaken a test, check or criterion to get a pass.
- End your final message with exactly one line: HUNT_RESULT: GREEN | RED | OPEN_DECISION | BLOCKED
"""


# ---------------------------------------------------------------- parsing

def parse_queue(text):
    """Lines like `- specs/005-x tier=full`. Everything else is ignored."""
    entries = []
    for line in text.splitlines():
        match = re.match(r"^-\s+(specs/\S+)(.*)$", line.strip())
        if not match:
            continue
        options = dict(re.findall(r"(\w+)=(\S+)", match.group(2)))
        tier = options.get("tier", "full")
        entries.append({"path": match.group(1).rstrip("/"), "tier": tier if tier in TIERS else "full"})
    return entries


def parse_tasks(text):
    phases = []
    current = None
    for line in text.splitlines():
        phase = PHASE.match(line)
        if phase:
            current = {"number": int(phase.group(1)), "title": phase.group(2).strip(), "heading": line.strip(), "tasks": []}
            phases.append(current)
            continue
        task = TASK.match(line)
        if task and current is not None:
            body = task.group(2)
            ident = re.match(r"(T\d+)", body)
            tier = re.search(r"\[tier:\s*(direct|single|full)\]", body)
            current["tasks"].append({
                "id": ident.group(1) if ident else "?",
                "done": task.group(1) in ("x", "X"),
                "needs_human": "[needs-human]" in body,
                "tier": tier.group(1) if tier else None,
            })
    return phases


def unticked(phase):
    return [t for t in phase["tasks"] if not t["done"]]


def phase_tier(entry_tier, phase):
    tiers = [t["tier"] for t in unticked(phase) if t["tier"]]
    if not tiers:
        return entry_tier
    return max(tiers, key=TIERS.index)


def select(queue, state, root=ROOT):
    """Return (target, skips). target is the next runnable phase or None.

    skips are (slice, phase_number_or_None, reason). A blocked phase is parked on its own and later
    phases still run, because story phases are independent. Only a foundational or setup phase that
    is parked parks its whole slice, since everything after it depends on it.
    """
    skips = []
    for entry in queue:
        key = entry["path"]
        if key in state["blocked"] or key in state["skipped"]:
            continue
        tasks_path = os.path.join(root, key, "tasks.md")
        if not os.path.exists(tasks_path):
            skips.append((key, None, "no tasks.md"))
            continue
        with open(tasks_path, encoding="utf-8") as handle:
            phases = parse_tasks(handle.read())
        parked = dict(state["skipped_phases"].get(key, {}))
        for phase in phases:
            if not unticked(phase):
                continue
            number = str(phase["number"])
            reason = parked.get(number)
            if reason is None and any(t["needs_human"] for t in unticked(phase)):
                reason = "Phase %d has a needs-human task" % phase["number"]
                skips.append((key, phase["number"], reason))
                parked[number] = reason
            if reason is not None:
                if FOUNDATIONAL.search(phase["title"]):
                    break
                continue
            return {"slice": key, "phase": phase, "tier": phase_tier(entry["tier"], phase)}, skips
    return None, skips


# ---------------------------------------------------------------- state and files

def load_state():
    try:
        with open(STATE, encoding="utf-8") as handle:
            state = json.load(handle)
    except (OSError, ValueError):
        state = {}
    for key, default in (("blocked", {}), ("skipped", {}), ("skipped_phases", {}), ("history", []),
                         ("consecutive_red", 0), ("tests_baseline", None), ("redesign_done", [])):
        state.setdefault(key, default)
    # Older runs parked a whole slice on an open decision. Narrow those to the phase that asked.
    for key, reason in list(state["skipped"].items()):
        match = re.search(r"Phase (\d+)", reason)
        if reason.startswith("open decision") and match:
            state["skipped_phases"].setdefault(key, {})[match.group(1)] = reason
            del state["skipped"][key]
    return state


def save_state(state):
    with open(STATE, "w", encoding="utf-8") as handle:
        json.dump(state, handle, indent=2, sort_keys=True)
        handle.write("\n")


def now():
    return datetime.datetime.now().strftime("%Y-%m-%d %H:%M")


def append(path, text):
    with open(path, "a", encoding="utf-8") as handle:
        handle.write(text)


def log_progress(line):
    append(PROGRESS, "- %s  %s\n" % (now(), line))
    print(line)


# ---------------------------------------------------------------- baseline lock

def protected_files(root=ROOT):
    files = [f for f in PROTECTED_LOCK if os.path.exists(os.path.join(root, f))]
    for folder in PROTECTED_DIRS:
        for dirpath, dirs, names in os.walk(os.path.join(root, folder)):
            dirs[:] = [d for d in dirs if d != "__pycache__"]
            for name in names:
                if name.endswith((".py", ".json")):
                    files.append(os.path.relpath(os.path.join(dirpath, name), root))
    return sorted(set(files))


def digest(root=ROOT):
    result = {}
    for rel in protected_files(root):
        with open(os.path.join(root, rel), "rb") as handle:
            result[rel] = hashlib.sha256(handle.read()).hexdigest()
    return result


def lock_changes(root=ROOT):
    """Files whose hash differs from the recorded lock. None when there is no lock."""
    try:
        with open(os.path.join(root, "hunt", "baseline.lock"), encoding="utf-8") as handle:
            recorded = json.load(handle)
    except (OSError, ValueError):
        return None
    now_hashes = digest(root)
    changed = [f for f in sorted(set(recorded) | set(now_hashes)) if recorded.get(f) != now_hashes.get(f)]
    return changed


# ---------------------------------------------------------------- git

def git(*args, **kwargs):
    done = subprocess.run(["git"] + list(args), cwd=ROOT, capture_output=True, text=True)
    if done.returncode != 0 and kwargs.get("check", True):
        raise RuntimeError("git %s failed: %s" % (" ".join(args), done.stderr.strip()))
    return done.stdout.strip()


def current_branch():
    return git("rev-parse", "--abbrev-ref", "HEAD")


def stage_work():
    """Stage everything except the driver's own bookkeeping files."""
    git("add", "-A", "--", ".", *[":(exclude)" + f for f in BOOKKEEPING])


def commit_work(message):
    """Commit the staged work, excluding bookkeeping. Returns False when there was nothing to commit."""
    stage_work()
    if not git("diff", "--cached", "--name-only"):
        return False
    git("commit", "-m", message)
    return True


def commit_bookkeeping():
    files = [f for f in BOOKKEEPING if os.path.exists(os.path.join(ROOT, f))]
    if not files:
        return
    git("add", "--", *files)
    if git("diff", "--cached", "--name-only"):
        git("commit", "-m", "hunt: bookkeeping\n\nCo-Authored-By: Claude <noreply@anthropic.com>")


def preflight(require_lock=True):
    problems = []
    branch = current_branch()
    if not RUN_BRANCH.match(branch):
        problems.append("branch is %r; a run needs hunt/YYYY-MM-DD cut from dev" % branch)
    if git("status", "--porcelain"):
        problems.append("working tree is not clean; commit or park your changes first")
    changed = lock_changes()
    if changed is None:
        if require_lock:
            problems.append("no hunt/baseline.lock; a human runs `run.py lock` after reviewing the baseline")
    elif changed:
        problems.append("protected baseline changed since it was locked: %s" % ", ".join(changed))
    return problems


def added_lines():
    """Every line added since HEAD, including untracked files."""
    lines = []
    for line in git("diff", "-U0", "HEAD", check=False).splitlines():
        if line.startswith("+") and not line.startswith("+++"):
            lines.append(line[1:])
    for rel in git("ls-files", "--others", "--exclude-standard", check=False).splitlines():
        try:
            with open(os.path.join(ROOT, rel), encoding="utf-8") as handle:
                lines.extend(handle.read().splitlines())
        except (OSError, UnicodeDecodeError):
            pass
    return lines


def cheating(lines):
    return [line.strip()[:120] for line in lines if CHEAT.search(line)]


def count_tests():
    total = 0
    for pattern in ("tests/**/*Test.php", "resources/js/**/*.test.ts", "resources/js/**/*.test.tsx"):
        total += len(glob.glob(os.path.join(ROOT, pattern), recursive=True))
    return total


# ---------------------------------------------------------------- checks

def run_cmd(command, timeout=1800):
    try:
        done = subprocess.run(command, cwd=ROOT, shell=True, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return 124, "timed out after %ds" % timeout
    return done.returncode, done.stdout + done.stderr


def independent_checks():
    """The checks no agent can edit: design lint plus the commands in hunt/checks.json."""
    failures = []
    code, output = run_cmd("python3 %s check" % LINT, timeout=120)
    if code != 0:
        failures.append("design lint: " + output.strip().splitlines()[0] if output.strip() else "design lint failed")
    try:
        with open(CHECKS, encoding="utf-8") as handle:
            checks = json.load(handle)
    except (OSError, ValueError):
        failures.append("hunt/checks.json is missing or invalid")
        checks = []
    for check in checks:
        code, output = run_cmd(check["cmd"])
        if "count_regex" in check:
            # A ratchet: existing findings are tolerated, new ones are not.
            found = len(re.findall(check["count_regex"], output, re.M))
            if found > check["max"]:
                failures.append("%s: %d findings, baseline allows %d" % (check["name"], found, check["max"]))
            elif code != 0 and found == 0:
                failures.append("%s failed with no countable findings: %s" % (check["name"], output.strip()[-160:]))
        elif code != 0:
            tail = output.strip().splitlines()[-1] if output.strip() else ""
            failures.append("%s failed: %s" % (check["name"], tail[:160]))
    return failures


# ---------------------------------------------------------------- claude

def build_prompt(target):
    key = target["slice"]
    nnn = os.path.basename(key)[:3]
    phase = target["phase"]
    ids = ", ".join(t["id"] for t in unticked(phase))
    scope = "Spec folder: %s\nPhase: %s\nTasks in scope: %s\n" % (os.path.join(ROOT, key), phase["heading"], ids)
    if target["tier"] == "full":
        body = ("Use the spec-implement skill (/spec-implement %s) for exactly this phase. It dispatches spec-implementer, "
                "then spec-tester, with at most one remediation round. Put the HUNT MODE rules in each dispatch." % nnn)
    elif target["tier"] == "single":
        body = ("Implement this phase yourself, test-first (use the tdd skill). Do not dispatch subagents. Run composer test and "
                "the static checks (npm run types, npx eslint ., npm run build when frontend files changed). Tick `- [X]` "
                "only for tasks that are truly done.")
    else:
        body = ("Implement this phase directly against its spec or page card. Do not dispatch subagents. Run the static "
                "checks (npm run types, npx eslint ., npm run build) and any test the task names. Tick `- [X]` only for "
                "tasks that are truly done.")
    return "%s\n%s\n%s" % (HUNT_MODE, scope, body)


def run_claude(prompt, args):
    command = [args.claude, "-p", prompt, "--output-format", "json", "--permission-mode", "acceptEdits"]
    if args.max_turns:
        command += ["--max-turns", str(args.max_turns)]
    command += ["--allowedTools"] + ALLOWED_TOOLS
    env = dict(os.environ, HUNT_RUN="1", CLAUDE_PROJECT_DIR=ROOT)
    try:
        done = subprocess.run(command, cwd=ROOT, env=env, capture_output=True, text=True, timeout=args.phase_timeout)
    except subprocess.TimeoutExpired:
        return "RED", "session timed out after %ds" % args.phase_timeout
    text = done.stdout
    is_error = done.returncode != 0
    try:
        data = json.loads(done.stdout)
        text = data.get("result", "") or ""
        is_error = is_error or bool(data.get("is_error"))
    except ValueError:
        pass
    if is_error and LIMIT.search(done.stderr + text + done.stdout[-500:]):
        return "LIMIT", text
    match = RESULT.search(text)
    if match:
        return match.group(1), text
    return "RED", "no HUNT_RESULT line in the session output\n" + text[-1500:]


# ---------------------------------------------------------------- loop

def phase_branch_name(key, phase):
    base = "hunt/%s-p%d" % (os.path.basename(key)[:3], phase["number"])
    name, n = base, 1
    while git("branch", "--list", name, check=False):
        n += 1
        name = "%s-%d" % (base, n)
    return name


def count_unticked(key, number):
    with open(os.path.join(ROOT, key, "tasks.md"), encoding="utf-8") as handle:
        for phase in parse_tasks(handle.read()):
            if phase["number"] == number:
                return len(unticked(phase))
    return 0


def execute_phase(target, state, args):
    """Run one phase. Return the outcome string."""
    key, phase = target["slice"], target["phase"]
    run_branch = current_branch()
    branch = phase_branch_name(key, phase)
    label = "%s %s" % (os.path.basename(key)[:3], phase["heading"].lstrip("# ").strip())
    git("switch", "-c", branch)
    before = len(unticked(phase))
    print("START %s [%s] on %s" % (label, target["tier"], branch))
    outcome, text = run_claude(build_prompt(target), args)

    reasons = []
    if outcome == "GREEN":
        changed = lock_changes()
        if changed:
            reasons.append("protected baseline changed: " + ", ".join(changed))
        if count_unticked(key, phase["number"]) >= before:
            reasons.append("no task was ticked")
        bad = cheating(added_lines())
        if bad:
            reasons.append("test or lint was bypassed: " + "; ".join(bad[:3]))
        tests = count_tests()
        if state["tests_baseline"] is not None and tests < state["tests_baseline"]:
            reasons.append("test count dropped from %d to %d" % (state["tests_baseline"], tests))
        reasons += independent_checks()
        if reasons:
            outcome = "RED"

    if outcome == "GREEN":
        committed = commit_work("hunt(%s): %s\n\nHunt-Run: %s\nCo-Authored-By: Claude <noreply@anthropic.com>" % (
            os.path.basename(key)[:3], phase["heading"].lstrip("# ").strip(), now()))
        if not committed:
            outcome = "RED"
            reasons.append("the session reported GREEN but changed nothing")
    if outcome == "GREEN":
        git("switch", run_branch)
        git("merge", "--ff-only", branch)
        git("branch", "-d", branch)
        state["tests_baseline"] = max(state["tests_baseline"] or 0, count_tests())
        log_progress("GREEN %s" % label)
        return "GREEN"

    commit_work("hunt(%s): %s, %s, not merged" % (os.path.basename(key)[:3], phase["heading"].lstrip("# ").strip(), outcome))
    git("switch", run_branch)
    if outcome == "OPEN_DECISION":
        append(DECISIONS, "\n## %s, %s\n\n%s\n" % (now(), label, text[-2500:]))
        state["skipped_phases"].setdefault(key, {})[str(phase["number"])] = "open decision at %s" % label
    elif outcome == "LIMIT":
        log_progress("LIMIT hit during %s; branch %s kept for inspection, the phase restarts from scratch" % (label, branch))
    else:
        state["blocked"][key] = "%s at %s: %s" % (outcome, label, "; ".join(reasons) or text[-200:].strip())
        append(PROGRESS, "    reasons: %s\n" % ("; ".join(reasons) or text[-300:].strip().replace("\n", " ")))
    log_progress("%s %s (branch %s kept)" % (outcome, label, branch))
    return outcome


def write_summary(state, done, branch):
    lines = ["# hunt-run summary", "", "Written %s on %s." % (now(), branch), "",
             "Phases merged this run: %d" % done, ""]
    if state["blocked"]:
        lines += ["## Blocked (needs a fix or a decision)", ""] + ["- %s: %s" % kv for kv in sorted(state["blocked"].items())] + [""]
    if state["skipped"]:
        lines += ["## Skipped slices (needs a human)", ""] + ["- %s: %s" % kv for kv in sorted(state["skipped"].items())] + [""]
    parked = [(k, n, r) for k, d in sorted(state["skipped_phases"].items()) for n, r in sorted(d.items(), key=lambda x: int(x[0]))]
    if parked:
        lines += ["## Skipped phases (needs a human; later phases still ran)", ""] + ["- %s, phase %s: %s" % p for p in parked] + [""]
    lines += ["Nothing was pushed or merged into dev. Review this branch, then open the pull request yourself.", ""]
    with open(SUMMARY, "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines))


def loop(args, queue_path):
    state = load_state()
    problems = preflight()
    if problems:
        for problem in problems:
            print("PREFLIGHT:", problem)
        if args.execute:
            return 2
        print("(dry run continues so you can see the plan)")
    if state["tests_baseline"] is None:
        state["tests_baseline"] = count_tests()
    with open(queue_path, encoding="utf-8") as handle:
        queue = parse_queue(handle.read())
    started, done, red = time.time(), 0, state["consecutive_red"]
    branch = current_branch()
    while True:
        if done >= args.max_phases:
            print("STOP: phase cap reached (%d)" % args.max_phases)
            break
        if (time.time() - started) / 3600.0 >= args.max_hours:
            print("STOP: time cap reached (%.1f h)" % args.max_hours)
            break
        target, skips = select(queue, state)
        for key, number, reason in skips:
            if number is None:
                state["skipped"][key] = reason
            else:
                state["skipped_phases"].setdefault(key, {})[str(number)] = reason
            log_progress("SKIP %s: %s" % (key, reason))
        if target is None:
            print("STOP: nothing runnable is left")
            break
        if not args.execute:
            print("DRY RUN: next would be %s, %s [%s], tasks %s" % (
                target["slice"], target["phase"]["heading"], target["tier"],
                ", ".join(t["id"] for t in unticked(target["phase"]))))
            break
        outcome = execute_phase(target, state, args)
        state["history"].append({"at": now(), "slice": target["slice"], "phase": target["phase"]["number"], "outcome": outcome})
        if outcome == "GREEN":
            done += 1
            red = 0
        elif outcome == "LIMIT":
            state["consecutive_red"] = red
            save_state(state)
            write_summary(state, done, branch)
            commit_bookkeeping()
            print("Limit hit. State saved. Run the same command again after the window resets.")
            return EXIT_LIMIT
        elif outcome == "RED":
            red += 1
        state["consecutive_red"] = red
        save_state(state)
        if red >= 2:
            print("STOP: two RED phases in a row")
            break
    if args.execute:
        save_state(state)
        write_summary(state, done, branch)
        commit_bookkeeping()
        print("Summary written to hunt/summary.md")
    return 0


def redesign(args):
    refs = glob.glob(os.path.join(REFERENCES, "*.png"))
    if not refs:
        print("BLOCKED: no board images in docs/design-reference/. Export the canvas boards there first (stage 0).")
        return 3
    state = load_state()
    stages = [
        ("stage-2-review", "hunt/redesign/design-findings.md"),
        ("stage-3-decide", "docs/design-system/design-rules-provisional.md"),
        ("stage-4-backlog", "hunt/redesign/queue.md"),
    ]
    if args.execute:
        problems = preflight()
        if problems:
            for problem in problems:
                print("PREFLIGHT:", problem)
            return 2
    for name, produces in stages:
        if name in state["redesign_done"]:
            continue
        prompt_file = os.path.join(HUNT, "redesign", name + ".md")
        if not args.execute:
            print("DRY RUN: would run %s (%s), expecting %s" % (name, os.path.relpath(prompt_file, ROOT), produces))
            continue
        with open(prompt_file, encoding="utf-8") as handle:
            prompt = HUNT_MODE + "\n" + handle.read()
        log_progress("STAGE %s" % name)
        outcome, text = run_claude(prompt, args)
        if outcome == "LIMIT":
            print("Limit hit. State saved. Run the same command again after the window resets.")
            save_state(state)
            commit_bookkeeping()
            return EXIT_LIMIT
        if not os.path.exists(os.path.join(ROOT, produces)):
            log_progress("RED %s: expected %s was not written" % (name, produces))
            return 1
        commit_work("hunt(redesign): %s\n\nCo-Authored-By: Claude <noreply@anthropic.com>" % name)
        state["redesign_done"].append(name)
        save_state(state)
    queue_path = os.path.join(HUNT, "redesign", "queue.md")
    if not args.execute:
        print("DRY RUN: after stage 4 the loop runs on hunt/redesign/queue.md")
        return 0
    return loop(args, queue_path)


def status():
    state = load_state()
    with open(QUEUE, encoding="utf-8") as handle:
        queue = parse_queue(handle.read())
    for entry in queue:
        path = os.path.join(ROOT, entry["path"], "tasks.md")
        if not os.path.exists(path):
            print("%-52s missing tasks.md" % entry["path"])
            continue
        with open(path, encoding="utf-8") as handle:
            phases = parse_tasks(handle.read())
        done = sum(1 for p in phases for t in p["tasks"] if t["done"])
        total = sum(len(p["tasks"]) for p in phases)
        flag = state["blocked"].get(entry["path"]) and "BLOCKED" or state["skipped"].get(entry["path"]) and "SKIPPED" or ""
        phases_parked = sorted(state["skipped_phases"].get(entry["path"], {}), key=int)
        if phases_parked:
            flag = (flag + " " if flag else "") + "phases parked: " + ",".join(phases_parked)
        print("%-52s %3d/%-3d tier=%-6s %s" % (entry["path"], done, total, entry["tier"], flag))


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["status", "lock", "check", "run", "redesign"])
    parser.add_argument("--execute", action="store_true", help="actually run agents and git; default is a dry run")
    parser.add_argument("--queue", default=QUEUE)
    parser.add_argument("--max-phases", type=int, default=3)
    parser.add_argument("--max-hours", type=float, default=4.0)
    parser.add_argument("--phase-timeout", type=int, default=7200)
    parser.add_argument("--max-turns", type=int, default=0)
    parser.add_argument("--claude", default="claude")
    args = parser.parse_args(argv)
    os.makedirs(HUNT, exist_ok=True)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)

    if args.command == "status":
        status()
        return 0
    if args.command == "lock":
        with open(LOCK, "w", encoding="utf-8") as handle:
            json.dump(digest(), handle, indent=2, sort_keys=True)
            handle.write("\n")
        print("locked %d protected files in hunt/baseline.lock" % len(digest()))
        return 0
    if args.command == "check":
        changed = lock_changes()
        print("baseline lock:", "missing" if changed is None else ("CHANGED " + ", ".join(changed) if changed else "ok"))
        failures = independent_checks()
        for failure in failures:
            print("FAIL", failure)
        print("independent checks:", "FAILED" if failures else "ok")
        return 1 if failures or changed else 0
    if args.command == "redesign":
        return redesign(args)
    return loop(args, args.queue)


if __name__ == "__main__":
    sys.exit(main())
