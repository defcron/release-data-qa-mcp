# Reconcile a published Base USDC receipt

This example uses a 0.01 USDC marketplace verification payment published by PayAPI Market. Two Base RPCs returned the same native USDC transfer at block 52,888,384. [Public marketplace record](https://payapi.market/api/0) · [Base transaction](https://basescan.org/tx/0x9edb88bbed79f47d99dd4ca3b0364af0b287f5171af754060cd01c3737851d84)

The [example ledger](ledger.json) takes the recipient and amount from that public receipt. It lets you reproduce how the service reconciles a real transfer. In production, populate the expected ledger from your payment instructions or accounting records before fetching receipts.

Download the receipt fetcher and run it from this directory using Node.js 22 or later.

```sh
curl -fsS https://stablecoin-payout-reconciler.defcronyke.workers.dev/tools/prepare-payout-ledger.mjs \
  -o prepare-payout-ledger.mjs
node prepare-payout-ledger.mjs ledger.json > request.json
curl -sS -w '\nHTTP %{http_code}\n' -H 'Content-Type: application/json' \
  --data-binary @request.json https://stablecoin-payout-reconciler.defcronyke.workers.dev/v1/reconcile
```

The helper fetches finalized Base receipts and prepares the request locally. The unsigned POST returns the live **0.05 USDC** quote. Use an approved x402 client to buy a comparison with your own ledger.

The [matching result](result.json) credits the one transfer once. The [duplicate-row control](duplicate-result.json) adds a second expected ledger row with the same recipient and amount. It credits the transfer to one row and reports a missing match for the second.

## Prepare a batch from an accounting export

Use the [published CSV fixture](ledger.csv) or name these columns in your export: `reference`, `transaction_hash`, `recipient`, and `amount_usdc`. Keep customer names out of the reference field. The converter ignores additional columns and uses exact decimal conversion.

```sh
curl -fsS https://stablecoin-payout-reconciler.defcronyke.workers.dev/tools/csv-to-payout-ledger.py \
  -o csv-to-payout-ledger.py
python3 csv-to-payout-ledger.py ledger.csv > ledger-from-csv.json
node prepare-payout-ledger.mjs ledger-from-csv.json > request.json
```

Use up to 200 rows. Add an optional `log_index` in decimal or hex to select the exact transfer in a transaction. If the export leaves it blank, the comparison matches by recipient and amount within the transaction. Keep the expected ledger separate from the on-chain receipt data. Run the steps after the batch finalizes, preview the quote, and use an approved buyer wallet only when you need the report.

## Reconcile one ERC-4337 payout operation

For a smart-account batch, save the approved treasury, payout recipients and amounts, and the recorded user operation hash. After finalization on Base, save the result object from `eth_getUserOperationReceipt` or the viem user operation receipt. Use a separate comparison for each operation. [Pimlico payout guide](https://docs.pimlico.io/guides/how-to/payments/payouts) · [ERC-7769 receipt format](https://eips.ethereum.org/EIPS/eip-7769)

```sh
node prepare-user-operation.mjs example-approved-operation.json \
  example-operation-receipt.json > request.json
curl -sS -w '\nHTTP %{http_code}\n' -H 'Content-Type: application/json' \
  --data-binary @request.json https://stablecoin-payout-reconciler.defcronyke.workers.dev/v1/reconcile
```

The adapter matches the recorded operation hash and treasury, then selects only native USDC transfers from that treasury in the operation's own logs. The synthetic operation emits one transfer for 1.40 USDC against an approved 1.50 USDC. The [worked comparison report](example-operation-result.json) shows the approved row as unmatched and the 1.40 USDC transfer as extra. An unrelated transfer in the containing transaction is outside the scope of the report.

A failed user operation becomes a failed scoped receipt even if the enclosing transaction succeeded. If the operation also spent USDC on fees, track those transfers explicitly when reconciling the approved outflow. The adapter processes saved JSON locally. Obtain the receipt from a trusted Base bundler and check finality before relying on the result.
