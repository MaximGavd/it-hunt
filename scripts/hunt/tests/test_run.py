import json
import os
import subprocess
import sys
import tempfile
import types
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import run  # noqa: E402

TASKS = """# Tasks

## Phase 1: Setup
- [X] T001 [P] config
- [X] T002 lang files

## Phase 2: Foundational (Blocking Prerequisites)
**⚠️ No user story work begins until this phase is complete.**
- [X] T003 model
- [ ] T004 [tier: single] service

## Phase 3: User Story 1 — Candidate finds jobs (Priority: P1)
- [ ] T005 [needs-human] choose provider
- [ ] T006 page
"""


def empty_state():
    return {"blocked": {}, "skipped": {}, "skipped_phases": {}, "history": [], "consecutive_red": 0,
            "tests_baseline": None, "redesign_done": []}


class ParseTest(unittest.TestCase):
    def test_queue_lines(self):
        text = "# q\n\n- specs/005-x tier=single\n- specs/003-y/\nnot a slice\n- specs/009-z tier=nonsense\n"
        entries = run.parse_queue(text)
        self.assertEqual([e["path"] for e in entries], ["specs/005-x", "specs/003-y", "specs/009-z"])
        self.assertEqual([e["tier"] for e in entries], ["single", "full", "full"])

    def test_phases_and_flags(self):
        phases = run.parse_tasks(TASKS)
        self.assertEqual([p["number"] for p in phases], [1, 2, 3])
        self.assertEqual([len(run.unticked(p)) for p in phases], [0, 1, 2])
        self.assertTrue(phases[2]["tasks"][0]["needs_human"])
        self.assertEqual(phases[1]["tasks"][1]["tier"], "single")
        self.assertEqual(phases[0]["tasks"][0]["id"], "T001")

    def test_tier_takes_the_heaviest_override(self):
        phases = run.parse_tasks(TASKS)
        self.assertEqual(run.phase_tier("full", phases[1]), "single")
        self.assertEqual(run.phase_tier("direct", phases[2]), "direct")


