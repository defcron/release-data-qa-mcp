import { readFile } from 'node:fs/promises';
import { verifyBalanceEvidence } from './verify.mjs';

const [manifestPath, extra] = process.argv.slice(2);

try {
  if (!manifestPath || extra !== undefined) throw new Error('Usage: node batch-replay.mjs manifest.json');
  const { payouts, transactions } = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (!Array.isArray(payouts) || payouts.length === 0 || !Array.isArray(transactions)) {
    throw new Error('Provide a nonempty payouts array and a transactions array.');
  }

  const bySignature = new Map();
  for (const transaction of transactions) {
    const signature = transaction?.transaction?.signatures?.[0];
    if (typeof signature !== 'string' || bySignature.has(signature)) {
      throw new Error('Each saved transaction must have a unique signature.');
    }
    bySignature.set(signature, transaction);
  }

  const accountUses = new Map();
  const evidenceKeys = (payout) => [payout.source_token_account, payout.recipient_token_account]
    .map((account) => `${payout.signature}:${account}`);
  for (const payout of payouts) {
    if (!payout || typeof payout !== 'object' || Array.isArray(payout)) {
      throw new Error('Each payout must be an object.');
    }
    for (const key of new Set(evidenceKeys(payout))) {
      accountUses.set(key, (accountUses.get(key) ?? 0) + 1);
    }
  }

  const results = payouts.map((payout, index) => {
    const row = index + 1;
    if (evidenceKeys(payout).some((key) => accountUses.get(key) > 1)) {
      return { row, status: 'unverified', reason: 'shared-transaction-account-evidence' };
    }
    const transaction = bySignature.get(payout.signature);
    if (!transaction) return { row, status: 'unverified', reason: 'missing-transaction' };
    try {
      const evidence = verifyBalanceEvidence(payout, transaction);
      return { row, status: evidence.matches ? 'matched' : 'mismatch', evidence };
    } catch (error) {
      return { row, status: 'unverified', reason: error.message };
    }
  });

  console.log(JSON.stringify({ mode: 'offline', finality_verified: false, results }, null, 2));
  process.exitCode = results.some(({ status }) => status === 'unverified') ? 2
    : results.some(({ status }) => status === 'mismatch') ? 1 : 0;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
