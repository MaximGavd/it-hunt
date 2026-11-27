import importlib.util
import json
import os
import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent.parent
POLICY = ROOT / ".codex/hooks/codex_policy.py"
ADAPTER = ROOT / ".codex/hunt_codex.py"


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, str(path))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class PolicyTests(unittest.TestCase):
    def setUp(self):
        self.policy = load(POLICY, "codex_policy")

    def test_patch_protects_baseline_and_codex(self):
        for path in ("scripts/hunt/run.py", ".codex/hooks.json", "hunt/checks.json"):
            text = "*** Begin Patch\n*** Update File: %s\n@@\n-old\n+new\n*** End Patch\n" % path
            self.assertIsNotNone(self.policy.check_patch(text, str(ROOT), True))

    def test_tasks_may_only_flip_checkboxes(self):
        path = "specs/002-vacancy-page/tasks.md"
        safe = "*** Begin Patch\n*** Update File: %s\n@@\n-- [ ] T001 Test\n+- [X] T001 Test\n*** End Patch\n" % path
        unsafe = "*** Begin Patch\n*** Update File: %s\n@@\n-- [ ] T001 Test\n+- [X] T001 Changed\n*** End Patch\n" % path
        self.assertIsNone(self.policy.check_patch(safe, str(ROOT), True))
        self.assertIsNotNone(self.policy.check_patch(unsafe, str(ROOT), True))

    def test_contract_and_regression_rewrite_denied(self):
        for path in ("specs/002-vacancy-page/spec.md", "specs/002-vacancy-page/regression.md"):
            text = "*** Begin Patch\n*** Update File: %s\n@@\n-old\n+new\n*** End Patch\n" % path
            self.assertIsNotNone(self.policy.check_patch(text, str(ROOT), True))

    def test_patch_rejects_sensitive_or_external_paths(self):
        for path in (".env", "../outside.txt"):
            text = "*** Begin Patch\n*** Add File: %s\n+data\n*** End Patch\n" % path
            self.assertIsNotNone(self.policy.check_patch(text, str(ROOT), True))

    def test_human_gate_ask_becomes_deny(self):
        event = {"tool_name": "Bash", "cwd": str(ROOT), "tool_input": {
            "command": "echo changed > specs/028-pilot-job-search/spec.md"
        }}
        result = subprocess.run([sys.executable, str(POLICY)], input=json.dumps(event),
                                text=True, capture_output=True, check=True)
        self.assertEqual(json.loads(result.stdout)["hookSpecificOutput"]["permissionDecision"], "deny")

    def test_sensitive_shell_access_denied_in_hunt(self):
        event = {"tool_name": "Bash", "cwd": str(ROOT), "tool_input": {"command": "cat .env"}}
        result = subprocess.run([sys.executable, str(POLICY)], input=json.dumps(event),
                                text=True, capture_output=True, check=True,
                                env=dict(os.environ, HUNT_RUN="1"))
        self.assertEqual(json.loads(result.stdout)["hookSpecificOutput"]["permissionDecision"], "deny")


class AdapterTests(unittest.TestCase):
    def test_unverified_hooks_fail_closed(self):
        env = dict(os.environ)
        env.pop("HUNT_CODEX_HOOKS_VERIFIED", None)
        result = subprocess.run([sys.executable, str(ADAPTER), "-p", "test"], env=env,
                                text=True, capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertTrue(json.loads(result.stdout)["is_error"])

    def test_adapter_extracts_final_message(self):
        module = load(ADAPTER, "hunt_codex")
        event = {"type": "item.completed", "item": {
            "type": "agent_message", "text": "Done.\nHUNT_RESULT: GREEN"
        }}
        result = subprocess.CompletedProcess(
            [], 0, json.dumps(event) + "\n" + json.dumps({"type": "turn.completed"}) + "\n", ""
        )
        with patch.object(sys, "argv", ["hunt_codex.py", "-p", "test"]), \
             patch.dict(os.environ, {"HUNT_CODEX_HOOKS_VERIFIED": "1"}), \
             patch.object(module.subprocess, "run", return_value=result), \
             patch.object(module, "respond") as respond:
            self.assertEqual(module.main(), 0)
            self.assertIn("HUNT_RESULT: GREEN", respond.call_args[0][0])

    def test_adapter_rejects_incomplete_turn(self):
        module = load(ADAPTER, "hunt_codex_incomplete")
        event = {"type": "item.completed", "item": {
            "type": "agent_message", "text": "HUNT_RESULT: GREEN"
        }}
        result = subprocess.CompletedProcess([], 0, json.dumps(event) + "\n", "")
        with patch.object(sys, "argv", ["hunt_codex.py", "-p", "test"]), \
             patch.dict(os.environ, {"HUNT_CODEX_HOOKS_VERIFIED": "1"}), \
             patch.object(module.subprocess, "run", return_value=result), \
             patch.object(module, "respond") as respond:
            self.assertEqual(module.main(), 1)
            self.assertTrue(respond.call_args[0][1])
            self.assertNotIn("HUNT_RESULT", respond.call_args[0][0])


if __name__ == "__main__":
    unittest.main()
