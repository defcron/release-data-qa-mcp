import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { x402Client } from '@x402/core/client';
import { ExactEvmScheme } from '@x402/evm/exact/client';
import { privateKeyToAccount } from 'viem/accounts';

const endpoint = new URL('https://release-data-qa.defcronyke.workers.dev/mcp');
const network = 'eip155:8453';
const buyerAgent = 'ReleaseDataQA-Buyer/1.0';
const baseUsdc = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const merchant = '0x8cdcbcac0453b1e94aff0ddb552d409fea6b7f9f';
const products = new Map([
  ['reconcile_junit', ['junit-import-reconciler', 'reconcile', '20000']],
  ['compare_container_indexes', ['container-image-release-check', 'compare', '30000']],
  ['reconcile_base_usdc', ['stablecoin-payout-reconciler', 'reconcile', '50000']],
  ['compare_tender_notices', ['tender-addendum-tracker', 'compare', '40000']],
  ['compare_musicxml', ['musicxml-roundtrip-check', 'compare', '40000']],
]);

function verifyTerms(required, tool, resource) {
  if (required?.x402Version !== 2 || required.resource?.url !== resource ||
      !Array.isArray(required.accepts) || required.accepts.length !== 1) {
    throw new Error('Expected one x402 V2 quote for the selected tool.');
  }
  const [terms] = required.accepts;
  if (!products.has(tool) || terms?.scheme !== 'exact' || terms.network !== network ||
      terms.asset?.toLowerCase() !== baseUsdc || terms.payTo?.toLowerCase() !== merchant ||
      terms.amount !== products.get(tool)[2] ||
      (terms.extra?.assetTransferMethod !== undefined && terms.extra.assetTransferMethod !== 'eip3009')) {
    throw new Error('Unexpected quote terms. Check price, asset, chain and recipient before continuing.');
  }
  return required;
}

export function verifiedQuote(response, tool) {
  return verifyTerms(response.isError ? response.structuredContent : undefined, tool, 'mcp://tool/' + tool);
}

function decodeHeader(response, name) {
  const value = response.headers.get(name);
  if (!value) return undefined;
  return JSON.parse(Buffer.from(value, 'base64').toString('utf8'));
}

async function buy(mode, tool, args, transport) {
  const quote = await transport.quote(args);
  if (mode === '--quote') {
    const [{ amount, asset, payTo }] = quote.accepts;
    return { tool, network, amount_micros: amount, asset, pay_to: payTo };
  }
  const key = process.env.RELEASE_QA_BUYER_KEY;
  if (!/^0x[0-9a-f]{64}$/i.test(key ?? '')) throw new Error('Set RELEASE_QA_BUYER_KEY locally for --pay.');
  const payment = new x402Client().register(network, new ExactEvmScheme(privateKeyToAccount(key)));
  const signed = await payment.createPaymentPayload(quote);
  let purchased;
  try {
    purchased = await transport.pay(args, signed);
  } catch {
    throw new Error('Paid call outcome is unknown. Check the buyer wallet before retrying.');
  }
  const { result, receipt } = purchased;
  if (receipt?.success !== true || receipt.network !== network ||
      !/^0x[0-9a-f]{64}$/i.test(receipt.transaction ?? '')) {
    throw new Error('No successful settlement proof was returned. Check the buyer wallet before retrying.');
  }
  return { result, receipt };
}

function httpTransport(tool) {
  const [host, action] = products.get(tool);
  const origin = `https://${host}.defcronyke.workers.dev`;
  const resource = `${origin}/v1/${action}`;
  const options = headers => ({
    redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { 'User-Agent': buyerAgent, ...headers },
  });
  const post = (args, headers) => fetch(resource, {
    ...options({ 'Content-Type': 'application/json', ...headers }),
    method: 'POST', body: JSON.stringify(args),
  });
  return {
    async example() {
      const response = await fetch(origin + '/example', options());
      if (!response.ok) throw new Error('The free example was unavailable.');
      return response.json();
    },
    async quote(args) {
      const response = await post(args);
      const required = response.status === 402 ? decodeHeader(response, 'payment-required') : undefined;
      return verifyTerms(required, tool, resource);
    },
    async pay(args, signed) {
      const encoded = Buffer.from(JSON.stringify(signed)).toString('base64');
      const response = await post(args, { 'Payment-Signature': encoded });
      return response.ok ? { result: await response.json(), receipt: decodeHeader(response, 'payment-response') } : {};
    },
  };
}

async function run(mode, tool, file, transport) {
  const sample = file ? undefined : await transport.example();
  if (!file && !sample?.request) throw new Error('The free example was unavailable.');
  if (mode === '--example') return sample;
  const args = file ? JSON.parse(await readFile(file, 'utf8')) : sample.request;
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('Provide a JSON request object.');
  return buy(mode, tool, args, transport);
}

export async function main(cli = process.argv.slice(2)) {
  const useHttp = cli[0] === '--http';
  const [mode, tool, file, ...extra] = useHttp ? cli.slice(1) : cli;
  if (!['--example', '--quote', '--pay'].includes(mode) || !products.has(tool) ||
      extra.length || (file && mode === '--example')) {
    throw new Error('Usage: node buyer.mjs [--http] --example|--quote|--pay TOOL [request.json]');
  }
  if (useHttp) return run(mode, tool, file, httpTransport(tool));
  const client = new Client({ name: 'release-data-qa-buyer-example', version: '1.0.0' });
  const timeout = { timeout: 20000 };
  try {
    const transport = new StreamableHTTPClientTransport(endpoint, {
      requestInit: { redirect: 'error', headers: { 'User-Agent': buyerAgent } },
    });
    await client.connect(transport, timeout);
    return await run(mode, tool, file, {
      async example() {
        const sample = await client.callTool({ name: 'get_example', arguments: { tool } }, undefined, timeout);
        if (sample.isError) throw new Error('The free example was unavailable.');
        return sample.structuredContent;
      },
      async quote(args) {
        return verifiedQuote(await client.callTool({ name: tool, arguments: args }, undefined, timeout), tool);
      },
      async pay(args, signed) {
        const response = await client.callTool({ name: tool, arguments: args, _meta: { 'x402/payment': signed } }, undefined, timeout);
        return response.isError ? {} : {
          result: response.structuredContent, receipt: response._meta?.['x402/payment-response'],
        };
      },
    });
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
