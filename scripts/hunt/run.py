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
import shutil
import subprocess
import sys
import time

MAIN_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ROOT = HUNT = STATE = QUEUE = PROGRESS = DECISIONS = SUMMARY = DONE_LIST = PENDING = CHECKS = LOCK = REFERENCES = LINT = None


def set_root(path):
    """Point every path at `path`. A real run works in its own worktree, never in your checkout."""
    global ROOT, HUNT, STATE, QUEUE, PROGRESS, DECISIONS, SUMMARY, DONE_LIST, PENDING, CHECKS, LOCK, REFERENCES, LINT
    ROOT = os.path.abspath(path)
    HUNT = os.path.join(ROOT, "hunt")
    STATE = os.path.join(HUNT, "state.json")
    QUEUE = os.path.join(HUNT, "queue.md")
    PROGRESS = os.path.join(HUNT, "progress.md")
    DECISIONS = os.path.join(HUNT, "decisions.md")
    SUMMARY = os.path.join(HUNT, "summary.md")
    DONE_LIST = os.path.join(HUNT, "done-list.md")
    PENDING = os.path.join(HUNT, "pending.md")
    CHECKS = os.path.join(HUNT, "checks.json")
    LOCK = os.path.join(HUNT, "baseline.lock")
    REFERENCES = os.path.join(ROOT, "docs", "design-reference")
    LINT = os.path.join(ROOT, "scripts", "hunt", "baseline", "design_lint.py")


set_root(MAIN_ROOT)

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
BOOKKEEPING = ["hunt/state.json", "hunt/progress.md", "hunt/decisions.md", "hunt/summary.md", "hunt/done-list.md", "hunt/pending.md"]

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


def select(queue, state, root=None):
    """Return (target, skips). target is the next runnable phase or None.

    skips are (slice, phase_number_or_None, reason). A blocked phase is parked on its own and later
    phases still run, because story phases are independent. Only a foundational or setup phase that
    is parked parks its whole slice, since everything after it depends on it.
    """
    root = root or ROOT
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
    # Likewise a BLOCKED outcome used to block the whole slice; it now parks only its phase.
    for key, reason in list(state["blocked"].items()):
        match = re.match(r"BLOCKED at \d+ Phase (\d+)", reason)
        if match:
            state["skipped_phases"].setdefault(key, {})[match.group(1)] = "blocker at " + reason.split(":")[0][len("BLOCKED at "):]
            del state["blocked"][key]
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

def protected_files(root=None):
    root = root or ROOT
    files = [f for f in PROTECTED_LOCK if os.path.exists(os.path.join(root, f))]
    for folder in PROTECTED_DIRS:
        for dirpath, dirs, names in os.walk(os.path.join(root, folder)):
            dirs[:] = [d for d in dirs if d != "__pycache__"]
            for name in names:
                if name.endswith((".py", ".json")):
                    files.append(os.path.relpath(os.path.join(dirpath, name), root))
    return sorted(set(files))


def digest(root=None):
    root = root or ROOT
    result = {}
    for rel in protected_files(root):
        with open(os.path.join(root, rel), "rb") as handle:
            result[rel] = hashlib.sha256(handle.read()).hexdigest()
    return result


def lock_changes(root=None):
    """Files whose hash differs from the recorded lock. None when there is no lock."""
    root = root or ROOT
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


def git_in(path, *args):
    done = subprocess.run(["git"] + list(args), cwd=path, capture_output=True, text=True)
    return done.returncode, done.stdout.strip(), done.stderr.strip()


def default_worktree(main_root=None):
    main_root = main_root or MAIN_ROOT
    return os.path.join(os.path.dirname(main_root), os.path.basename(main_root) + "-hunt")


