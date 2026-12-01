#!/usr/bin/env python3
"""Check expected outcomes in a Testery JUnit export and its CLI exit status."""
import argparse
from collections import Counter
from decimal import Decimal, InvalidOperation
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

MAX_REPORT_BYTES = 2 * 1024 * 1024
OUTCOMES = {"passed", "failure", "error", "skipped"}


def load_expected(path):
    expected = json.loads(path.read_text(encoding="utf-8"))
    if (not isinstance(expected, dict) or type(expected.get("exit")) is not int
            or expected["exit"] not in (0, 1)):
        raise ValueError("The expected control needs exit 0 or 1.")
    cases = expected.get("cases")
    if not isinstance(cases, list) or not 1 <= len(cases) <= 500:
        raise ValueError("Supply 1 to 500 expected test cases.")
    keys = []
    for case in cases:
        if (not isinstance(case, dict) or not isinstance(case.get("suite"), str)
                or not isinstance(case.get("name"), str) or not case["suite"] or not case["name"]
                or case.get("outcome") not in OUTCOMES):
            raise ValueError("Every expected test needs a suite, name, and known outcome.")
        keys.append((case["suite"], case["name"], case["outcome"]))
    return expected["exit"], Counter(keys)


def read_report(path):
    with path.open("rb") as report:
        source = report.read(MAX_REPORT_BYTES + 1)
    if len(source) > MAX_REPORT_BYTES:
        raise ValueError("The report exceeds 2 MiB.")
    text = source.decode("utf-8-sig")
    if re.search(r"<!\s*(?:DOCTYPE|ENTITY)\b", text, re.IGNORECASE):
        raise ValueError("The report contains an unsupported XML declaration.")
    root = ET.fromstring(text)
    if root.tag != "testsuites":
        raise ValueError("Expected a JUnit testsuites root from Testery --output junit.")
    observed = Counter()
    for suite in root.findall("testsuite"):
        suite_name = suite.get("name")
        if not suite_name:
            raise ValueError("Test suites require a name.")
        for case in suite.findall("testcase"):
            name = case.get("name")
            markers = [element.tag for element in case if element.tag in OUTCOMES - {"passed"}]
            if not name or len(markers) > 1:
                raise ValueError("Each testcase needs a name and at most one outcome marker.")
            duration = Decimal(case.get("time", "NaN"))
            if not duration.is_finite() or duration < 0:
                raise ValueError("Each testcase needs a finite nonnegative time in seconds.")
            observed[(suite_name, name, markers[0] if markers else "passed")] += 1
    return observed


def findings(rows):
    return [{"suite": suite, "name": name, "outcome": outcome, "count": count}
            for (suite, name, outcome), count in sorted(rows.items())]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report", type=Path)
    parser.add_argument("expected", type=Path)
    parser.add_argument("--cli-exit", type=int, required=True)
    args = parser.parse_args()
    try:
        expected_exit, expected = load_expected(args.expected)
        observed = read_report(args.report)
    except (OSError, ValueError, ET.ParseError, InvalidOperation) as error:
        parser.exit(2, f"Could not check the JUnit export: {error}\n")
    missing = expected - observed
    extra = observed - expected
    matches = not missing and not extra and args.cli_exit == expected_exit
    print(json.dumps({"matches": matches, "expected_cli_exit": expected_exit,
                      "observed_cli_exit": args.cli_exit,
                      "missing": findings(missing), "extra": findings(extra)}, indent=2))
    return 0 if matches else 1


if __name__ == "__main__":
    raise SystemExit(main())