class SelectTest(unittest.TestCase):
    def make(self, root, name, text):
        folder = os.path.join(root, "specs", name)
        os.makedirs(folder)
        with open(os.path.join(folder, "tasks.md"), "w") as handle:
            handle.write(text)
        return "specs/" + name

    def test_first_unticked_phase_is_chosen(self):
        with tempfile.TemporaryDirectory() as root:
            key = self.make(root, "005-a", TASKS)
            target, skips = run.select([{"path": key, "tier": "full"}], empty_state(), root)
            self.assertEqual(target["phase"]["number"], 2)
            self.assertEqual(target["tier"], "single")
            self.assertEqual(skips, [])

    def test_needs_human_phase_parks_the_slice_and_moves_on(self):
        blocked = TASKS.replace("- [ ] T004 [tier: single] service", "- [X] T004 service")
        with tempfile.TemporaryDirectory() as root:
            a = self.make(root, "005-a", blocked)
            b = self.make(root, "006-b", "## Phase 1: X\n- [ ] T001 do it\n")
            target, skips = run.select([{"path": a, "tier": "full"}, {"path": b, "tier": "full"}], empty_state(), root)
            self.assertEqual(target["slice"], b)
            self.assertEqual(skips[0][:2], (a, 3))

    def test_blocked_and_complete_slices_are_skipped(self):
        with tempfile.TemporaryDirectory() as root:
            done = self.make(root, "004-d", "## Phase 1: X\n- [X] T001 ok\n")
            blocked = self.make(root, "005-b", "## Phase 1: X\n- [ ] T001 todo\n")
            state = empty_state()
            state["blocked"][blocked] = "RED"
            target, _ = run.select([{"path": done, "tier": "full"}, {"path": blocked, "tier": "full"}], state, root)
            self.assertIsNone(target)

    def test_missing_tasks_file_is_reported(self):
        with tempfile.TemporaryDirectory() as root:
            target, skips = run.select([{"path": "specs/999-none", "tier": "full"}], empty_state(), root)
            self.assertIsNone(target)
            self.assertEqual(skips, [("specs/999-none", None, "no tasks.md")])

    def test_a_parked_story_phase_does_not_park_the_slice(self):
        text = ("## Phase 1: Setup\n- [X] T001 a\n\n## Phase 2: Foundational\n- [X] T002 b\n\n"
                "## Phase 3: User Story 1\n- [ ] T003 blocked\n\n## Phase 4: User Story 2\n- [ ] T004 free\n")
        with tempfile.TemporaryDirectory() as root:
            key = self.make(root, "003-x", text)
            state = empty_state()
            state["skipped_phases"][key] = {"3": "open decision"}
            target, skips = run.select([{"path": key, "tier": "full"}], state, root)
            self.assertEqual(target["phase"]["number"], 4)
            self.assertEqual(skips, [])

    def test_a_needs_human_story_phase_is_parked_and_later_phases_run(self):
        text = "## Phase 3: US1\n- [ ] T003 [needs-human] x\n\n## Phase 4: US2\n- [ ] T004 free\n"
        with tempfile.TemporaryDirectory() as root:
            key = self.make(root, "003-x", text)
            target, skips = run.select([{"path": key, "tier": "full"}], empty_state(), root)
            self.assertEqual(target["phase"]["number"], 4)
            self.assertEqual([(s[0], s[1]) for s in skips], [(key, 3)])

    def test_a_parked_foundational_phase_parks_the_whole_slice(self):
        text = "## Phase 1: Setup\n- [X] T001 a\n\n## Phase 2: Foundational\n- [ ] T002 x\n\n## Phase 3: US1\n- [ ] T003 y\n"
        with tempfile.TemporaryDirectory() as root:
            key = self.make(root, "003-x", text)
            state = empty_state()
            state["skipped_phases"][key] = {"2": "open decision"}
            target, _ = run.select([{"path": key, "tier": "full"}], state, root)
            self.assertIsNone(target)

    def test_old_slice_level_skips_are_narrowed_to_their_phase(self):
        with tempfile.TemporaryDirectory() as root:
            old = os.path.join(root, "state.json")
            with open(old, "w") as handle:
                json.dump({"skipped": {"specs/003-x": "open decision at 003 Phase 3: User Story 1", "specs/009-y": "no tasks.md"}}, handle)
            original = run.STATE
            run.STATE = old
            try:
                state = run.load_state()
            finally:
                run.STATE = original
            self.assertEqual(state["skipped_phases"], {"specs/003-x": {"3": "open decision at 003 Phase 3: User Story 1"}})
            self.assertEqual(list(state["skipped"]), ["specs/009-y"])

    def test_old_blocked_outcomes_become_phase_parks_but_red_stays_blocked(self):
        with tempfile.TemporaryDirectory() as root:
            old = os.path.join(root, "state.json")
            with open(old, "w") as handle:
                json.dump({"blocked": {"specs/003-x": "BLOCKED at 003 Phase 6: Polish & Cross-Cutting: ter",
                                       "specs/005-y": "RED at 005 Phase 2: broke"}}, handle)
            original, run.STATE = run.STATE, old
            try:
                state = run.load_state()
            finally:
                run.STATE = original
            self.assertEqual(list(state["skipped_phases"]["specs/003-x"]), ["6"])
            self.assertEqual(list(state["blocked"]), ["specs/005-y"])


class BaselineLockTest(unittest.TestCase):
    def test_lock_detects_changes_and_missing(self):
        with tempfile.TemporaryDirectory() as root:
            os.makedirs(os.path.join(root, "hunt"))
            os.makedirs(os.path.join(root, "scripts", "hunt"))
            with open(os.path.join(root, "phpunit.xml"), "w") as handle:
                handle.write("<a/>")
            with open(os.path.join(root, "scripts", "hunt", "x.py"), "w") as handle:
                handle.write("1")
            self.assertIsNone(run.lock_changes(root))
            with open(os.path.join(root, "hunt", "baseline.lock"), "w") as handle:
                json.dump(run.digest(root), handle)
            self.assertEqual(run.lock_changes(root), [])
            with open(os.path.join(root, "phpunit.xml"), "w") as handle:
                handle.write("<b/>")
            self.assertEqual(run.lock_changes(root), ["phpunit.xml"])
            with open(os.path.join(root, "scripts", "hunt", "new.py"), "w") as handle:
                handle.write("2")
            self.assertEqual(run.lock_changes(root), ["phpunit.xml", "scripts/hunt/new.py"])


class CheatTest(unittest.TestCase):
    def test_bypass_markers_are_found(self):
        lines = ["$this->markTestSkipped('x');", "it.skip('a', () => {})", "// eslint-disable-next-line", "ok line",
                 "// @ts-ignore", "fine"]
        self.assertEqual(len(run.cheating(lines)), 4)
        self.assertEqual(run.cheating(["nothing here"]), [])


