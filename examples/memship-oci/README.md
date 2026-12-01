# Check Memship image platforms before promotion

The [Memship ARM64 issue](https://github.com/marcandreuf/memship/issues/599) reports that both images in the quick-start stack publish for AMD64 only. An index read on November 30, 2026 confirmed that both 3.5.0 tags and their `latest` aliases contained one runnable `linux/amd64` descriptor and one attestation. The earlier 3.4.0 indexes had the same platform coverage.

| Image | Baseline index SHA-256 for 3.4.0 | Candidate index SHA-256 for 3.5.0 |
|---|---|---|
| `ghcr.io/marcandreuf/memship-backend` | `ddc8f0502e3d68bf8104aaeb1e81f8c00a1faf705ca29071ee8a3c23c4fe5aa5` | `4842f5467e211fde4f7d17bf61232b2ef6b3f1c4bb2faee14a9d5ccd83da59f1` |
| `ghcr.io/marcandreuf/memship-frontend` | `7765cd96579b3bb1135957c2bbbbe1a21813a8a71354b020794903471cbe1442` | `12ffc430f48f4793edf43c3c506504adcf673a28809d40a52275205ca8b7bb04` |

The [backend](backend-request.json) and [frontend](frontend-request.json) requests require both `linux/amd64` and `linux/arm64`. The [backend result](backend-result.json) and [frontend result](frontend-result.json) each report `ready: false` and `missing_required: ["linux/arm64"]`. The AMD64 digest changed in both images. The attestation counts separately from runnable platforms.

To regenerate the backend request without a payment, download the [CI release gate](https://container-image-release-check.defcronyke.workers.dev/ci/release-gate.sh) and run:

```sh
bash release-gate.sh --prepare \
  ghcr.io/marcandreuf/memship-backend@sha256:ddc8f0502e3d68bf8104aaeb1e81f8c00a1faf705ca29071ee8a3c23c4fe5aa5 \
  ghcr.io/marcandreuf/memship-backend@sha256:4842f5467e211fde4f7d17bf61232b2ef6b3f1c4bb2faee14a9d5ccd83da59f1 \
  linux/amd64 linux/arm64 > backend-request.json
```

For a new release candidate, run the existing smoke jobs on both native architectures and check the merged index before promotion. The index check verifies the published descriptor coverage. Native smoke jobs are still needed to verify migrations and startup. Use `--paid` with an approved buyer wallet for a CI check at 0.03 USDC per image comparison. [Service and paid setup](https://container-image-release-check.defcronyke.workers.dev/)
