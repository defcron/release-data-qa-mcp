#!/usr/bin/env python3
"""Prepare a minimal JUnit reconciliation request without network access."""

import argparse
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET


def export_rows(path, key):
    document = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(document, dict):
        links = document.get("_links") or {}
        if not isinstance(links, dict):
            raise ValueError(f"{path}: expected an object for _links")
        if links.get("next") or links.get("prev") or document.get("offset", 0) != 0:
            raise ValueError(f"{path}: combine all pages into a JSON array first")
        document = document.get(key)
    if not isinstance(document, list) or any(not isinstance(row, dict) for row in document):
        raise ValueError(f"{path}: expected an array of {key}")
    return document


def positive(value, field):
    if type(value) is not int or not 1 <= value <= 9_007_199_254_740_991:
        raise ValueError(f"{field} must be a positive, interoperable JSON integer")
    return value


def redact_report(path):
    source = path.read_text(encoding="utf-8")
    if re.search(r"<!\s*(?:DOCTYPE|ENTITY)\b", source, flags=re.IGNORECASE):
        raise ValueError(f"{path}: DTD and entity declarations are unsupported")
    root = ET.fromstring(source)
    if root.tag not in {"testsuite", "testsuites"}:
        raise ValueError(f"{path}: expected a testsuite or testsuites root")

    # Follow suite children only, matching the service's traversal.
    suites = [root] if root.tag == "testsuite" else root.findall("testsuite")
    sanitized = ET.Element("testsuite")
    while suites:
        suite = suites.pop()
        suites.extend(suite.findall("testsuite"))
        for original in suite.findall("testcase"):
            test = ET.SubElement(sanitized, "testcase")
            mappings = []
            for prop in original.findall("properties/property"):
                if prop.get("name") == "test_id":
                    value = prop.get("value", prop.text or "")
                    mappings.extend(part.strip() for part in value.split(","))
            if mappings:
                numbers = [mapping.removeprefix("C") for mapping in mappings]
                if any(not re.fullmatch(r"[1-9][0-9]{0,14}", number) for number in numbers):
                    raise ValueError(f"{path}: invalid test_id mapping")
                if len(numbers) > 20 or len(set(numbers)) != len(numbers):
                    raise ValueError(f"{path}: expected at most 20 distinct IDs per test")
                props = ET.SubElement(test, "properties")
                ET.SubElement(props, "property", name="test_id", value=",".join(numbers))
            for status in ("failure", "error", "skipped"):
                if original.find(status) is not None:
                    ET.SubElement(test, status)
    return ET.tostring(sanitized, encoding="unicode"), len(sanitized)


def prepare(args):
    if not 0 <= args.start < args.end:
        raise ValueError("expected 0 <= start < end for the upload window")
    if len(args.reports) > 32:
        raise ValueError("the service accepts at most 32 reports")
    reports = []
    count = 0
    for path in args.reports:
        xml, size = redact_report(path)
        reports.append(xml)
        count += size
    if not 1 <= count <= 500 or sum(map(len, reports)) > 200_000:
        raise ValueError("expected 1–500 cases and at most 200,000 sanitized XML characters")

    case_by_test = {}
    if args.tests is not None:
        for row in export_rows(args.tests, "tests"):
            test_id = positive(row.get("id"), "test ID")
            case_id = positive(row.get("case_id"), "case ID")
            if case_by_test.setdefault(test_id, case_id) != case_id:
                raise ValueError(f"conflicting case IDs for test {test_id}")

    observed = []
    seen_results = set()
    for row in export_rows(args.results, "results"):
        timestamp = row.get("created_on")
        if type(timestamp) is not int or timestamp < 0:
            raise ValueError("result created_on must be a Unix timestamp in seconds")
        if not args.start <= timestamp < args.end:
            continue
        result_id = positive(row.get("id"), "result ID")
        if result_id in seen_results:
            raise ValueError(f"duplicate exported result ID {result_id}")
        seen_results.add(result_id)
        test_id = positive(row.get("test_id"), "test ID")
        mapped_case = case_by_test.get(test_id)
        case_id = positive(row.get("case_id", mapped_case), "result case ID")
        if mapped_case is not None and case_id != mapped_case:
            raise ValueError(f"conflicting result and run case IDs for test {test_id}")
        observed.append({"case_id": case_id, "status_id": positive(row.get("status_id"), "status ID")})
        if len(observed) > 1000:
            raise ValueError("the service accepts at most 1,000 observed rows")
    return {"junit_reports": reports, "observed": observed,
            "skipped_status": positive(args.skipped_status, "skipped status")}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--results", type=Path, required=True, help="get_results_for_run export")
    parser.add_argument("--tests", type=Path, help="get_tests export when results omit case_id")
    parser.add_argument("--start", type=int, required=True, help="inclusive Unix second")
    parser.add_argument("--end", type=int, required=True, help="exclusive Unix second")
    parser.add_argument("--skipped-status", type=int, default=4)
    parser.add_argument("reports", metavar="JUNIT_XML", nargs="+", type=Path)
    try:
        body = json.dumps(prepare(parser.parse_args()), separators=(",", ":"))
        if len(body.encode("utf-8")) > 262_144:
            raise ValueError("the service accepts a JSON request body of at most 262,144 bytes")
        print(body)
    except (OSError, ValueError, ET.ParseError) as exc:
        parser.exit(2, f"error: {exc}\n")


if __name__ == "__main__":
    main()
