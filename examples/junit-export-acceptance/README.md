# Check a JUnit export after a failing run

[Testery’s CLI guide](https://docs.testery.io/integrations/testery-cli-docs) documents two acceptance checks for CI. Testery 1.20.0 and later can emit JUnit XML, and `--fail-on-failure` writes it before reporting a failed run. The earlier SonarQube XML root is incompatible with a JUnit report publisher.

The [fixture](junit.xml) is a synthetic export with pass, failure, skipped, and final retry outcomes. The [expected outcomes](expected.json) are authored independently of the report. The check compares case counts by suite, test name, and outcome, and checks the CLI exit code. Exit 0 means the report meets the expectation, even when that expectation is a failing test run.

```sh
python3 check.py junit.xml expected.json --cli-exit 1
```

The [GitHub Actions smoke workflow](../../.github/workflows/junit-export-acceptance.yml) simulates an exporter writing the fixture and exiting with code 1. A subsequent step checks the file, and the workflow uploads the synthetic report as an artifact. It makes no calls to Testery.

For a release pilot, run the actual CLI against an agreed Testery test run and preserve its genuine exit code. Use known pass, fail, skipped, and retry controls. Compare the final output with the expected cases and run the publisher even after a test failure. Keep a final CI gate that reflects the actual run outcome after artifacts are handled. Avoid attaching customer failure traces to public CI.

The [TestRail reconciliation workflow](../testrail-ci/) is a separate check for an import with explicit case IDs.
