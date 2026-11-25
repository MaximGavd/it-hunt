import json
import os
import sys
import tempfile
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
    return {"blocked": {}, "skipped": {}, "history": [], "consecutive_red": 0, "tests_baseline": None, "redesign_done": []}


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
            self.assertEqual(skips[0][0], a)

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
            self.assertEqual(skips, [("specs/999-none", "no tasks.md")])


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


if __name__ == "__main__":
    unittest.main()