def pick_run_branch(main_root, wanted=None):
    if wanted:
        return wanted
    _, current, _ = git_in(main_root, "rev-parse", "--abbrev-ref", "HEAD")
    if RUN_BRANCH.match(current):
        return current
    _, listing, _ = git_in(main_root, "branch", "--format=%(refname:short)")
    runs = sorted(b for b in listing.split() if RUN_BRANCH.match(b))
    return runs[-1] if runs else None


def copy_tree(src, dst):
    """Copy a file or folder. On APFS `cp -c` clones it instantly."""
    if os.path.isdir(src):
        for flags in (["-Rc"], ["-R"]):
            if subprocess.run(["cp"] + flags + [src, dst], capture_output=True).returncode == 0:
                return
            shutil.rmtree(dst, ignore_errors=True)
        raise RuntimeError("could not copy %s" % src)
    shutil.copy2(src, dst)


def link_runtime(main_root, work):
    """Give the worktree what git does not track.

    vendor is COPIED, never linked: PHP resolves symlinks, so a linked vendor would load the app's classes
    from your checkout and the tests would exercise the wrong code. node_modules and public/build are
    only read as files, so those are linked.
    """
    for rel, mode in (("vendor", "copy"), (".env", "copy"), ("node_modules", "link"), ("public/build", "link")):
        src, dst = os.path.join(main_root, rel), os.path.join(work, rel)
        if not os.path.exists(src) or os.path.lexists(dst):
            continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if mode == "link":
            os.symlink(src, dst)
        else:
            copy_tree(src, dst)


def prepare_worktree(args):
    """Create or reuse the run's worktree. Returns (path, problems)."""
    branch = pick_run_branch(MAIN_ROOT, args.branch)
    if not branch or not RUN_BRANCH.match(branch):
        return None, ["no hunt/YYYY-MM-DD branch; create one with: git switch -c hunt/$(date +%F)"]
    path = os.path.abspath(args.worktree or default_worktree())
    if os.path.exists(os.path.join(path, ".git")):
        code, head, _ = git_in(path, "rev-parse", "--abbrev-ref", "HEAD")
        if code != 0 or head != branch:
            return None, ["worktree %s is on %r, not %s" % (path, head, branch)]
    else:
        code, _, err = git_in(MAIN_ROOT, "worktree", "add", path, branch)
        if code != 0:
            if "already" in err:
                return None, ["branch %s is checked out in your main checkout. Run `git switch <another branch>` there "
                              "first, so the run gets its own worktree and your checkout stays yours" % branch]
            return None, ["could not create the worktree: " + err]
    link_runtime(MAIN_ROOT, path)
    return path, []


def stage_work():
    """Stage everything except the driver's own bookkeeping files."""
    git("add", "-A", "--", ".", *[":(exclude)" + f for f in BOOKKEEPING + [".playwright-cli"]])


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


def park_phase(state, key, phase, reason):
    state["skipped_phases"].setdefault(key, {})[str(phase["number"])] = reason


def verify(state, key, phase, before, need_tick):
    """The independent checks a phase must pass before any of its work is merged."""
    reasons = []
    if need_tick and count_unticked(key, phase["number"]) >= before:
        reasons.append("no task was ticked")
    bad = cheating(added_lines())
    if bad:
        reasons.append("test or lint was bypassed: " + "; ".join(bad[:3]))
    tests = count_tests()
    if state["tests_baseline"] is not None and tests < state["tests_baseline"]:
        reasons.append("test count dropped from %d to %d" % (state["tests_baseline"], tests))
    return reasons + independent_checks()


