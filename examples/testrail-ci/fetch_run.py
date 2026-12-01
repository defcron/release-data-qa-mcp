#!/usr/bin/env python3
"""Fetch one TestRail run's result history for the JUnit reconciliation adapter."""

import argparse
import base64
import json
import os
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from prepare import positive


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def read_from(base_url, username, key):
    url = urlsplit(base_url)
    if (url.scheme != "https" or not url.hostname or url.username is not None
            or url.password is not None or url.query or url.fragment):
        raise ValueError("use the HTTPS TestRail installation URL without credentials, query, or fragment")
    if not username or ":" in username or not key:
        raise ValueError("set TESTRAIL_USERNAME and TESTRAIL_API_KEY")
    token = base64.b64encode(f"{username}:{key}".encode()).decode()
    opener = build_opener(NoRedirect())

    def read(method, run_id, offset):
        target = f"{base_url.rstrip('/')}/index.php?/api/v2/{method}/{run_id}&limit=250&offset={offset}"
        request = Request(target, headers={"Authorization": f"Basic {token}", "Content-Type": "application/json"})
        try:
            with opener.open(request, timeout=20) as response:
                return json.load(response)
        except HTTPError as error:
            raise ValueError(f"TestRail {method} returned HTTP {error.code} at offset {offset}") from None
        except (URLError, TimeoutError):
            raise ValueError(f"cannot reach TestRail {method} at offset {offset}") from None

    return read


def paginated(read, method, run_id, key):
    offset = 0
    while True:
        payload = read(method, run_id, offset)
        if not isinstance(payload, dict):
            raise ValueError(f"{method}: expected a paginated response from TestRail 6.7 or later")
        rows = payload.get(key)
        links = payload.get("_links")
        if (not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows)
                or payload.get("offset") != offset or payload.get("size") != len(rows)
                or not isinstance(links, dict) or "next" not in links):
            raise ValueError(f"{method}: invalid pagination metadata at offset {offset}")
        yield from rows
        if links["next"] is None:
            return
        if not isinstance(links["next"], str) or not links["next"] or not rows:
            raise ValueError(f"{method}: invalid next page at offset {offset}")
        # Rebuild the next request on the same approved host and route.
        offset += len(rows)


def fetch_rows(read, run_id, start, end):
    positive(run_id, "run ID")
    if not 0 <= start < end:
        raise ValueError("expected 0 <= start < end for the upload window")

    selected = []
    seen = set()
    for row in paginated(read, "get_results_for_run", run_id, "results"):
        timestamp = row.get("created_on")
        if type(timestamp) is not int or timestamp < 0:
            raise ValueError("result created_on must be a Unix timestamp in seconds")
        if start <= timestamp < end:
            result_id = positive(row.get("id"), "result ID")
            if result_id in seen:
                raise ValueError(f"duplicate exported result ID {result_id}")
            seen.add(result_id)
            selected.append({"id": result_id, "test_id": positive(row.get("test_id"), "test ID"),
                             "status_id": positive(row.get("status_id"), "status ID"),
                             "created_on": timestamp, "case_id": row.get("case_id")})

    needed = {row["test_id"] for row in selected if row["case_id"] is None}
    case_by_test = {}
    if needed:
        for test in paginated(read, "get_tests", run_id, "tests"):
            test_id = positive(test.get("id"), "test ID")
            if test_id in needed:
                case_id = positive(test.get("case_id"), "case ID")
                if case_by_test.setdefault(test_id, case_id) != case_id:
                    raise ValueError(f"conflicting case IDs for test {test_id}")
    for row in selected:
        mapped = case_by_test.get(row["test_id"])
        row["case_id"] = positive(row["case_id"] if row["case_id"] is not None else mapped, "result case ID")
        if mapped is not None and mapped != row["case_id"]:
            raise ValueError(f"conflicting result and run case IDs for test {row['test_id']}")
    return selected


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", required=True, help="HTTPS TestRail installation URL")
    parser.add_argument("--run", required=True, type=int, help="TestRail run ID")
    parser.add_argument("--start", required=True, type=int, help="inclusive Unix second")
    parser.add_argument("--end", required=True, type=int, help="exclusive Unix second")
    args = parser.parse_args()
    try:
        read = read_from(args.url, os.environ.get("TESTRAIL_USERNAME"), os.environ.get("TESTRAIL_API_KEY"))
        print(json.dumps(fetch_rows(read, args.run, args.start, args.end), separators=(",", ":")))
    except (OSError, ValueError) as error:
        parser.exit(2, f"error: {error}\n")


if __name__ == "__main__":
    main()
