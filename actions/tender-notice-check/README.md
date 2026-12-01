# Check Find a Tender notices in GitHub Actions

Use this action on a schedule to watch one public procurement. Set `reviewed-notice` to the last notice your team reviewed. The [worked replay](../../examples/tender-deadline) shows how to find the procurement identifier and first baseline.

```yaml
- name: Check for a new tender notice
  id: tender
  uses: defcron/release-data-qa-mcp/actions/tender-notice-check@main
  with:
    ocid: ocds-h6vhtk-058b46
    reviewed-notice: '050169-2025'
```

The default mode sends no payment. It returns `status: no_newer_tender_notice` when the reviewed notice is current. Otherwise it verifies the **0.04 USDC on Base** quote and returns `status: quote_returned` and the exact `next-notice` ID. Planning, award, and contract records are outside this watch.

To buy a comparison, pin the action to a reviewed commit SHA. In a trusted, manually approved job, set `mode: pay`, copy the quoted `next-notice` into `approved-notice`, and pass the dedicated buyer wallet key as the `RELEASE_QA_BUYER_KEY` secret for the step. The action checks the notice ID before signing and refuses a retry of the same workflow run. If a call fails without a receipt, check the wallet before scheduling a new run.

After a settled call, save the file at `report-path` and the Base transaction hash at `receipt`. Advance the stored `reviewed-notice` only after reviewing the report. The action reads public Find a Tender data and sets up Node.js 22. It needs Bash and jq.
