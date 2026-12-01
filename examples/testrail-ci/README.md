# Prepare a TestRail shard reconciliation in CI

Use this after all shard uploads finish. The adapter converts JUnit and TestRail exports into a request for the [JUnit Import Reconciler](https://junit-import-reconciler.defcronyke.workers.dev/). It runs locally on Python 3.9+ and requires no credentials or dependencies.

1. Export all pages of [results for one TestRail run](https://support.testrail.com/hc/en-us/articles/7077819312404-Results) into one JSON array. Include `id`, `test_id`, `status_id`, `created_on` and, where available, `case_id`. If any selected rows omit `case_id`, export the same run's tests as well so the adapter can join test IDs to case IDs.
2. Pick an upload interval in Unix seconds. The start is inclusive and the end is exclusive. Use a run and interval reserved for this batch so unrelated results cannot hide a missing upload.
3. Use JUnit reports with explicit `test_id` properties. Adjust `--skipped-status` if the run uses a different ID for skipped tests.

```sh
python3 prepare.py --results results.json --tests tests.json \
  --start "$UPLOAD_START" --end "$UPLOAD_END" shard-*.xml > request.json
```

Omit `--tests` when every result already contains a case ID. The output keeps case IDs, status markers and row counts. It removes test names, comments, stack traces, log output and timestamps. Case IDs can still be sensitive, so inspect the payload before sending it.

### Fetch results directly from TestRail

On TestRail 6.7 or later, inject `TESTRAIL_USERNAME` and `TESTRAIL_API_KEY` as CI secrets for an account with access to the run. After every upload has finished, run these commands from this directory.

```sh
python3 fetch_run.py --url "$TESTRAIL_URL" --run "$TESTRAIL_RUN_ID" \
  --start "$UPLOAD_START" --end "$UPLOAD_END" > results.json
python3 prepare.py --results results.json \
  --start "$UPLOAD_START" --end "$UPLOAD_END" shard-*.xml > request.json
```

Use a dedicated run for the batch and stop the job if either command fails. The fetch uses GET against your HTTPS TestRail installation, reads all result pages, and looks up missing case IDs in the same run. It rejects redirects and omits comments and custom fields from the local export. Review the prepared request before sending it to the comparison service. [Results and pagination](https://support.testrail.com/hc/en-us/articles/7077819312404-Results#getresultsforrun) · [API key authentication](https://support.testrail.com/hc/en-us/articles/7077039051284-Accessing-the-TestRail-API)

## Try the synthetic controls

Both controls use the same two JUnit shards and case mappings. From this directory, run:

```sh
python3 prepare.py --results example/results.json --tests example/tests.json \
  --start 1700000000 --end 1700000010 example/shard-*.xml > request.json
python3 prepare.py --results example/results-drift.json --tests example/tests.json \
  --start 1700000000 --end 1700000010 example/shard-*.xml > drift-request.json
```

`request.json` has one passing result each for C101 and C102 and a skipped result for C103. The matching comparison has `matches: true`. The drift control is missing C102 and includes a second C101 result. Its row at the upper bound of the upload window is excluded. Compare with the [free two-shard response](https://junit-import-reconciler.defcronyke.workers.dev/example/shards).

## Preview the live quote

Preview the live quote with an unsigned POST. HTTP 402 should quote **0.02 USDC on Base**. This step submits the sanitized request and makes no payment.

```sh
curl -sS -w '\nHTTP %{http_code}\n' \
  -H 'Content-Type: application/json' --data-binary @request.json \
  https://junit-import-reconciler.defcronyke.workers.dev/v1/reconcile
```

To buy the comparison, use your approved x402 V2 client. See the [free two-shard example](https://junit-import-reconciler.defcronyke.workers.dev/example/shards) for the result format. In CI, use the result's `matches` field. A completed HTTP request can still report missing, extra, or unmapped cases.

## Use the GitHub Action

The [standalone gptenv Action](https://github.com/gptenv/testrail-junit-reconcile-action/releases/tag/v1.0.0) provides a versioned entry point for the workflow below.

Run the action after every shard upload has finished and save the exports and JUnit files on the same runner. It uses the local adapter and checks the direct HTTP quote. The example defaults to quote mode and does not need a wallet.

```yaml
- name: Reconcile the TestRail upload
  uses: defcron/release-data-qa-mcp/actions/testrail-reconcile@main
  id: testrail
  with:
    results: artifacts/testrail-results.json
    tests: artifacts/testrail-tests.json
    junit-directory: artifacts/junit
    upload-start: ${{ steps.upload.outputs.started_at }}
    upload-end: ${{ steps.upload.outputs.finished_at }}
    mode: quote
```

Pin the action to a reviewed commit before enabling payment. To turn it into a paid gate, set `mode: pay` and pass a dedicated Base buyer wallet key as `RELEASE_QA_BUYER_KEY` in that step's environment. Use a trusted workflow that cannot run with unreviewed pull-request code. Each paid invocation can spend 0.02 USDC. Set it up once per batch. The action refuses GitHub reruns in paid mode. Before launching a new run after an uncertain result, check the buyer wallet.

A settled run sets `receipt`, `matches`, and `report-path`. A mismatch fails the step and leaves the report on the runner. If you need the report later, use a follow-up step with `if: always()` and the report path output. The report can contain TestRail case IDs.

## Preview the quote in GitLab CI

Add this job to `.gitlab-ci.yml` after the upload job. Replace `upload_testrail` with the job that publishes the JSON exports and XML shards as artifacts. That job should also publish `UPLOAD_START` and `UPLOAD_END` as dotenv variables. Omit the `--tests` line if the exported results already contain case IDs.

```yaml
testrail_quote:
  image: node:22-bookworm
  needs:
    - job: upload_testrail
      artifacts: true
  when: manual
  before_script:
    - apt-get update -qq
    - apt-get install -y --no-install-recommends git python3
  script:
    - |
      set -eu
      umask 077
      work=$(mktemp -d)
      trap 'rm -rf -- "$work"' EXIT
      work=$(cd "$work" && pwd -P)
      git clone -q --depth 1 --branch v1.0.2 \
        https://github.com/defcron/release-data-qa-mcp.git "$work/client"
      test "$(git -C "$work/client" rev-parse HEAD)" = 063f5e61e328499af7e9ace8a3347f61363870ab
      python3 "$work/client/examples/testrail-ci/prepare.py" \
        --results artifacts/testrail-results.json \
        --tests artifacts/testrail-tests.json \
        --start "$UPLOAD_START" --end "$UPLOAD_END" -- artifacts/junit/*.xml \
        > "$work/request.json"
      buyer="$work/client/examples/buyer"
      (cd "$buyer" && npm ci --ignore-scripts --no-audit --no-fund)
      node "$buyer/buyer.mjs" --http --quote reconcile_junit "$work/request.json"
```

This job previews the live 0.02 USDC Base quote using the sanitized input. It requires no wallet key. The buyer client checks the route, network, token, and price. For a paid gate, use the same pinned client and request on a protected runner with an approved buyer wallet. Record the settlement receipt per upload batch before retrying an uncertain run.

## Run a paid check

On a trusted runner with an approved AgentCash wallet, the following makes a paid request capped at 0.02 USDC. Run it once for the batch and keep the receipt before retrying any uncertain request. Use a file-capable client for requests above 120,000 bytes, which can exceed a command-line argument limit.

```sh
set -eu
test "$(wc -c < request.json)" -le 120000
result=$(npx --yes agentcash@0.17.1 fetch \
  'https://junit-import-reconciler.defcronyke.workers.dev/v1/reconcile' \
  -m POST -H 'Content-Type: application/json' -b "$(cat request.json)" --format json \
  --payment-protocol x402 --payment-network base --max-amount 0.02)
printf '%s\n' "$result" | jq -e '
  if .success == true and (.data.matches | type) == "boolean" then .data
  else error("Expected a JUnit reconciliation result from AgentCash")
  end'
printf '%s\n' "$result" | jq -e '.data.matches == true' >/dev/null
```
