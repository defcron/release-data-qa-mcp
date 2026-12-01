import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const usdc = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const transfer = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const address = /^0x[0-9a-f]{40}$/i;
const hash = /^0x[0-9a-f]{64}$/i;
const maxMicros = (1n << 256n) - 1n;

function normalizeIndex(value) {
  if (Number.isSafeInteger(value) && value >= 0) return '0x' + value.toString(16);
  if (typeof value === 'string' && /^0x(?:0|[1-9a-f][0-9a-f]{0,15})$/i.test(value)) return value.toLowerCase();
  throw new Error('Each selected log needs a valid transaction log index.');
}

export function prepareUserOperation(batch, operation) {
  const { user_operation_hash, treasury, payouts } = batch ?? {};
  if (!hash.test(user_operation_hash ?? '') || !address.test(treasury ?? '') ||
      !Array.isArray(payouts) || payouts.length < 1 || payouts.length > 200) {
    throw new Error('Provide the recorded user operation hash, treasury address, and 1 to 200 approved payouts.');
  }
  const transactionHash = operation?.receipt?.transactionHash;
  if (!hash.test(transactionHash ?? '') || typeof operation.success !== 'boolean' ||
      operation.userOpHash?.toLowerCase() !== user_operation_hash.toLowerCase() ||
      operation.sender?.toLowerCase() !== treasury.toLowerCase() || !Array.isArray(operation.logs)) {
    throw new Error('The operation receipt must match the recorded hash and treasury and include scoped logs.');
  }
  if (operation.success && !['0x1', 'success'].includes(operation.receipt.status)) {
    throw new Error('A successful user operation requires a successful transaction receipt.');
  }

  const references = new Set();
  const expected = payouts.map(row => {
    const { reference, recipient, amount_micros, log_index } = row ?? {};
    if (typeof reference !== 'string' || !reference.trim() || reference.length > 100 ||
        references.has(reference) || !address.test(recipient ?? '') ||
        typeof amount_micros !== 'string' || !/^[1-9][0-9]{0,77}$/.test(amount_micros) ||
        BigInt(amount_micros) > maxMicros) {
      throw new Error('Each payout needs a unique reference, recipient address, and positive amount_micros string.');
    }
    references.add(reference);
    return {
      reference, transaction_hash: transactionHash, recipient, amount_micros,
      ...(log_index === undefined ? {} : { log_index: normalizeIndex(log_index) }),
    };
  });

  const senderTopic = '0x' + treasury.slice(2).toLowerCase().padStart(64, '0');
  const logs = [];
  for (const log of operation.success ? operation.logs : []) {
    if (log?.address?.toLowerCase() !== usdc || log.topics?.[0]?.toLowerCase() !== transfer ||
        log.topics[1]?.toLowerCase() !== senderTopic) continue;
    if (!Array.isArray(log.topics) || log.topics.length !== 3 ||
        !/^0x0{24}[0-9a-f]{40}$/i.test(log.topics[2] ?? '') || !hash.test(log.data ?? '')) {
      throw new Error('A scoped USDC transfer has invalid event data.');
    }
    if ((log.removed !== undefined && log.removed !== false) || (log.transactionHash &&
        log.transactionHash.toLowerCase() !== transactionHash.toLowerCase())) {
      throw new Error('A scoped transfer was removed or belongs to another transaction.');
    }
    logs.push({
      address: log.address, topics: log.topics, data: log.data,
      logIndex: normalizeIndex(log.logIndex), transactionHash,
    });
  }
  if (logs.length > 1000) throw new Error('Use up to 1,000 scoped transfer logs.');
  return { expected, receipts: [{ transactionHash, status: operation.success ? '0x1' : '0x0', logs }] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const [batchPath, receiptPath, ...extra] = process.argv.slice(2);
    if (!batchPath || !receiptPath || extra.length) {
      throw new Error('Usage: node prepare-user-operation.mjs approved-batch.json operation-receipt.json');
    }
    const read = async path => JSON.parse(await readFile(path, 'utf8'));
    const [batch, receipt] = await Promise.all([read(batchPath), read(receiptPath)]);
    process.stdout.write(JSON.stringify(prepareUserOperation(batch, receipt)) + '\n');
  } catch (error) {
    process.stderr.write(error.message + '\n');
    process.exitCode = 1;
  }
}
