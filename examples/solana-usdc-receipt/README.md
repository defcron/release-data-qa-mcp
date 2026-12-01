# Verify Solana USDC payout balance evidence

Use Node.js 22 or newer. Fill in the transaction signature, source and recipient SPL token accounts, expected recipient owner, and expected native USDC amount as an integer string in six-decimal base units. Set `instruction_index` to check a particular top-level SPL Token `transferChecked`. For an inner transfer, also set `inner_instruction_index`. Both indexes are zero-based.

```sh
node verify.mjs example.json
```

The tool calls Solana's public mainnet RPC at finalized commitment. It checks the transaction signature and successful status, Circle's mainnet mint, stable ownership of both token accounts, the expected recipient owner, and the exact net balance changes. It exits with 0 for a match, 1 for inconsistent amounts or recipient owner, and 2 when required evidence is unavailable or invalid. No wallet or signing key is needed.

To rerun the comparison offline, pass a saved `getTransaction` response in `jsonParsed` format. The file can contain the whole JSON-RPC envelope or its `result` object.

```sh
node verify.mjs example.json --receipt transaction.json
```

Offline mode compares the supplied evidence and reports `local_receipt_finality_unverified`. Use the live mode to obtain finalized evidence from Solana's mainnet RPC.

The [public example transaction](https://explorer.solana.com/tx/5o8SNb6CaQhVbHpeE55gTnvsFP8ZjdBcJyysBgZ8jqMZugJ6qD2kJbX9bTUzWPUv5XmWV45jwHjsob6YetAoizSy) contains an inner native USDC transfer of 7,383 base units at slot 476022590. Its outer index is 2 and its inner index is 0. The matching net changes link the transfer to the expected accounts. The project did not originate the transaction.

Omitting the indexes returns only net balance evidence. The indexed mode also checks the program, mint, source, recipient and amount. Both modes require pre- and post-transaction balances for both accounts and exact opposite net changes. Review transactions with multiple movements on either account, account creation or closure, and unsupported instruction types separately.

[Solana getTransaction reference](https://solana.com/developers/docs/rpc/http/gettransaction) · [Circle USDC mint addresses](https://developers.circle.com/stablecoins/usdc-contract-addresses)

## Replay a batch from saved evidence

Run `node batch-replay.mjs manifest.json`. Supply an object with a `payouts` array of entries in the `example.json` format and a `transactions` array of saved `getTransaction` result objects using `jsonParsed` encoding. Results retain input order and identify each row as matched, mismatched, or unverified. Rows that share a token account within a transaction remain unverified to avoid booking the same net change twice. Exit status 2 takes precedence when any row is unverified, and status 1 indicates a mismatch when all rows have usable evidence. Offline replay checks consistency against the supplied files and cannot authenticate their finality or provenance.
