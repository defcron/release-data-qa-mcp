#!/usr/bin/env bash
set -euo pipefail

mode=${COMPARE_MODE:-quote}
case "$mode" in
  quote) ;;
  pay)
    if [[ ${GITHUB_RUN_ATTEMPT:-} != 1 || ! ${RELEASE_QA_BUYER_KEY:-} =~ ^0x[[:xdigit:]]{64}$ ||
          ! ${TENDER_APPROVED_NOTICE:-} =~ ^[0-9]{6}-[0-9]{4}$ ]]; then
      printf '%s\n' 'Paid mode needs a dedicated buyer wallet, an approved next notice and the first run attempt.' >&2
      exit 2
    fi
    ;;
  *) printf '%s\n' 'mode must be quote or pay.' >&2; exit 2 ;;
esac

repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)
snapshot=$(env -u RELEASE_QA_BUYER_KEY node "$repo/examples/tender-deadline/watch-find-a-tender.mjs" \
  "${TENDER_OCID:?Provide a procurement identifier}" "${TENDER_REVIEWED_NOTICE:?Provide a reviewed notice}")
status=$(jq -er '.status' <<< "$snapshot")
if [[ $status == no_newer_tender_notice ]]; then
  printf 'status=%s\n' "$status" >> "$GITHUB_OUTPUT"
  printf '%s\n' 'No newer tender notice.'
  exit 0
fi
if [[ $status != comparison_available ]]; then
  printf '%s\n' 'Expected a comparison for the specified tender history.' >&2
  exit 1
fi
next=$(jq -er '.next_notice | select(test("^[0-9]{6}-[0-9]{4}$"))' <<< "$snapshot")
if [[ $mode == pay && $next != "$TENDER_APPROVED_NOTICE" ]]; then
  printf '%s\n' 'The next published notice differs from the approved notice. Review it before paying.' >&2
  exit 2
fi
printf 'next-notice=%s\n' "$next" >> "$GITHUB_OUTPUT"

umask 077
request=$(mktemp "$RUNNER_TEMP/tender-request.XXXXXXXX")
trap 'unlink "$request"' EXIT
jq -ce '.request' <<< "$snapshot" > "$request"

buyer="$repo/examples/buyer"
(cd "$buyer" && env -u RELEASE_QA_BUYER_KEY npm ci --ignore-scripts --no-audit --no-fund)
if [[ $mode == quote ]]; then
  env -u RELEASE_QA_BUYER_KEY node "$buyer/buyer.mjs" --http --quote compare_tender_notices "$request"
  printf 'status=quote_returned\n' >> "$GITHUB_OUTPUT"
  exit 0
fi

report=$(mktemp "$RUNNER_TEMP/tender-comparison.XXXXXXXX")
if ! node "$buyer/buyer.mjs" --http --pay compare_tender_notices "$request" > "$report"; then
  unlink "$report"
  exit 1
fi
receipt=$(jq -er '.receipt.transaction' "$report")
printf 'status=settlement_reported\nreceipt=%s\nreport-path=%s\n' "$receipt" "$report" >> "$GITHUB_OUTPUT"
printf 'Base settlement receipt %s\n' "$receipt"
