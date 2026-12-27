#!/usr/bin/env python3
"""Regression tests for the D-42/D-49 production infrastructure plan guard."""

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("guard_infra_plan.py")
SPEC = importlib.util.spec_from_file_location("guard_infra_plan", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def change(address: str, resource_type: str, actions: list[str], **extra: object) -> dict:
    return {
        "address": address,
        "type": resource_type,
        "change": {"actions": actions, **extra},
    }


class GuardInfraPlanTests(unittest.TestCase):
    def run_guard(self, content: object) -> tuple[bool, str]:
        with tempfile.TemporaryDirectory() as directory:
            plan = Path(directory) / "plan.json"
            summary = Path(directory) / "summary.md"
            if isinstance(content, str):
                plan.write_text(content, encoding="utf-8")
            else:
                plan.write_text(json.dumps(content), encoding="utf-8")
            try:
                MODULE.guard(plan, summary)
            except SystemExit as error:
                return error.code == 0, ""
            return True, summary.read_text(encoding="utf-8")

    def test_noop_plan_is_allowed_and_summarized(self):
        ok, summary = self.run_guard(
            {"resource_changes": [change("google_cloud_run_v2_service.api", "google_cloud_run_v2_service", ["no-op"])]}
        )
        self.assertTrue(ok)
        self.assertIn("No infrastructure changes", summary)

    def test_ordinary_change_is_allowed_without_values(self):
        secret_value = "TOP-SECRET-VALUE"
        ok, summary = self.run_guard(
            {
                "resource_changes": [
                    change(
                        f'google_cloud_run_v2_service.named["{secret_value}"]',
                        "google_cloud_run_v2_service",
                        ["update"],
                        before={"token": secret_value},
                        after={"token": secret_value},
                    )
                ]
            }
        )
        self.assertTrue(ok)
        self.assertIn('["redacted"]', summary)
        self.assertNotIn(secret_value, summary)

    def test_delete_and_replacement_are_rejected(self):
        for actions in (["delete"], ["delete", "create"]):
            with self.subTest(actions=actions):
                ok, _ = self.run_guard(
                    {"resource_changes": [change("google_worker.api", "google_worker", actions)]}
                )
                self.assertFalse(ok)

    def test_unchanged_or_read_sensitive_resources_are_allowed(self):
        resources = (
            ("google_project_iam_member.owner", "google_project_iam_member"),
            ("google_secret_manager_secret.token", "google_secret_manager_secret"),
        )
        for actions in (["no-op"], ["read"]):
            for address, resource_type in resources:
                with self.subTest(actions=actions, resource_type=resource_type):
                    ok, summary = self.run_guard(
                        {"resource_changes": [change(address, resource_type, actions)]}
                    )
                    self.assertTrue(ok)
                    self.assertIn("No infrastructure changes", summary)

    def test_iam_changes_are_rejected(self):
        for actions in (["create"], ["update"], ["delete"], ["delete", "create"]):
            with self.subTest(actions=actions):
                ok, _ = self.run_guard(
                    {"resource_changes": [change("google_project_iam_member.owner", "google_project_iam_member", actions)]}
                )
                self.assertFalse(ok)

    def test_secret_changes_are_rejected(self):
        for actions in (["create"], ["update"], ["delete"], ["delete", "create"]):
            with self.subTest(actions=actions):
                ok, _ = self.run_guard(
                    {"resource_changes": [change("google_secret_manager_secret.token", "google_secret_manager_secret", actions)]}
                )
                self.assertFalse(ok)

    def test_malformed_plan_is_rejected(self):
        for content in ("not-json", {}, {"resource_changes": [{}]}):
            with self.subTest(content=content):
                ok, _ = self.run_guard(content)
                self.assertFalse(ok)

    def test_unknown_action_is_rejected(self):
        ok, _ = self.run_guard(
            {"resource_changes": [change("module.api.resource", "custom_resource", ["replace"])]}
        )
        self.assertFalse(ok)


if __name__ == "__main__":
    unittest.main()
