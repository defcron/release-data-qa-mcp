# Check an image index in GitHub Actions

Use this action after your build publishes the candidate tag or digest and before promotion. The [index preparation example](../../examples/memship-oci) shows how to capture both image indexes and declare required platforms such as `linux/amd64` and `linux/arm64`. Save the request to a runner file.

```yaml
- name: Preview the container release check
  uses: defcron/release-data-qa-mcp/actions/container-release-check@main
  with:
    request: backend-request.json
```

The default mode verifies the **0.03 USDC on Base** quote and sends no payment. An unsigned quote does not evaluate whether the candidate is ready. The action needs Bash and jq and sets up Node.js 22.

To use the paid check, pin the action to a reviewed commit SHA. Run it in a trusted release job and set `mode: pay` under `with`. Pass the buyer wallet's key as `RELEASE_QA_BUYER_KEY` from a GitHub Actions secret on this step. Use a dedicated wallet funded on Base. Each new workflow run can charge once. The action refuses re-runs of the same workflow run. If a paid call fails without a receipt, check the wallet before starting a new run.

The action writes `ready`, `receipt`, and `report-path` when it receives a settled comparison. It fails the step when the candidate is inconclusive or lacks a required platform. If you need the report after the job ends, use an artifact step with `if: always()` that runs only when `report-path` is available. Review private registry details before sharing the artifact. Keep native architecture smoke tests for startup and migrations.
