#!/usr/bin/env bash
set -euo pipefail

mode="${COMPARE_MODE:-quote}"
case "$mode" in
  quote) ;;
  pay)
    if [[ ${GITHUB_RUN_ATTEMPT:-} != 1 || ! ${RELEASE_QA_BUYER_KEY:-} =~ ^0x[[:xdigit:]]{64}$ ]]; then
      printf '%s\n' 'Paid mode needs a dedicated buyer wallet and the first run attempt.' >&2
      exit 2
    fi
    ;;
  *) printf '%s\n' 'mode must be quote or pay.' >&2; exit 2 ;;
esac

repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)
shopt -s nullglob
reports=("$JUNIT_DIRECTORY"/*.xml)
if (( ${#reports[@]} == 0 )); then
  printf '%s\n' 'The JUnit directory contains no XML reports.' >&2
  exit 2
fi

umask 077
work=$(mktemp -d "$RUNNER_TEMP/testrail-reconcile.XXXXXXXX")
trap 'rm -f -- "$work/request.json" "$work/quote.json"' EXIT
adapter=(--results "$TESTRAIL_RESULTS" --start "$UPLOAD_START" --end "$UPLOAD_END" --skipped-status "${SKIPPED_STATUS:-4}")
if [[ -n ${TESTRAIL_TESTS:-} ]]; then adapter+=(--tests "$TESTRAIL_TESTS"); fi
python3 "$repo/examples/testrail-ci/prepare.py" "${adapter[@]}" -- "${reports[@]}" > "$work/request.json"

buyer="$repo/examples/buyer"
(cd "$buyer" && env -u RELEASE_QA_BUYER_KEY npm ci --ignore-scripts --no-audit --no-fund)
if [[ $mode == quote ]]; then
  node "$buyer/buyer.mjs" --http --quote reconcile_junit "$work/request.json" > "$work/quote.json"
  jq -e 'select(.network == "eip155:8453" and .amount_micros == "20000")' "$work/quote.json"
  exit 0
fi

report="$work/report.json"
if ! node "$buyer/buyer.mjs" --http --pay reconcile_junit "$work/request.json" > "$report"; then
  rm -f -- "$report"
  exit 1
fi
matches=$(jq -r 'if (.result.matches|type) == "boolean" then .result.matches else error("Missing comparison result") end' "$report")
receipt=$(jq -er '.receipt.transaction' "$report")
printf 'matches=%s\nreceipt=%s\nreport-path=%s\n' "$matches" "$receipt" "$report" >> "$GITHUB_OUTPUT"
printf 'Base settlement receipt %s\n' "$receipt"
if [[ $matches != true ]]; then
  printf '%s\n' 'TestRail results differ from the input reports. Review the local reconciliation report.' >&2
  exit 1
fi