class PromptTest(unittest.TestCase):
    def test_prompt_names_phase_tasks_and_forbids_git(self):
        phases = run.parse_tasks(TASKS)
        target = {"slice": "specs/005-a", "phase": phases[1], "tier": "full"}
        prompt = run.build_prompt(target)
        self.assertIn("HUNT MODE", prompt)
        self.assertIn("T004", prompt)
        self.assertIn("spec-implement", prompt)
        self.assertIn("Do not run git", prompt)
        self.assertIn("HUNT_RESULT", prompt)
        target["tier"] = "single"
        self.assertIn("Do not dispatch subagents", run.build_prompt(target))

    def test_result_marker_and_limit_patterns(self):
        self.assertEqual(run.RESULT.search("done\nHUNT_RESULT: OPEN_DECISION").group(1), "OPEN_DECISION")
        self.assertIsNone(run.RESULT.search("no marker"))
        self.assertTrue(run.LIMIT.search("Claude usage limit reached"))


def sh(cwd, *cmd):
    return subprocess.run(list(cmd), cwd=cwd, capture_output=True, text=True, check=True).stdout.strip()


def make_repo(root, branches=("hunt/2026-11-26",)):
    os.makedirs(root)
    sh(root, "git", "init", "-q", "-b", "dev")
    sh(root, "git", "config", "user.email", "t@t")
    sh(root, "git", "config", "user.name", "t")
    with open(os.path.join(root, "README.md"), "w") as handle:
        handle.write("x")
    os.makedirs(os.path.join(root, "public"))
    with open(os.path.join(root, "public", "index.php"), "w") as handle:
        handle.write("<?php")
    sh(root, "git", "add", "-A")
    sh(root, "git", "commit", "-q", "-m", "init")
    for branch in branches:
        sh(root, "git", "branch", branch)


class WorktreeTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.main = os.path.join(self.tmp.name, "app")
        make_repo(self.main, ("hunt/2026-11-25", "hunt/2026-11-26"))
        self.original = run.MAIN_ROOT
        run.MAIN_ROOT = self.main

    def tearDown(self):
        run.MAIN_ROOT = self.original
        self.tmp.cleanup()

    def args(self, **over):
        values = {"branch": None, "worktree": None}
        values.update(over)
        return types.SimpleNamespace(**values)

    def test_branch_choice(self):
        self.assertEqual(run.pick_run_branch(self.main), "hunt/2026-11-26")
        self.assertEqual(run.pick_run_branch(self.main, "hunt/2026-11-25"), "hunt/2026-11-25")
        sh(self.main, "git", "switch", "-q", "hunt/2026-11-25")
        self.assertEqual(run.pick_run_branch(self.main), "hunt/2026-11-25")

    def test_worktree_is_created_next_to_the_checkout_on_the_run_branch(self):
        path, problems = run.prepare_worktree(self.args())
        self.assertEqual(problems, [])
        self.assertEqual(path, os.path.join(self.tmp.name, "app-hunt"))
        self.assertEqual(sh(path, "git", "rev-parse", "--abbrev-ref", "HEAD"), "hunt/2026-11-26")
        again, problems = run.prepare_worktree(self.args())
        self.assertEqual((again, problems), (path, []))

    def test_refuses_while_your_checkout_sits_on_the_run_branch(self):
        sh(self.main, "git", "switch", "-q", "hunt/2026-11-26")
        path, problems = run.prepare_worktree(self.args(branch="hunt/2026-11-26"))
        self.assertIsNone(path)
        self.assertIn("main checkout", problems[0])

    def test_no_run_branch_is_a_clear_problem(self):
        with tempfile.TemporaryDirectory() as other:
            repo = os.path.join(other, "r")
            make_repo(repo, ())
            original, run.MAIN_ROOT = run.MAIN_ROOT, repo
            try:
                path, problems = run.prepare_worktree(self.args())
            finally:
                run.MAIN_ROOT = original
            self.assertIsNone(path)
            self.assertIn("hunt/YYYY-MM-DD", problems[0])

    def test_vendor_is_copied_never_linked_and_the_rest_is_provided(self):
        for rel, content in (("vendor/a.php", "v"), ("node_modules/m.js", "n"), ("public/build/manifest.json", "{}"), (".env", "K=1")):
            target = os.path.join(self.main, rel)
            os.makedirs(os.path.dirname(target), exist_ok=True)
            with open(target, "w") as handle:
                handle.write(content)
        path, problems = run.prepare_worktree(self.args())
        self.assertEqual(problems, [])
        self.assertTrue(os.path.isfile(os.path.join(path, "vendor", "a.php")))
        self.assertFalse(os.path.islink(os.path.join(path, "vendor")))
        self.assertTrue(os.path.islink(os.path.join(path, "node_modules")))
        self.assertTrue(os.path.islink(os.path.join(path, "public", "build")))
        self.assertTrue(os.path.isfile(os.path.join(path, ".env")))
        # a second call leaves existing files alone
        run.link_runtime(self.main, path)

    def test_set_root_repoints_every_path(self):
        original = run.ROOT
        try:
            run.set_root(self.main)
            self.assertEqual(run.STATE, os.path.join(self.main, "hunt", "state.json"))
            self.assertEqual(run.LINT, os.path.join(self.main, "scripts", "hunt", "baseline", "design_lint.py"))
        finally:
            run.set_root(original)


