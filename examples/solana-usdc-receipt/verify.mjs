import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rpcUrl = 'https://api.mainnet-beta.solana.com';
export const mint = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const tokenProgram = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const addressPattern = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const signaturePattern = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;
const integerPattern = /^(?:0|[1-9]\d{0,19})$/;
const maxAmount = (1n << 64n) - 1n;

function amount(value) {
  if (typeof value !== 'string' || !integerPattern.test(value) || BigInt(value) > maxAmount) {
    throw new Error('Use an unsigned 64-bit integer string for USDC base units.');
  }
  return BigInt(value);
}

function validateEntry(entry) {
  for (const name of ['source_token_account', 'recipient_token_account', 'recipient_owner']) {
    if (typeof entry?.[name] !== 'string' || !addressPattern.test(entry[name])) {
      throw new Error(`Invalid ${name}.`);
    }
  }
  if (typeof entry.signature !== 'string' || !signaturePattern.test(entry.signature) ||
      entry.source_token_account === entry.recipient_token_account || amount(entry.amount_micros) === 0n) {
    throw new Error('Provide a signature, distinct token accounts and a positive amount.');
  }
  for (const field of ['instruction_index', 'inner_instruction_index']) {
    const index = entry[field];
    if (index !== undefined && (!Number.isSafeInteger(index) || index < 0)) {
      throw new Error(`Invalid ${field}.`);
    }
  }
  if (entry.inner_instruction_index !== undefined && entry.instruction_index === undefined) {
    throw new Error('An inner instruction index requires its parent instruction index.');
  }
}

function verifyInstruction(entry, message, metadata, expected) {
  const outer = entry.instruction_index;
  const inner = entry.inner_instruction_index;
  if (!Array.isArray(message.instructions) || !message.instructions[outer]) {
    throw new Error('The referenced outer instruction is unavailable.');
  }
  let instruction = message.instructions[outer];
  if (inner !== undefined) {
    const groups = Array.isArray(metadata.innerInstructions)
      ? metadata.innerInstructions.filter(group => group.index === outer) : [];
    if (groups.length !== 1 || !Array.isArray(groups[0].instructions) || !groups[0].instructions[inner]) {
      throw new Error('The referenced inner instruction is unavailable.');
    }
    instruction = groups[0].instructions[inner];
  }
  const info = instruction.parsed?.info;
  return instruction.programId === tokenProgram && instruction.parsed?.type === 'transferChecked' &&
    info?.source === entry.source_token_account && info.destination === entry.recipient_token_account &&
    info.mint === mint && info.tokenAmount?.decimals === 6 && amount(info.tokenAmount.amount) === expected;
}

export function verifyBalanceEvidence(entry, transaction) {
  validateEntry(entry);
  const metadata = transaction?.meta;
  const message = transaction?.transaction?.message;
  const keys = message?.accountKeys;
  if (!Number.isSafeInteger(transaction?.slot) || transaction.slot <= 0 ||
      transaction.transaction?.signatures?.[0] !== entry.signature ||
      metadata?.err !== null || !Array.isArray(keys) ||
      !Array.isArray(metadata.preTokenBalances) || !Array.isArray(metadata.postTokenBalances)) {
    throw new Error('Expected the successful transaction and its pre/post token balance metadata.');
  }
  function findBalance(balances, index) {
    const matches = balances.filter(balance => balance.accountIndex === index);
    if (matches.length !== 1 || matches[0].mint !== mint || !addressPattern.test(matches[0].owner ?? '') ||
        matches[0].uiTokenAmount?.decimals !== 6) {
      throw new Error('Expected one native USDC balance for each account before and after the transaction.');
    }
    return { owner: matches[0].owner, value: amount(matches[0].uiTokenAmount.amount) };
  }
  function balanceDelta(account) {
    const indexes = keys.flatMap((key, index) => key?.pubkey === account ? [index] : []);
    if (indexes.length !== 1) throw new Error('Expected one matching token account in the transaction.');
    const before = findBalance(metadata.preTokenBalances, indexes[0]);
    const after = findBalance(metadata.postTokenBalances, indexes[0]);
    if (before.owner !== after.owner) throw new Error('Token account ownership changed in this transaction.');
    return { owner: after.owner, delta: after.value - before.value };
  }
  const source = balanceDelta(entry.source_token_account);
  const recipient = balanceDelta(entry.recipient_token_account);
  const expected = amount(entry.amount_micros);
  const balanceMatches = source.delta === -expected && recipient.delta === expected && recipient.owner === entry.recipient_owner;
  const hasInstruction = entry.instruction_index !== undefined;
  const instructionMatches = hasInstruction ? verifyInstruction(entry, message, metadata, expected) : null;
  return {
    matches: balanceMatches && instructionMatches !== false,
    network: 'solana-mainnet', mint, signature: entry.signature, slot: transaction.slot,
    source_token_account: entry.source_token_account, recipient_token_account: entry.recipient_token_account,
    recipient_owner: recipient.owner, expected_amount_micros: entry.amount_micros,
    source_delta_micros: source.delta.toString(), recipient_delta_micros: recipient.delta.toString(),
    evidence: hasInstruction ? 'indexed_transfer_and_net_token_balances' : 'net_token_balance_changes',
    ...(hasInstruction ? {
      balance_matches: balanceMatches, instruction_matches: instructionMatches,
      instruction_index: entry.instruction_index,
      ...(entry.inner_instruction_index === undefined ? {} : { inner_instruction_index: entry.inner_instruction_index }),
    } : {}),
  };
}

function readTransaction(body) {
  if (body?.jsonrpc === '2.0') {
    if (body.error || !body.result) throw new Error('Transaction data is unavailable.');
    return body.result;
  }
  return body;
}

async function fetchFinalizedTransaction(signature) {
  const response = await fetch(rpcUrl, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTransaction', params: [
      signature, { encoding: 'jsonParsed', commitment: 'finalized', maxSupportedTransactionVersion: 1 },
    ] }),
  });
  if (!response.ok) throw new Error(`Solana RPC returned HTTP ${response.status}.`);
  const body = await response.json();
  if (body?.jsonrpc !== '2.0' || body.id !== 1) throw new Error('Invalid JSON-RPC response.');
  return readTransaction(body);
}

async function main() {
  const [file, option, receiptFile, ...extra] = process.argv.slice(2);
  if (!file || (option !== undefined && (option !== '--receipt' || !receiptFile)) || extra.length) {
    throw new Error(`Usage: node ${fileURLToPath(import.meta.url)} payout.json [--receipt transaction.json]`);
  }
  const entry = JSON.parse(await readFile(file, 'utf8'));
  validateEntry(entry);
  const transaction = receiptFile
    ? readTransaction(JSON.parse(await readFile(receiptFile, 'utf8')))
    : await fetchFinalizedTransaction(entry.signature);
  const result = {
    ...verifyBalanceEvidence(entry, transaction),
    evidence_source: receiptFile ? 'local_receipt_finality_unverified' : 'finalized_mainnet_rpc',
  };
  console.log(JSON.stringify(result, null, 2));
  if (!result.matches) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { await main(); }
  catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
