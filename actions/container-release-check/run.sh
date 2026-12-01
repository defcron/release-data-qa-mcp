#!/usr/bin/env bash
set -euo pipefail

mode=${COMPARE_MODE:-quote}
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

if [[ ! -f ${OCI_REQUEST:-} ]]; then
  printf '%s\n' 'Provide a prepared OCI request JSON file.' >&2
  exit 2
fi

if ! jq -e '
  def index: type == "object" and .schemaVersion == 2 and (.manifests | type == "array");
  (.baseline | index) and (.candidate | index)
' < "$OCI_REQUEST" >/dev/null; then
  printf '%s\n' 'Expected a baseline and candidate OCI or Docker image index.' >&2
  exit 2
fi

repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)
buyer="$repo/examples/buyer"
(cd "$buyer" && env -u RELEASE_QA_BUYER_KEY npm ci --ignore-scripts --no-audit --no-fund)
if [[ $mode == quote ]]; then
  env -u RELEASE_QA_BUYER_KEY node "$buyer/buyer.mjs" --http --quote compare_container_indexes "$OCI_REQUEST"
  exit 0
fi

umask 077
report=$(mktemp "${RUNNER_TEMP}/container-release-report.XXXXXXXX")
if ! node "$buyer/buyer.mjs" --http --pay compare_container_indexes "$OCI_REQUEST" > "$report"; then
  unlink "$report"
  exit 1
fi
ready=$(jq -r 'if (.result.ready | type) == "boolean" then .result.ready else error("Missing promotion decision") end' "$report")
receipt=$(jq -er '.receipt.transaction' "$report")
printf 'ready=%s\nreceipt=%s\nreport-path=%s\n' "$ready" "$receipt" "$report" >> "$GITHUB_OUTPUT"
printf 'Base settlement receipt %s\n' "$receipt"
if [[ $ready != true ]]; then
  printf '%s\n' 'The candidate did not pass. Review the local comparison report before promotion.' >&2
  exit 1
fi