def execute_phase(target, state, args):
    """Run one phase. Returns GREEN, PARTIAL, OPEN_DECISION, BLOCKED, RED or LIMIT."""
    key, phase = target["slice"], target["phase"]
    run_branch = current_branch()
    branch = phase_branch_name(key, phase)
    nnn = os.path.basename(key)[:3]
    title = phase["heading"].lstrip("# ").strip()
    label = "%s %s" % (nnn, title)
    git("switch", "-c", branch)
    before = len(unticked(phase))
    print("START %s [%s] on %s" % (label, target["tier"], branch))
    outcome, text = run_claude(build_prompt(target), args)

    reasons = []
    if outcome != "LIMIT":
        changed = lock_changes()
        if changed:
            reasons.append("protected files changed during the session: " + ", ".join(changed))
    ticked = outcome != "LIMIT" and count_unticked(key, phase["number"]) < before
    asked = outcome in ("OPEN_DECISION", "BLOCKED")
    candidate = not reasons and (outcome == "GREEN" or (asked and ticked))
    if candidate:
        reasons += verify(state, key, phase, before, need_tick=(outcome == "GREEN"))
    partial_ok = candidate and asked and not reasons
    if reasons and outcome == "GREEN":
        outcome = "RED"
    elif reasons and not asked and outcome != "LIMIT":
        outcome = "RED"
    elif reasons and any(r.startswith("protected files") for r in reasons):
        outcome = "RED"

    if outcome == "GREEN" or partial_ok:
        message = "hunt(%s): %s\n\nHunt-Run: %s\nCo-Authored-By: Claude <noreply@anthropic.com>" % (nnn, title, now())
        if partial_ok:
            message = "hunt(%s): %s, partial\n\nVerified work from a phase that then needed a decision.\n\n"\
                      "Hunt-Run: %s\nCo-Authored-By: Claude <noreply@anthropic.com>" % (nnn, title, now())
        if not commit_work(message):
            if outcome == "GREEN":
                outcome = "RED"
                reasons.append("the session reported GREEN but changed nothing")
            partial_ok = False
        else:
            git("switch", run_branch)
            git("merge", "--ff-only", branch)
            git("branch", "-d", branch)
            state["tests_baseline"] = max(state["tests_baseline"] or 0, count_tests())
            if partial_ok:
                kind = "decision" if outcome == "OPEN_DECISION" else "blocker"
                append(DECISIONS, "\n## %s, %s (%s)\n\n%s\n" % (now(), label, kind, text[-2500:]))
                park_phase(state, key, phase, "partial: %s at %s" % (kind, label))
                log_progress("PARTIAL %s: verified work merged, the rest needs a human" % label)
                return "PARTIAL"
            log_progress("GREEN %s" % label)
            return "GREEN"

    commit_work("hunt(%s): %s, %s, not merged" % (nnn, title, outcome))
    git("switch", run_branch)
    if asked and outcome in ("OPEN_DECISION", "BLOCKED"):
        kind = "decision" if outcome == "OPEN_DECISION" else "blocker"
        append(DECISIONS, "\n## %s, %s (%s)\n\n%s\n" % (now(), label, kind, text[-2500:]))
        park_phase(state, key, phase, "%s at %s" % (kind, label))
        if reasons:
            append(PROGRESS, "    work on %s failed its checks, so it was not merged: %s\n" % (branch, "; ".join(reasons)))
    elif outcome == "LIMIT":
        log_progress("LIMIT hit during %s; branch %s kept for inspection, the phase restarts from scratch" % (label, branch))
    else:
        state["blocked"][key] = "%s at %s: %s" % (outcome, label, "; ".join(reasons) or text[-200:].strip())
        append(PROGRESS, "    reasons: %s\n" % ("; ".join(reasons) or text[-300:].strip().replace("\n", " ")))
    log_progress("%s %s (branch %s kept)" % (outcome, label, branch))
    return outcome


LOG_MARK = "## Log (oldest first)"
RESUME_COMMAND = "python3 scripts/hunt/run.py run --execute --max-phases 200 --max-hours 24"


def slice_counts(entry):
    path = os.path.join(ROOT, entry["path"], "tasks.md")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as handle:
        phases = parse_tasks(handle.read())
    return sum(1 for p in phases for t in p["tasks"] if t["done"]), sum(len(p["tasks"]) for p in phases)


