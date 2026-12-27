#!/usr/bin/env python3
"""Validate and summarize an OpenTofu plan without exposing plan values (D-42, D-49)."""

import json
import os
import re
import sys
from pathlib import Path

ALLOWED_ACTIONS = {"no-op", "create", "read", "update", "delete"}
SENSITIVE_RESOURCE = re.compile(r"(^|_)(iam|secret)(_|$)", re.IGNORECASE)


def fail(message: str) -> None:
    print(f"::error::{message}")
    raise SystemExit(1)


def sanitize_address(address: str) -> str:
    sanitized = re.sub(r'\[".*?"\]', '["redacted"]', address)
    return sanitized.replace("|", "\\|").replace("\n", " ").replace("`", "'")


def guard(plan_path: Path, summary_path: Path) -> None:
    try:
        with plan_path.open(encoding="utf-8") as plan_file:
            plan = json.load(plan_file)
        changes = plan.get("resource_changes")
        if not isinstance(changes, list):
            raise ValueError("resource_changes is missing or invalid")
    except (OSError, json.JSONDecodeError, ValueError) as error:
        fail(f"Could not parse infrastructure plan safely: {error}")

    rows: list[tuple[str, str]] = []
    for change in changes:
        try:
            address = change["address"]
            resource_type = change["type"]
            actions = change["change"]["actions"]
            if not isinstance(address, str) or not isinstance(resource_type, str):
                raise ValueError("resource identity is invalid")
            if (
                not isinstance(actions, list)
                or not actions
                or not all(isinstance(item, str) for item in actions)
            ):
                raise ValueError("actions are invalid")
        except (KeyError, TypeError, ValueError) as error:
            fail(f"Malformed infrastructure plan: {error}")

        safe_address = sanitize_address(address)
        unknown = sorted(set(actions) - ALLOWED_ACTIONS)
        if unknown:
            fail("Unexpected infrastructure action")
        # D-42, D-49: unchanged/data reads do not mutate IAM or secret resources.
        if all(action in {"no-op", "read"} for action in actions):
            continue
        if "delete" in actions:
            fail(f"Destructive infrastructure change is not allowed: {safe_address}")
        if SENSITIVE_RESOURCE.search(resource_type) or SENSITIVE_RESOURCE.search(address):
            fail(f"Unexpected IAM or secret infrastructure change: {safe_address}")
        if actions != ["no-op"]:
            rows.append((address, ", ".join(actions)))

    summary_path.parent.mkdir(parents=True, exist_ok=True)
    with summary_path.open("a", encoding="utf-8") as output:
        output.write("## Infrastructure plan summary\n\n")
        if not rows:
            output.write("No infrastructure changes.\n")
        else:
            output.write("| Resource | Actions |\n|---|---|\n")
            for address, actions in rows:
                safe_address = sanitize_address(address)
                output.write(f"| `{safe_address}` | {actions} |\n")


def main() -> None:
    if len(sys.argv) != 2:
        fail("Expected one OpenTofu plan JSON path")
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if not summary:
        fail("GITHUB_STEP_SUMMARY is not configured")
    guard(Path(sys.argv[1]), Path(summary))


if __name__ == "__main__":
    main()