if __name__ == "__main__":
    unittest.main()


class DoneListTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        os.makedirs(os.path.join(self.tmp, "hunt"))
        os.makedirs(os.path.join(self.tmp, "specs", "001-a"))
        with open(os.path.join(self.tmp, "specs", "001-a", "tasks.md"), "w") as handle:
            handle.write("## Phase 1: One\n- [X] T001 [tier: single] a\n\n## Phase 2: Two\n- [ ] T002 [tier: single] b\n")
        self.old = run.ROOT
        run.set_root(self.tmp)
        self.queue = [{"path": "specs/001-a", "tier": "single"}]

    def tearDown(self):
        run.set_root(self.old)

    def text(self):
        with open(run.DONE_LIST) as handle:
            return handle.read()

    def test_header_progress_and_next_phase(self):
        run.write_done_list(empty_state(), self.queue, "hunt/2026-01-01")
        text = self.text()
        self.assertIn("## Take over", text)
        self.assertIn("running", text)
        self.assertIn("| specs/001-a | 1/2 |", text)
        self.assertIn("specs/001-a, ## Phase 2: Two [single], tasks T002", text)

    def test_log_appends_across_writes_and_records_the_stop(self):
        state = empty_state()
        target = {"slice": "specs/001-a", "tier": "single",
                  "phase": {"number": 1, "title": "One", "heading": "## Phase 1: One",
                            "tasks": [{"id": "T001", "done": False, "needs_human": False, "tier": "single"}]}}
        run.write_done_list(state, self.queue, "hunt/x", event=run.phase_event(target, state, "GREEN"))
        run.write_done_list(state, self.queue, "hunt/x", stopped="stopped: usage limit hit during 001-a phase 2; run the resume command again")
        text = self.text()
        self.assertIn("001-a phase 1: One | GREEN | ticked T001", text)
        self.assertIn("stopped: usage limit hit", text)
        self.assertEqual(text.count("001-a phase 1: One | GREEN"), 1)

    def test_is_bookkeeping_so_phase_commits_leave_it_alone(self):
        self.assertIn("hunt/done-list.md", run.BOOKKEEPING)




class PendingTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        os.makedirs(os.path.join(self.tmp, "hunt"))
        os.makedirs(os.path.join(self.tmp, "specs", "001-a"))
        with open(os.path.join(self.tmp, "specs", "001-a", "tasks.md"), "w") as handle:
            handle.write("## Phase 1: One\n- [ ] T001 [tier: single] build the thing\n\n"
                         "## Phase 2: Needs a person\n- [ ] T002 [needs-human] choose a provider\n- [X] T003 done\n")
        with open(os.path.join(self.tmp, "hunt", "decisions.md"), "w") as handle:
            handle.write("## D8 Translation key\ntext\n\n- **R2 contrast** (006 T008): x\n")
        subprocess.run(["git", "init", "-q"], cwd=self.tmp)
        self.old = run.ROOT
        run.set_root(self.tmp)
        self.queue = [{"path": "specs/001-a", "tier": "single"}]

    def tearDown(self):
        run.set_root(self.old)

    def test_lists_decisions_human_tasks_unfinished_work_and_keeps_hand_written_gaps(self):
        state = empty_state()
        state["skipped_phases"]["specs/001-a"] = {"2": "Phase 2 has a needs-human task"}
        run.write_pending(state, self.queue)
        with open(run.PENDING) as handle:
            text = handle.read()
        self.assertIn("**D8** Translation key", text)
        self.assertIn("**R2** contrast", text)
        self.assertIn("001-a phase 2 T002: choose a provider", text)
        self.assertIn("001-a phase 1 T001: build the thing", text)
        self.assertIn("001-a phase 2: Phase 2 has a needs-human task", text)
        self.assertIn("AI matching model", text)
        edited = text.replace("- **Spec 002 archive:**", "- **My own gap:** keep me\n- **Spec 002 archive:**")
        with open(run.PENDING, "w") as handle:
            handle.write(edited)
        run.write_pending(state, self.queue)
        with open(run.PENDING) as handle:
            self.assertIn("My own gap", handle.read())

    def test_is_bookkeeping(self):
        self.assertIn("hunt/pending.md", run.BOOKKEEPING)