def phase_event(target, state, outcome):
    """One log line's facts for a phase the driver just finished (read after the merge, on the run branch)."""
    key, phase = target["slice"], target["phase"]
    before = [t["id"] for t in unticked(phase)]
    path = os.path.join(ROOT, key, "tasks.md")
    ticked = []
    if os.path.exists(path):
        with open(path, encoding="utf-8") as handle:
            for ph in parse_tasks(handle.read()):
                if ph["number"] == phase["number"]:
                    ticked = [t["id"] for t in ph["tasks"] if t["done"] and t["id"] in before]
    note = state["blocked"].get(key) or state["skipped_phases"].get(key, {}).get(str(phase["number"])) or ""
    commit = ""
    if outcome in ("GREEN", "PARTIAL"):
        commit = git("rev-parse", "--short", "HEAD", check=False)
    return {"at": now(), "slice": key, "phase": phase["number"], "title": phase["title"], "outcome": outcome,
            "ticked": ticked, "commit": commit, "note": " ".join(note.split())[:200]}


def write_done_list(state, queue, branch, event=None, stopped=None):
    """hunt/done-list.md: the hand-off file. The driver writes it after every phase and at every stop, so
    another session or model can take over without this session's memory. Agents never edit it."""
    log = []
    try:
        with open(DONE_LIST, encoding="utf-8") as handle:
            text = handle.read()
        if LOG_MARK in text:
            log = [line for line in text.split(LOG_MARK, 1)[1].splitlines() if line.startswith("- ")]
    except OSError:
        pass
    if event:
        parts = ["%s" % event["at"], "%s phase %s: %s" % (os.path.basename(event["slice"]), event["phase"], event["title"]),
                 event["outcome"]]
        if event["ticked"]:
            parts.append("ticked " + ", ".join(event["ticked"]))
        if event["commit"]:
            parts.append("commit " + event["commit"])
        if event["note"]:
            parts.append("note: " + event["note"])
        log.append("- " + " | ".join(parts))

    try:
        target, _skips = select(queue, state)
    except Exception:  # the hand-off file must never stop the loop
        target = None
    if target:
        nxt = "%s, %s [%s], tasks %s" % (target["slice"], target["phase"]["heading"], target["tier"],
                                         ", ".join(t["id"] for t in unticked(target["phase"])))
    else:
        nxt = "nothing runnable is left"

    lines = ["# hunt done-list", "",
             "Written by `scripts/hunt/run.py` after every phase and at every stop. Agents never edit it. "
             "Read this first when you take over.", "",
             "## Take over", "",
             "- **Updated:** %s" % now(),
             "- **State:** %s" % (stopped or "running (if no `run.py` process is alive, treat it as stopped)"),
             "- **Run branch:** `%s`, in the worktree `%s`" % (branch, ROOT),
             "- **Next phase:** %s" % nxt,
             "- **Resume:** from the main checkout, `%s`. A phase that was cut off by the usage limit restarts from scratch." % RESUME_COMMAND,
             "- **Inspect first:** `python3 scripts/hunt/run.py status`, then `hunt/progress.md`, `hunt/decisions.md`, "
             "`hunt/state.json`. What is missing and where a person must decide: `hunt/pending.md`.", "",
             "Rules for whoever continues (a person, another Claude session, or another model):", "",
             "- The driver owns git: one commit per GREEN phase on `hunt/NNN-pX` merged into the run branch. "
             "Do not push. Merging into `dev` is a human decision, through a pull request.",
             "- Do not edit the protected files: `docs/design-system/design-rules.md`, "
             "`design-rules-decisions.md`, `scripts/hunt/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, the test, lint and "
             "type configuration, `package.json` and `composer.json`. Do not weaken a test or a check.",
             "- Do not edit the worktree while a run is going: the edit would land in the running phase's commit.",
             "- The user's own checkout must not have the run branch checked out, or the driver cannot switch branches.",
             "- Anything only a person can decide goes in `hunt/decisions.md`; that phase is parked, not guessed.", ""]

    lines += ["## Progress by slice", "", "| slice | ticked | parked phases |", "|---|---|---|"]
    for entry in queue:
        counts = slice_counts(entry)
        parked = sorted(state["skipped_phases"].get(entry["path"], {}), key=int)
        flag = "blocked" if entry["path"] in state["blocked"] else ("skipped" if entry["path"] in state["skipped"] else "")
        lines.append("| %s | %s | %s |" % (
            entry["path"], "%d/%d" % counts if counts else "no tasks.md",
            ", ".join(parked) + (" " + flag if flag and parked else flag)))
    lines.append("")

    parked_all = [(k, n, r) for k, d in sorted(state["skipped_phases"].items()) for n, r in sorted(d.items(), key=lambda x: int(x[0]))]
    lines += ["## Waiting for a human (%d parked phases)" % len(parked_all), "",
              "Details and options are in `hunt/decisions.md`.", ""]
    lines += ["- %s, phase %s: %s" % (os.path.basename(k), n, " ".join(r.split())[:140]) for k, n, r in parked_all]
    lines += ["", LOG_MARK, ""] + log + [""]
    with open(DONE_LIST, "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines))
    try:
        write_pending(state, queue, branch)
    except Exception:  # the hand-off files must never stop the loop
        pass


GAPS_MARK = "## Not specced yet (hand-maintained; the driver keeps this part)"
DEFAULT_GAPS = """
Work that is wanted or implied but has no spec folder, or that the specs deliberately left out. Add a line
here when you find a gap; turn a line into a slice with `/hunt-add`.

- **AI matching model (D1 to D7):** the AI matcher, resume parsing, embeddings and vector search are stubs or
  planned. `FallbackMatcher` is the only matcher. No spec exists until D1 (provider), D2 (model per task),
  D3 (embeddings), D4 (vector database), D5 (what the model sees), D6 (budget) and D7 (threshold) are decided.
- **Visual verification:** no visual-compare runner, no board images exported to `docs/design-reference/`,
  no automated accessibility check. The design lint is static only. Page cards' visual criteria are manual.
- **Component tests:** the vitest config is protected and lists test files explicitly with no DOM, so
  rendered components are untested.
- **Mobile boards:** the canvas has desktop boards only.
- **Translation catalogue per page:** the budget was raised to 40 KB instead of scoping the shared catalogue
  per page (the proper fix). The ro and ru catalogues still wait on the provider key (D8).
- **Dropped by decision, would need a spec if wanted:** benefits field on vacancies, saved jobs, the role choice
  at sign-up and employer onboarding, the notifications bell, resume upload on the profile and an HR resume
  download route, the description toolbar, the AI-drafted description.
- **Fonts:** self-hosted fonts (R1) need `npm i`; the Google Fonts import is still used.
- **Spec 002 archive:** deferred; `spec-add` and several conventions cite its path.
"""


def open_tasks(entry):
    """Unticked tasks of a slice as (phase_number, id, needs_human, text)."""
    path = os.path.join(ROOT, entry["path"], "tasks.md")
    if not os.path.exists(path):
        return []
    found, phase = [], None
    with open(path, encoding="utf-8") as handle:
        for line in handle.read().splitlines():
            head = PHASE.match(line)
            if head:
                phase = int(head.group(1))
                continue
            task = TASK.match(line)
            if task and task.group(1) == " ":
                body = task.group(2)
                ident = re.match(r"(T\d+)", body)
                text = re.sub(r"^T\d+\s*(\[[^\]]*\]\s*)*", "", body)
                found.append((phase, ident.group(1) if ident else "?", "[needs-human]" in body, " ".join(text.split())))
    return found


def write_pending(state, queue, branch=None):
    """hunt/pending.md: what is unfinished, what is missing, and where a human decision is waiting."""
    gaps = DEFAULT_GAPS
    try:
        with open(PENDING, encoding="utf-8") as handle:
            old = handle.read()
        if GAPS_MARK in old:
            gaps = old.split(GAPS_MARK, 1)[1]
    except OSError:
        pass

    titles, decided, in_approved = {}, set(), False
    try:
        with open(DECISIONS, encoding="utf-8") as handle:
            for line in handle.read().splitlines():
                if line.startswith("## "):
                    in_approved = line.startswith("## Approved decisions")
                if in_approved:
                    if "Still open" not in line:
                        decided.update(re.findall(r"\b(R\d+)\b", line))
                    continue
                m = (re.match(r"^##\s+(D\d+)\s+(.*)$", line) or re.match(r"^\*\*(D\d+)\s+([^*]+?)\.?\*\*", line)
                     or re.match(r"^-\s+\*\*(R\d+)\s+([^*:)]+)", line))
                if m and m.group(1) not in titles:
                    titles[m.group(1)] = m.group(2).strip()
    except OSError:
        pass
    decisions = ["- **%s** %s%s" % (i, title, " (decided by default, see Approved decisions; change it if you disagree)" if i in decided else "")
                 for i, title in titles.items()]

    human, unfinished = [], []
    for entry in queue:
        name = os.path.basename(entry["path"])
        for phase, ident, needs, text in open_tasks(entry):
            line = "- %s phase %s %s: %s" % (name, phase, ident, text[:150])
            (human if needs else unfinished).append(line)
    parked = [(k, n, r) for k, d in sorted(state["skipped_phases"].items()) for n, r in sorted(d.items(), key=lambda x: int(x[0]))]
    branches = [b.strip().lstrip("* ") for b in git("branch", "--list", "hunt/*-p*", check=False).splitlines() if b.strip()]
    try:
        changed = list(lock_changes() or [])
    except Exception:
        changed = []
    provisional = os.path.exists(os.path.join(ROOT, "docs", "design-system", "design-rules-provisional.md"))

    lines = ["# hunt pending", "",
             "Written by `scripts/hunt/run.py` (updated %s). Everything above the last heading is regenerated; the "
             "last section is hand-maintained." % now(), "",
             "## Waiting for a human decision", "",
             "Open decisions in `hunt/decisions.md` (the file holds the options and the recommended default):", ""]
    lines += decisions or ["- none recorded"]
    lines += ["", "### Tasks only a person can do (`[needs-human]`, %d)" % len(human), ""] + (human or ["- none"])
    lines += ["", "### Phases parked by the driver (%d)" % len(parked), ""]
    lines += ["- %s phase %s: %s" % (os.path.basename(k), n, " ".join(r.split())[:160]) for k, n, r in parked] or ["- none"]
    lines += ["", "### Approvals that are always yours", "",
              "- Merge `%s` into `dev` through a pull request. Nothing is ever pushed or merged for you." % (branch or "the run branch"),
              "- Kept phase branches to inspect, then delete (%d): %s" % (len(branches), ", ".join(branches) or "none"),
              "- Protected files changed since the baseline lock: %s. Re-lock with `run.py lock` only after you reviewed them." % (
                  ", ".join(changed) or "none")]
    if provisional:
        lines.append("- `docs/design-system/design-rules-provisional.md` holds rules a run proposed; promote or reject them.")
    lines += ["", "## Specced but not finished (%d tasks)" % len(unfinished), ""] + (unfinished or ["- none"])
    lines += ["", GAPS_MARK, gaps.rstrip("\n"), ""]
    with open(PENDING, "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines))


def write_summary(state, done, branch):
    lines = ["# hunt-run summary", "", "Written %s on %s." % (now(), branch), "",
             "Phases merged this run (green or partial): %d" % done, ""]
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


def planning_only(args):
    """A dry run in your own checkout, before any worktree exists: preflight would only describe your checkout."""
    return not args.execute and ROOT == MAIN_ROOT and not args.in_place


def loop(args, queue_path):
    state = load_state()
    problems = [] if planning_only(args) else preflight()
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
    stopped = None
    if args.execute:
        write_done_list(state, queue, branch)
    while True:
        if done >= args.max_phases:
            print("STOP: phase cap reached (%d)" % args.max_phases)
            stopped = "stopped: phase cap reached (%d); resume to continue" % args.max_phases
            break
        if (time.time() - started) / 3600.0 >= args.max_hours:
            print("STOP: time cap reached (%.1f h)" % args.max_hours)
            stopped = "stopped: time cap reached (%.1f h); resume to continue" % args.max_hours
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
            stopped = "stopped: nothing runnable is left (every remaining phase is done or parked)"
            break
        if not args.execute:
            print("DRY RUN: next would be %s, %s [%s], tasks %s" % (
                target["slice"], target["phase"]["heading"], target["tier"],
                ", ".join(t["id"] for t in unticked(target["phase"]))))
            break
        outcome = execute_phase(target, state, args)
        state["history"].append({"at": now(), "slice": target["slice"], "phase": target["phase"]["number"], "outcome": outcome})
        event = phase_event(target, state, outcome)
        write_done_list(state, queue, branch, event=event)
        if outcome in ("GREEN", "PARTIAL"):
            done += 1
            red = 0
        elif outcome == "LIMIT":
            state["consecutive_red"] = red
            save_state(state)
            write_summary(state, done, branch)
            write_done_list(state, queue, branch, stopped="stopped: usage limit hit during %s phase %s; run the resume command again after the window resets" % (
                os.path.basename(target["slice"]), target["phase"]["number"]))
            commit_bookkeeping()
            print("Limit hit. State saved. Run the same command again after the window resets.")
            return EXIT_LIMIT
        elif outcome == "RED":
            red += 1
        state["consecutive_red"] = red
        save_state(state)
        if red >= 2:
            print("STOP: two RED phases in a row")
            stopped = "stopped: two RED phases in a row; read hunt/progress.md before resuming"
            break
    if args.execute:
        save_state(state)
        write_summary(state, done, branch)
        write_done_list(state, queue, branch, stopped=stopped or "stopped")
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
    parser.add_argument("--queue", default=None)
    parser.add_argument("--branch", default=None, help="run branch; default is the current or newest hunt/YYYY-MM-DD")
    parser.add_argument("--worktree", default=None, help="where the run works; default is <repo>-hunt next to your checkout")
    parser.add_argument("--in-place", action="store_true", help="work in this checkout instead of a worktree (tests only)")
    parser.add_argument("--max-phases", type=int, default=3)
    parser.add_argument("--max-hours", type=float, default=4.0)
    parser.add_argument("--phase-timeout", type=int, default=7200)
    parser.add_argument("--max-turns", type=int, default=0)
    parser.add_argument("--claude", default="claude")
    args = parser.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)

    if args.command in ("run", "redesign") and not args.in_place:
        planned = os.path.abspath(args.worktree or default_worktree())
        if args.execute or os.path.exists(os.path.join(planned, ".git")):
            path, problems = prepare_worktree(args)
            if problems:
                for problem in problems:
                    print("PREFLIGHT:", problem)
                if args.execute:
                    return 2
                print("(dry run continues in your checkout)")
            else:
                set_root(path)
                print("worktree: %s" % path)
        else:
            print("dry run in your checkout; --execute works in a worktree at %s" % planned)
    os.makedirs(HUNT, exist_ok=True)

    if args.command == "status":
        # The run's real state lives in its worktree; your checkout only holds an old copy.
        planned = os.path.abspath(args.worktree or default_worktree())
        if not args.in_place and os.path.exists(os.path.join(planned, ".git")):
            set_root(planned)
            print("worktree: %s" % planned)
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
    return loop(args, args.queue or QUEUE)


if __name__ == "__main__":
    sys.exit(main())
