# Release and Data QA

Connect an MCP client to `https://release-data-qa.defcronyke.workers.dev/mcp` using Streamable HTTP. Start with the free `get_example` tool for a worked request and result.

Custom comparisons use x402 V2 and USDC on Base. Your MCP client must support x402 payments to make a paid call.

| Tool | USDC per call |
|---|---:|
| `reconcile_junit` | 0.02 |
| `compare_container_indexes` | 0.03 |
| `reconcile_base_usdc` | 0.05 |
| `compare_tender_notices` | 0.04 |
| `compare_musicxml` | 0.04 |

Use redacted inputs. Send support questions to [Jeremy Carter](mailto:jeremy@jeremycarter.ca).

This repository holds the public MCP Registry listing and its publishing workflow.

## Try the buyer example

Use Node.js 22 or later. The [buyer example](examples/buyer/buyer.mjs) connects to the public MCP endpoint and can preview a quote without a wallet.

```bash
cd examples/buyer
npm ci
node buyer.mjs --example reconcile_junit
node buyer.mjs --quote reconcile_junit
```

For a custom comparison, add the path to a local JSON request file after the tool name. The quote command checks the advertised amount, Base chain, USDC contract, receiving address and selected tool. The service validates custom inputs during the paid call.

To submit a paid call, configure a dedicated buyer wallet locally and supply its key through `RELEASE_QA_BUYER_KEY`. Then run `node buyer.mjs --pay reconcile_junit request.json`. Omitting `request.json` pays to run the synthetic example. The command signs one payment and prints the comparison and receipt if settlement succeeds. If the call times out or returns no receipt, check the buyer wallet before retrying.

## Buy via Agent402

Use these seller records to find the individual HTTP endpoints if your MCP client does not support x402. Each record identifies its paid POST route on Base. Open the listing or use the free worked example before submitting a paid request with an x402-capable client.

- [JUnit Import Reconciler](https://agent402.tools/api/index?seller=https%3A%2F%2Fjunit-import-reconciler.defcronyke.workers.dev)
- [Container Image Release Check](https://agent402.tools/api/index?seller=https%3A%2F%2Fcontainer-image-release-check.defcronyke.workers.dev)
- [Stablecoin Payout Reconciler](https://agent402.tools/api/index?seller=https%3A%2F%2Fstablecoin-payout-reconciler.defcronyke.workers.dev)
- [Tender Addendum Tracker](https://agent402.tools/api/index?seller=https%3A%2F%2Ftender-addendum-tracker.defcronyke.workers.dev)
- [MusicXML Round-Trip Check](https://agent402.tools/api/index?seller=https%3A%2F%2Fmusicxml-roundtrip-check.defcronyke.workers.dev)

## Support the project

If the examples or release checks help your team, [sponsor Jeremy Carter on GitHub](https://github.com/sponsors/defcron). Sponsorship helps fund upkeep of the example client, public test fixtures, and MCP Registry listing. Custom comparisons are billed per call at the prices above.
