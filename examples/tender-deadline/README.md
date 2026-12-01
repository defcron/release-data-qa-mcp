# Replay a published tender deadline extension

Leeds City Council extended the submission deadline for its ambient roadside media advertising procurement by one week. Both releases refer to `ocds-h6vhtk-058b46`.

| Notice | Deadline in the UK | Normalized UTC |
|---|---|---|
| [Original release 050169-2025](https://www.find-tender.service.gov.uk/Notice/050169-2025) | September 24, 2025 at noon BST | `2025-09-24T11:00:00.000Z` |
| [Amended release 058584-2025](https://www.find-tender.service.gov.uk/Notice/058584-2025/PDF#page=1) | October 1, 2025 at noon BST | `2025-10-01T11:00:00.000Z` |

The amended notice states that it moved the deadline one week to October 1. The [2025 compiled Find a Tender registry data](https://data.open-contracting.org/en/publication/41) records the amended deadline with the UTC+01:00 offset. The [public release history](https://rfp.quest/tender/provision-of-ambient-roadside-media-advertising-058b46) corroborates the original notice identifier and deadline.

The [request](request.json) contains only the procurement identifier, release identifiers, title, and deadlines. It replays the deadline change alone. For a production comparison that reports changes in submission instructions and document metadata too, supply both complete OCDS releases.

Preview the live terms from this directory:

```sh
curl -sS -w '\nHTTP %{http_code}\n' -H 'Content-Type: application/json' \
  --data-binary @request.json https://tender-addendum-tracker.defcronyke.workers.dev/v1/compare
```

The service returns an unsigned **0.04 USDC on Base** quote. Submit the same request using an approved x402 client to buy the comparison. The [saved result](result.json) identifies `tenderPeriod.endDate` as the changed field.

## Watch one Find a Tender procurement

Use Node.js 22 or later. The helper reads the public OCDS release package for one Find a Tender procurement identifier. Start by seeing its current tender baseline. Pass the last reviewed notice ID on later runs.

```sh
node watch-find-a-tender.mjs ocds-h6vhtk-058b46
node watch-find-a-tender.mjs ocds-h6vhtk-058b46 050169-2025 > next.json
```

A run returns `no_newer_tender_notice` or prepares `comparison_available` with the next chronological tender notice and both complete releases. Tender updates, amendments, and cancellations are eligible. Planning, award, and contract notices are outside this watch. The Leeds replay returns `058584-2025` after `050169-2025` and finds no newer tender notice after `058584-2025` even though the package contains a later award.

```sh
jq -e 'select(.status == "comparison_available") | .request' next.json > next-request.json
node ../buyer/buyer.mjs --http --quote compare_tender_notices next-request.json
```

Install the buyer client's dependencies first with `npm ci --prefix ../buyer`. In a scheduled job, only build the quote if the status is `comparison_available`. Use a funded x402 client for an approved comparison at 0.04 USDC. Save the report and transaction hash before advancing the reviewed notice ID. If a paid call times out, check the wallet before retrying. Running the watcher alone contacts only Find a Tender and makes no payment.

The [GitHub Actions step](../../actions/tender-notice-check) runs the watcher and quotes only the next eligible notice. It can also buy one comparison for a notice ID you explicitly approve.

[Crown Commercial Service OCDS data guide](https://www.gov.uk/government/publications/open-contracting) · [Leeds public release package](https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages/ocds-h6vhtk-058b46)

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
