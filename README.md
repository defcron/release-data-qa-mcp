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
