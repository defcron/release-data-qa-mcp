import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { x402Client } from '@x402/core/client';
import { ExactEvmScheme } from '@x402/evm/exact/client';
import { privateKeyToAccount } from 'viem/accounts';

const endpoint = new URL('https://release-data-qa.defcronyke.workers.dev/mcp');
const network = 'eip155:8453';
const baseUsdc = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const merchant = '0x8cdcbcac0453b1e94aff0ddb552d409fea6b7f9f';
const prices = new Map([
  ['reconcile_junit', '20000'],
  ['compare_container_indexes', '30000'],
  ['reconcile_base_usdc', '50000'],
  ['compare_tender_notices', '40000'],
  ['compare_musicxml', '40000'],
]);

export function verifiedQuote(response, tool) {
  const required = response.structuredContent;
  if (!response.isError || required?.x402Version !== 2 ||
      required.resource?.url !== 'mcp://tool/' + tool ||
      !Array.isArray(required.accepts) || required.accepts.length !== 1) {
    throw new Error('Expected one x402 V2 quote for the selected tool.');
  }
  const [terms] = required.accepts;
  if (!prices.has(tool) || terms?.scheme !== 'exact' || terms.network !== network ||
      terms.asset?.toLowerCase() !== baseUsdc || terms.payTo?.toLowerCase() !== merchant ||
      terms.amount !== prices.get(tool) ||
      (terms.extra?.assetTransferMethod !== undefined && terms.extra.assetTransferMethod !== 'eip3009')) {
    throw new Error('Unexpected quote terms. Check price, asset, chain and recipient before continuing.');
  }
  return required;
}

async function main() {
  const [mode, tool, file, ...extra] = process.argv.slice(2);
  if (!['--example', '--quote', '--pay'].includes(mode) || !prices.has(tool) ||
      extra.length || (file && mode === '--example')) {
    throw new Error('Usage: node buyer.mjs --example|--quote|--pay TOOL [request.json]');
  }
  const client = new Client({ name: 'release-data-qa-buyer-example', version: '1.0.0' });
  const timeout = { timeout: 20000 };
  try {
    const transport = new StreamableHTTPClientTransport(endpoint, { requestInit: { redirect: 'error' } });
    await client.connect(transport, timeout);
    const sample = await client.callTool({ name: 'get_example', arguments: { tool } }, undefined, timeout);
    if (sample.isError || !sample.structuredContent?.request) throw new Error('The free example was unavailable.');
    if (mode === '--example') return sample.structuredContent;
    const args = file ? JSON.parse(await readFile(file, 'utf8')) : sample.structuredContent.request;
    if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('Provide a JSON request object.');
    const call = { name: tool, arguments: args };
    const quote = verifiedQuote(await client.callTool(call, undefined, timeout), tool);
    if (mode === '--quote') {
      const [{ amount, asset, payTo }] = quote.accepts;
      return { tool, network, amount_micros: amount, asset, pay_to: payTo };
    }
    const key = process.env.RELEASE_QA_BUYER_KEY;
    if (!/^0x[0-9a-f]{64}$/i.test(key ?? '')) throw new Error('Set RELEASE_QA_BUYER_KEY locally for --pay.');
    const payment = new x402Client().register(network, new ExactEvmScheme(privateKeyToAccount(key)));
    const signed = await payment.createPaymentPayload(quote);
    let response;
    try {
      response = await client.callTool({ ...call, _meta: { 'x402/payment': signed } }, undefined, timeout);
    } catch {
      throw new Error('Paid call outcome is unknown. Check the buyer wallet before retrying.');
    }
    const receipt = response._meta?.['x402/payment-response'];
    if (response.isError || receipt?.success !== true || receipt.network !== network ||
        !/^0x[0-9a-f]{64}$/i.test(receipt.transaction ?? '')) {
      throw new Error('No successful settlement proof was returned. Check the buyer wallet before retrying.');
    }
    return { result: response.structuredContent, receipt };
  } finally {
    await client.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(await main(), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
