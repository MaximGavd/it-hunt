import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "baseline"))
import design_lint as lint  # noqa: E402


def scan_text(name, text):
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, name)
        with open(path, "w") as handle:
            handle.write(text)
        return lint.counts(lint.scan([path]))


class DesignLintTest(unittest.TestCase):
    def test_flags_each_anti_pattern(self):
        cases = {
            "hover-motion": '<div className="hover:-translate-y-1" />',
            "cta-gradient": '<button className="bg-brand bg-gradient-to-r" />',
            "cta-hover-shadow": '<button className="bg-brand hover:shadow-lg" />',
            "native-select": "<select value={a}>",
            "native-number-input": '<input type="number" />',
            "css-capitalize": '<span className="capitalize">x</span>',
        }
        for rule, text in cases.items():
            self.assertEqual(scan_text("a.tsx", text)[rule], 1, rule)

    def test_clean_code_and_comments_pass(self):
        text = "// native <select> is banned\n * type=\"number\" explained\n<div className=\"hover:bg-white/10\" />\n"
        self.assertEqual(sum(scan_text("b.tsx", text).values()), 0)

    def test_gradient_elsewhere_is_not_a_cta_violation(self):
        self.assertEqual(scan_text("c.tsx", '<div className="bg-gradient-to-b" />')["cta-gradient"], 0)

    def test_ratchet_only_fails_when_worse(self):
        found = lint.scan([])
        self.assertEqual(lint.compare(found, {"native-select": 0}), [])
        found["native-select"] = [("x", 1, "t")]
        self.assertEqual(lint.compare(found, {"native-select": 0}), [("native-select", 1, 0)])
        self.assertEqual(lint.compare(found, {"native-select": 1}), [])


if __name__ == "__main__":
    unittest.main()
