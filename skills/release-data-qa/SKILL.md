---
name: release-data-qa
description: Compare TestRail results with JUnit reports, check OCI image platform coverage, reconcile Base USDC payout receipts, compare tender amendments, or check MusicXML exports. Use when a user asks for one of these comparisons or an x402 quote for it.
---

# Release and data QA

Connect to `https://release-data-qa.defcronyke.workers.dev/mcp` with Streamable HTTP. Call `get_example` with the comparison tool name to see a free synthetic request, result, and direct HTTP endpoint. If MCP is unavailable, use the free example and API specification from the relevant service page.

For a team pilot or hands-on review, read `team_review` in the worked example. It contains the current CAD booking page and the WURK listing. Check the scope on the booking page and confirm the checkout amount before placing an order.

| Tool | Use when | USDC on Base |
| --- | --- | ---: |
| `reconcile_junit` | Verify an upload against TestRail case IDs, statuses, and counts within one upload window. | 0.02 |
| `compare_container_indexes` | Check raw OCI or Docker indexes for missing platforms, duplicates, or digest changes. | 0.03 |
| `reconcile_base_usdc` | Compare expected native Base USDC payouts from an independent ledger with the supplied transaction receipts. | 0.05 |
| `compare_tender_notices` | Compare two chronological OCDS releases or normalized Find a Tender rows for the same OCID. | 0.04 |
| `compare_musicxml` | Compare two uncompressed partwise scores for musical data changes, including traditional key declarations and cancellations. | 0.04 |

## Prepare a request

Use the selected tool schema and example. Preserve the evidence needed for the comparison and remove unrelated data before sending the request. Use explicit JUnit case IDs, digest-pinned OCI references, finalized payout receipts, complete tender releases for document or submission comparisons, and matching part and measure order for MusicXML.

Use the [service homepage](https://release-data-qa.defcronyke.workers.dev/) to find input-preparation helpers. The [buyer guide](https://github.com/defcron/release-data-qa-mcp#try-the-buyer-example) covers both MCP and direct HTTP.

If you found a tool through Agent402, match its exact paid POST URL to the [service catalogue](https://release-data-qa.defcronyke.workers.dev/.well-known/x402). If automatic dispatch requires a prior settlement, use the catalogue's browser checkout or preview the direct HTTP quote with the buyer client below. Check the live terms before requesting payment authorization.

## Preview and pay

1. Preview the quote on the exact tool and request. The direct HTTP route returns HTTP 402 for an unsigned request. Verify the fixed amount, native USDC on Base (`eip155:8453`), recipient, and resource using the buyer client or an equivalent x402 V2 client. The quote alone does not establish that the comparison request is valid.
2. Submit a signed payment only with the user's authorization for this service and amount. Keep wallet credentials in the user's payment client. Send one signed request, then record its result and settlement transaction hash.
3. If the paid request times out or has no confirmed settlement, inspect the wallet or payment client before retrying. Report a quote, a completed comparison, and a verified payment according to the evidence available.
