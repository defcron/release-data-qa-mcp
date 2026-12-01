import assert from 'node:assert/strict';
import test from 'node:test';
import { generatePrivateKey } from 'viem/accounts';
import { main } from './buyer.mjs';

const origin = 'https://junit-import-reconciler.defcronyke.workers.dev';
const endpoint = origin + '/v1/reconcile';
const tool = 'reconcile_junit';
const request = { baseline: { example: true } };
const network = 'eip155:8453';
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64');
const quote = (overrides = {}) => ({
  x402Version: 2,
  resource: { url: endpoint },
  accepts: [{
    scheme: 'exact', network, amount: '20000',
    asset: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
    payTo: '0x8cdcbcac0453b1e94aff0ddb552d409fea6b7f9f',
    maxTimeoutSeconds: 60, extra: { name: 'USD Coin', version: '2' }, ...overrides,
  }],
});

test('HTTP rejects altered terms before sending a payment signature', async t => {
  const sent = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['User-Agent'], 'ReleaseDataQA-Buyer/1.0');
    if (url === origin + '/example') return Response.json({ request });
    assert.equal(url, endpoint);
    assert.equal(options.headers['Payment-Signature'], undefined);
    return new Response(null, { status: 402, headers: {
      'Payment-Required': encode(quote({ amount: '21000' })),
    } });
  });
  await assert.rejects(main(['--http', '--pay', tool]), /Unexpected quote terms/);
  assert.equal(sent.mock.callCount(), 2);
});

test('HTTP submits a single signed call and reads the settlement header', async t => {
  const key = process.env.RELEASE_QA_BUYER_KEY;
  process.env.RELEASE_QA_BUYER_KEY = generatePrivateKey();
  t.after(() => {
    if (key === undefined) delete process.env.RELEASE_QA_BUYER_KEY;
    else process.env.RELEASE_QA_BUYER_KEY = key;
  });
  const receipt = { network, success: true, transaction: '0x' + '1'.repeat(64) };
  let signedCalls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['User-Agent'], 'ReleaseDataQA-Buyer/1.0');
    if (url === origin + '/example') return Response.json({ request });
    assert.equal(url, endpoint);
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), request);
    const signature = options.headers['Payment-Signature'];
    if (!signature) return new Response(null, { status: 402, headers: {
      'Payment-Required': encode(quote()),
    } });
    signedCalls++;
    const signed = JSON.parse(Buffer.from(signature, 'base64').toString('utf8'));
    assert.deepEqual(signed.accepted, quote().accepts[0]);
    assert.match(signed.payload.signature, /^0x[0-9a-f]+$/i);
    return Response.json({ matches: true }, { headers: { 'Payment-Response': encode(receipt) } });
  });
  assert.deepEqual(await main(['--http', '--pay', tool]), { result: { matches: true }, receipt });
  assert.equal(signedCalls, 1);
});
