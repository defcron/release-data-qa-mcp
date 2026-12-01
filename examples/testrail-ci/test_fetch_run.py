import unittest

from fetch_run import NoRedirect, fetch_rows, read_from


def page(key, offset, rows, next_link=None):
    return {key: rows, "offset": offset, "size": len(rows), "_links": {"next": next_link}}


class FetchRunTests(unittest.TestCase):
    def test_credentials_are_never_sent_over_http_or_a_redirect(self):
        with self.assertRaisesRegex(ValueError, "HTTPS TestRail"):
            read_from("http://example.test/testrail", "user@example.test", "key")
        self.assertIsNone(NoRedirect().redirect_request(None, None, 302, "", {}, "https://elsewhere.test"))

    def test_pages_results_and_test_ids_and_keeps_only_the_upload_window(self):
        pages = {
            ("get_results_for_run", 0): page("results", 0, [
                {"id": 1, "test_id": 11, "status_id": 1, "created_on": 100, "comment": "private"},
            ], "/api/v2/get_results_for_run/42&offset=1"),
            ("get_results_for_run", 1): page("results", 1, [
                {"id": 2, "test_id": 12, "status_id": 5, "created_on": 109, "case_id": 102},
                {"id": 3, "test_id": 13, "status_id": 5, "created_on": 110},
            ]),
            ("get_tests", 0): page("tests", 0, [{"id": 11, "case_id": 101}]),
        }
        def read(method, run_id, offset):
            self.assertEqual(run_id, 42)
            return pages.pop((method, offset))

        self.assertEqual(fetch_rows(read, 42, 100, 110), [
            {"id": 1, "test_id": 11, "status_id": 1, "created_on": 100, "case_id": 101},
            {"id": 2, "test_id": 12, "status_id": 5, "created_on": 109, "case_id": 102},
        ])
        self.assertFalse(pages)

    def test_rejects_a_repeated_page(self):
        def read(method, run_id, offset):
            return page("results", 0, [{"id": 1, "created_on": 0}], "/api/v2/get_results_for_run/42&offset=1")

        with self.assertRaisesRegex(ValueError, "pagination metadata"):
            fetch_rows(read, 42, 100, 110)
