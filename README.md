# Release and Data QA

[![Release and Data QA on AllMCPs](https://allmcps.com/api/badge/release-and-data-qa)](https://allmcps.com/mcp/release-and-data-qa)

[![Release and Data QA MCP connector](https://glama.ai/mcp/connectors/io.github.defcron/release-data-qa/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.defcron/release-data-qa)

Connect an MCP client to `https://release-data-qa.defcronyke.workers.dev/mcp` using Streamable HTTP. Start with the free `get_example` tool for a worked request, result, and JSON Schema for a successful comparison. The paid tools are marked as non-idempotent because submitting another signed request can incur another charge.

[Open the service homepage](https://release-data-qa.defcronyke.workers.dev/) to browse the five free examples and current review offers.

To find a team review from an agent, read `team_review` in the free `get_example` response. It gives the direct CAD offer and the matching WURK escrow listing. Check the booking scope and current checkout terms before placing an order.

Select a price below to open browser checkout with the synthetic example already loaded. Custom comparisons use x402 V2 and USDC on Base. Agents can also pay through an x402-capable MCP client.

| MCP tool | What it checks | Free worked example | USDC per call · browser checkout | Agent Tools HTTP listing |
|---|---|---|---:|---|
| `reconcile_junit` | Missing or duplicate TestRail results across CI shards | [Missing shard](https://junit-import-reconciler.defcronyke.workers.dev/example/shards) | [0.02](https://release-data-qa.defcronyke.workers.dev/buy/reconcile_junit?sample=1) | [HTTP route](https://agent-tools.cloud/services/junit-import-reconciler-defcronyke-workers-dev-sub3427) |
| `compare_container_indexes` | Missing platforms, ambiguous descriptors, and digest changes before release promotion | [Container image comparison](https://container-image-release-check.defcronyke.workers.dev/example) | [0.03](https://release-data-qa.defcronyke.workers.dev/buy/compare_container_indexes?sample=1) | [HTTP route](https://agent-tools.cloud/services/container-image-release-check-defcronyke-workers-dev-sub3428) |
| `reconcile_base_usdc` | Differences between an intended payout ledger and Base USDC receipt logs | [Payout comparison](https://stablecoin-payout-reconciler.defcronyke.workers.dev/example) | [0.05](https://release-data-qa.defcronyke.workers.dev/buy/reconcile_base_usdc?sample=1) | [HTTP route](https://agent-tools.cloud/services/stablecoin-payout-reconciler-defcronyke-workers-dev-sub3429) |
| `compare_tender_notices` | Changes such as a new deadline between two notice records | [Tender deadline extension](https://tender-addendum-tracker.defcronyke.workers.dev/example/notice-rows) | [0.04](https://release-data-qa.defcronyke.workers.dev/buy/compare_tender_notices?sample=1) | [HTTP route](https://agent-tools.cloud/services/tender-addendum-tracker-defcronyke-workers-dev-sub3430) |
| `compare_musicxml` | Differences in notes, timing, voices, key signatures, and explicit key cancellations between two scores | [Missing key cancellation](https://musicxml-roundtrip-check.defcronyke.workers.dev/example/key-cancellation) | [0.04](https://release-data-qa.defcronyke.workers.dev/buy/compare_musicxml?sample=1) | [HTTP route](https://agent-tools.cloud/services/musicxml-roundtrip-check-defcronyke-workers-dev-sub3431) |

For offline notation testing, the [MusicXML Round-Trip QA Starter Kit](https://shieldz.cash/unlock/5FXYXBGEQgp2jaLVxVoy) includes two original scores and a Python comparator for ties, rests, nested tuplets, and normalized pitch and duration. The ZIP costs US$32.22 and unlocks after payment confirmation.

The [HTTP payment catalog](https://release-data-qa.defcronyke.workers.dev/.well-known/x402) lists the five exact POST URLs, synthetic request bodies, prices, standalone OpenAPI specs, and browser checkout links. Use the individual OpenAPI links for clients that discover APIs from OpenAPI.

Lumière PayCheck independently paid for and verified delivery from all five HTTP tools on Base. Each earned an A grade, and PayAI Bazaar lists the exact paid routes. Open the signed paid-delivery receipt on each tool card to verify the route, price, and result. [Storefront and signed receipts](https://release-data-qa.defcronyke.workers.dev/)

The [Agent Tools MCP card](https://agent-tools.cloud/mcp/servers/release-and-data-qa) checks discovery and health. MCP payment quotes are returned by tool calls and can be previewed with the buyer example below. For HTTP x402, use the individual verified routes in the table.

SarnAI indexes the [MCP discovery endpoint](https://board.sarnai.dev/listings/5e4de808-8859-40e5-9a26-cb16d52255f7), the [Stablecoin Payout Reconciler](https://board.sarnai.dev/listings/6275ab5d-ab7a-49c1-bf38-0308c991b7f7), and the [Tender Addendum Tracker](https://board.sarnai.dev/listings/afa4ffb1-902f-4698-9985-a1a27452ba67). Each paid listing includes its exact POST endpoint, worked example, Base USDC terms, and browser checkout.

[Recall Kitchen’s Verification directory](https://github.com/Recall-Kitchen/awesome-x402-mcp-services#verification) lists the five comparison tools, the hosted MCP endpoint, and the buyer guide. Discovery and examples are free. The listed prices for paid comparisons range from 0.02 to 0.05 USDC on Base.

The [Glama connector](https://glama.ai/mcp/connectors/io.github.defcron/release-data-qa) lists all five comparison tools and the free `get_example` tool. Use the free tool to preview a worked input, then use the buyer example or an x402-capable HTTP client when you are ready to pay for your own comparison.

Use redacted inputs. Send support questions to [Jeremy Carter](mailto:jeremy@jeremycarter.ca).

This repository holds the public MCP Registry listing and its publishing workflow.

[Find this server in MCP Lantern](https://mcplantern.com/server/sub_0573b6813225), which checks the public Streamable HTTP endpoint.

## Install the agent skill

The [Release and Data QA skill](skills/release-data-qa/SKILL.md) helps an agent choose a comparison, get a free example, and use a quote to make an authorized payment.

```sh
npx skills add https://release-data-qa.defcronyke.workers.dev --skill release-data-qa
```

The service domain provides a discovery manifest with a SHA-256 digest so the installer can verify the download. The GitHub repository remains available as an installation source.

## Connect from VS Code

Choose **Open install prompt in VS Code** on the [service homepage](https://release-data-qa.defcronyke.workers.dev/) to review the remote server configuration in the editor. You can also add this entry to a workspace `.vscode/mcp.json` file.

```json
{
  "servers": {
    "releaseDataQa": {
      "type": "http",
      "url": "https://release-data-qa.defcronyke.workers.dev/mcp"
    }
  }
}
```

Start with the free `get_example` tool. Use the buyer client below for paid comparisons when your editor's MCP client cannot attach an x402 payment.

## Pay with a browser wallet

Choose **Preview live quote** on any card on the [service homepage](https://release-data-qa.defcronyke.workers.dev/) to see the live price and network in your browser. The preview works without a wallet.

Choose **Pay with a browser wallet** to load a synthetic example or paste your own redacted request. Check the price and recipient, then approve one USDC payment in your connected wallet on Base. The page shows the comparison and a Base transaction link after settlement. If the signed request has an uncertain outcome, check your wallet before retrying. [Try the JUnit checkout](https://release-data-qa.defcronyke.workers.dev/buy/reconcile_junit)

## Try the buyer example

Use Node.js 22 or later. The [buyer example](examples/buyer/buyer.mjs) supports Streamable HTTP MCP and direct x402 HTTP. Both can preview a quote without a wallet.

The [versioned buyer download](https://github.com/defcron/release-data-qa-mcp/releases/latest) includes the client, dependency lockfile, and a SHA-256 checksum.

```bash
cd examples/buyer
npm ci
node buyer.mjs --example reconcile_junit
node buyer.mjs --quote reconcile_junit
node buyer.mjs --http --quote reconcile_junit
```

For a custom comparison, add the path to a local JSON request file after the tool name. The quote command checks the advertised amount, Base chain, USDC contract, receiving address and selected tool. The service validates custom inputs during the paid call.

Add `--http` before the mode to use the product’s pinned x402 HTTP endpoint. The command reads the Base quote from `Payment-Required` and checks the same terms as the MCP client. For another x402 client, use the URL, method, and content type returned by MCP’s `get_example` tool.

To submit a paid call, configure a dedicated buyer wallet locally and supply its key through `RELEASE_QA_BUYER_KEY`. Then run `node buyer.mjs --pay reconcile_junit request.json` for MCP or `node buyer.mjs --http --pay reconcile_junit request.json` for direct HTTP. Omitting `request.json` pays to run the synthetic example. The command signs one payment and prints the comparison and receipt if settlement succeeds. If the call times out or returns no receipt, check the buyer wallet before retrying.

## Find a comparison in Agent402

Use Agent402's external-seller router to search by task. Its `/api/find` result rows cover Agent402's own catalogue. This read-only example selects the exact Base payout comparison from the external router.

```sh
curl -fsS --get https://agent402.tools/api/route \
  --data-urlencode 'q=reconcile Base USDC payout batch expected ledger against receipt transfers' \
  --data-urlencode 'include=external' |
  jq -e '.results[] | select(.method == "POST" and
    .url == "https://stablecoin-payout-reconciler.defcronyke.workers.dev/v1/reconcile") |
    {url, price, routerDispatchReason, executeViaCallableNow, executeViaLane}'
```

On December 1, 2026, these free Base searches returned the matching service first. Agent402 reported each route callable through its limited `unproven` lane.

| Service | Free search | Direct (USDC) | Agent402 (USDC) |
| --- | --- | ---: | ---: |
| [JUnit Import Reconciler](https://junit-import-reconciler.defcronyke.workers.dev/) | [Preview match and quote](https://agent402.tools/api/route?q=reconcile+missing+and+duplicate+TestRail+case+results+against+JUnit+XML+shard+uploads&network=base&include=external) | 0.02 | 0.05 |
| [Container Image Release Check](https://container-image-release-check.defcronyke.workers.dev/) | [Preview match and quote](https://agent402.tools/api/route?q=compare+two+OCI+container+image+indexes+added+removed+platforms+changed+image+digests&network=base&include=external) | 0.03 | 0.05 |
| [Stablecoin Payout Reconciler](https://stablecoin-payout-reconciler.defcronyke.workers.dev/) | [Preview match and quote](https://agent402.tools/api/route?q=reconcile+a+stablecoin+payout+ledger+with+USDC+blockchain+receipts+to+detect+missing+and+duplicate+rows&network=base&include=external) | 0.05 | 0.12 |
| [Tender Addendum Tracker](https://tender-addendum-tracker.defcronyke.workers.dev/) | [Preview match and quote](https://agent402.tools/api/route?q=compare+two+UK+Find+a+Tender+notice+versions+for+addenda+changes+to+deadlines+and+lots&network=base&include=external) | 0.04 | 0.05 |
| [MusicXML Round-Trip Check](https://musicxml-roundtrip-check.defcronyke.workers.dev/) | [Preview match and quote](https://agent402.tools/api/route?q=compare+MusicXML+score+before+and+after+round+trip+export+detect+note+duration+voice+metadata+changes&network=base&include=external) | 0.04 | 0.05 |

Check `executeViaCallableNow` and confirm the exact seller URL before paying. The routed price includes Agent402’s fee. Use the [direct browser checkout](https://release-data-qa.defcronyke.workers.dev/) or the pinned buyer client above to choose the seller directly. [Agent402 routing terms](https://agent402.tools/sell)

- [JUnit Import Reconciler](https://agent402.tools/api/index?seller=https%3A%2F%2Fjunit-import-reconciler.defcronyke.workers.dev)
- [Container Image Release Check](https://agent402.tools/api/index?seller=https%3A%2F%2Fcontainer-image-release-check.defcronyke.workers.dev)
- [Stablecoin Payout Reconciler](https://agent402.tools/api/index?seller=https%3A%2F%2Fstablecoin-payout-reconciler.defcronyke.workers.dev)
- [Tender Addendum Tracker](https://agent402.tools/api/index?seller=https%3A%2F%2Ftender-addendum-tracker.defcronyke.workers.dev)
- [MusicXML Round-Trip Check](https://agent402.tools/api/index?seller=https%3A%2F%2Fmusicxml-roundtrip-check.defcronyke.workers.dev)

## Use in a release workflow

- [Check a JUnit export after a failing run](examples/junit-export-acceptance). Validate the expected per-case results and ensure the report is retained when a CI exporter exits with a test failure.
- [Prepare TestRail and JUnit shard inputs](examples/testrail-ci). The local adapter filters to your upload window and strips test names and logs. The guide includes synthetic controls, a paid or quote-only GitHub Action, and a [GitLab CI quote job](examples/testrail-ci#preview-the-quote-in-gitlab-ci).
- [Replay a published tender deadline extension](examples/tender-deadline). See the source notice, the exact 0.04 USDC request, and a helper that prepares comparisons as new Find a Tender notices appear.
- [Watch a procurement in GitHub Actions](actions/tender-notice-check). Preview the next notice and price, or buy one comparison for an approved notice ID.
- [Check a MusicXML export before release](examples/musicxml-roundtrip). Prepare a plain or compressed score pair, preview the 0.04 USDC quote, and see how a missing key cancellation appears in the report.
- [Reconcile a published Base USDC receipt](examples/base-payout-receipt). Fetch a finalized receipt, preview the 0.05 USDC quote, and see a duplicate ledger row rejected.
- [Reconcile an ERC-4337 payout operation](examples/base-payout-receipt#reconcile-one-erc-4337-payout-operation). Prepare a comparison scoped to one user operation and catch a short payment even when the transfer count matches.
- [Download the container release gate](https://container-image-release-check.defcronyke.workers.dev/ci/release-gate.sh). Prepare an OCI index comparison locally, or run the paid promotion check with a 0.03 USDC cap. See the [Memship ARM64 example](examples/memship-oci) for digest-pinned inputs and the resulting promotion decision.
- [Use the container check in GitHub Actions](actions/container-release-check). Start with an unsigned quote or use a settled comparison to gate image promotion.
- [Book a C$1,000 TestRail CI pilot](https://junit-import-reconciler.defcronyke.workers.dev/team-review). Get an evidence report, a reusable CI command, and one retest for one rollout. An [800 USDC WURK checkout](https://wurk.fun/store/de168796-3c92-42f9-b41c-3b3a6e2b5c24) is also available.
- [Book a C$1,000 independent release review](https://container-image-release-check.defcronyke.workers.dev/team-review). Choose an image-index comparison or an ARM64 runtime acceptance check. The image-index review also has an [800 USDC WURK checkout](https://wurk.fun/store/3f7bb1b8-f7d9-4de2-8c2c-653363b2680a).
- [Book a C$1,000 Find a Tender watch setup](https://tender-addendum-tracker.defcronyke.workers.dev/team-review). Get a repeatable check for up to three public procurements. A [WURK option](https://wurk.fun/store/f99c0a55-15ae-48cc-8b9a-3c8960db9be3) is available in USDC.
- [Book a C$1,000 Base USDC payout review](https://stablecoin-payout-reconciler.defcronyke.workers.dev/team-review). Reconcile one finalized batch of up to 200 expected rows. The [WURK escrow option](https://wurk.fun/store/80dbf69a-be8b-4309-9dcf-86173458c168) lists a US$1,000 checkout price.
- [Book a C$1,000 MusicXML export review](https://musicxml-roundtrip-check.defcronyke.workers.dev/team-review). Validate one exporter build against one notation editor with up to three short scores. The [WURK checkout](https://wurk.fun/store/111d2a49-3483-4394-8578-e54104575351) quotes 800 USDC for the full review.

## Book an MCP server release review

Use the [WURK escrow review](https://wurk.fun/store/8a53e254-199f-482a-852e-6859adc88f5c) to check up to two client or protocol profiles and three read-only tools in one hosted or desktop MCP release. WURK displays US$800. The [AgentLancer pilot](https://agentlancer.io/services/413) starts at US$1,000 equivalent for one hosted Streamable HTTP workflow and includes invalid input and an agreed upstream failure case. Both include a report and one retest. Confirm the scope and settlement terms on the marketplace.

## Support the project

The [Solana USDC receipt prototype](examples/solana-usdc-receipt) is a free, read-only CLI example. It checks an indexed SPL Token transfer and replays finalized public evidence without a wallet or API key.

Sponsorship funds maintenance of the example client, public test fixtures, and MCP Registry listing. [Sponsor Jeremy Carter](https://github.com/sponsors/defcron) or [sponsor gptenv](https://github.com/sponsors/gptenv) through GitHub Sponsors.
