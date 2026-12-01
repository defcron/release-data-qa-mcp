import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { prepareUserOperation } from './prepare-user-operation.mjs';

const sample = async filename => JSON.parse(await readFile(new URL(filename, import.meta.url), 'utf8'));
const batch = await sample('example-approved-operation.json');
const receipt = await sample('example-operation-receipt.json');

test('keeps the approved amount and scopes logs to one user operation', () => {
  const result = prepareUserOperation(batch, receipt);
  assert.equal(result.expected[0].amount_micros, '1500000');
  assert.equal(result.expected[0].transaction_hash, receipt.receipt.transactionHash);
  assert.equal(receipt.receipt.logs.length, 2);
  assert.equal(result.receipts[0].logs.length, 1);
  assert.equal(result.receipts[0].logs[0].logIndex, '0x3');
  assert.equal(BigInt(result.receipts[0].logs[0].data), 1400000n);
});

test('rejects a different sender or operation and a transaction-only receipt', () => {
  assert.throws(() => prepareUserOperation(batch, { ...receipt, userOpHash: receipt.receipt.transactionHash }), /recorded hash/);
  assert.throws(() => prepareUserOperation(batch, { ...receipt, sender: batch.payouts[0].recipient }), /treasury/);
  assert.throws(() => prepareUserOperation(batch, { ...receipt, logs: undefined }), /scoped logs/);
});

test('marks a failed user operation even when the enclosing transaction succeeded', () => {
  const result = prepareUserOperation(batch, { ...receipt, success: false });
  assert.equal(result.receipts[0].status, '0x0');
  assert.deepEqual(result.receipts[0].logs, []);
});
