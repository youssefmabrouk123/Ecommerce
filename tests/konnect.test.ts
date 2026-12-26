import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { database } from '@/server/db';
import { adminOrder, dropUnpaid, orderSchema, payOnDelivery, placeOrder, refreshPayment, settlePayment, setStatus } from '@/server/orders';
import { getShop, getStock } from '@/server/settings';
import { freshShop, ORDER } from './base';

/** Plays the part of api.konnect.network, with the answers shown in its documentation. */
let server: Server;
let down = false;
let requests: { key?: string; body: Record<string, unknown> }[] = [];
const payments = new Map<string, Record<string, unknown>>();

beforeAll(async () => {
  server = createServer((request, response) => {
    let text = '';
    request.on('data', (part) => (text += part));
    request.on('end', () => {
      const answer = (status: number, body: unknown) => {
        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(JSON.stringify(body));
      };
      if (down) return answer(500, { errors: ['down'] });
      if (request.method === 'POST' && request.url === '/api/v2/payments/init-payment') {
        const body = JSON.parse(text) as Record<string, unknown>;
        requests.push({ key: request.headers['x-api-key'] as string, body });
        const paymentRef = `pay_${1000 + payments.size}`;
        payments.set(paymentRef, { status: 'pending', amount: body.amount, token: 'TND', orderId: body.orderId, receiverWallet: { id: 'wallet-1' } });
        return answer(200, { payUrl: `https://gateway.konnect.network/pay?payment_ref=${paymentRef}`, paymentRef });
      }
      const payment = payments.get(request.url!.split('/').pop()!);
      return payment ? answer(200, { payment }) : answer(404, { errors: ['not found'] });
    });
  }).listen(0, '127.0.0.1');
  await new Promise((ready) => server.once('listening', ready));
  process.env.KONNECT_API_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v2`;
  process.env.KONNECT_API_KEY = 'key-1';
  process.env.KONNECT_WALLET_ID = 'wallet-1';
  process.env.SITE_URL = 'https://boutique.test';
});
afterAll(() => {
  server.close();
  for (const name of ['KONNECT_API_URL', 'KONNECT_API_KEY', 'KONNECT_WALLET_ID', 'SITE_URL']) delete process.env[name];
});
beforeEach(() => {
  down = false;
  requests = [];
  payments.clear();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
freshShop();

const pay = () => placeOrder(orderSchema.parse({ ...ORDER, payment: 'carte', email: 'amal@example.com' }));
const popLeft = () => getStock().find((s) => s.kit === 'pop')!.units;

describe('card payment', () => {
  it('sends the amount of the order, in millimes, and comes back to its page', async () => {
    const { ref, token, payUrl } = await pay();
    expect(payUrl).toContain('gateway.konnect.network');
    expect(requests).toHaveLength(1);
    expect(requests[0].key).toBe('key-1');
    expect(requests[0].body).toMatchObject({
      receiverWalletId: 'wallet-1',
      token: 'TND',
      amount: 157_000,
      orderId: ref,
      webhook: 'https://boutique.test/api/payments/konnect',
      successUrl: `https://boutique.test/commande/${ref}?t=${token}`,
    });
    // the same payment page stays reachable until it is paid
    expect(adminOrder(ref)).toMatchObject({ status: 'attente_paiement', paymentStatus: 'en_attente', payUrl });
    expect(popLeft()).toBe(9);
  });

  it('counts only once Konnect itself says it is complete, for the right amount', async () => {
    const { ref } = await pay();
    const [paymentRef] = [...payments.keys()];
    await settlePayment(paymentRef); // a webhook sent by anyone
    expect(adminOrder(ref).paymentStatus).toBe('en_attente');

    payments.get(paymentRef)!.status = 'completed';
    payments.get(paymentRef)!.amount = 1000;
    await settlePayment(paymentRef);
    expect(adminOrder(ref)).toMatchObject({ paymentStatus: 'en_attente', status: 'attente_paiement' });

    payments.get(paymentRef)!.amount = 157_000;
    payments.get(paymentRef)!.receiverWallet = { id: 'someone-else' };
    await settlePayment(paymentRef);
    expect(adminOrder(ref).paymentStatus).toBe('en_attente');

    payments.get(paymentRef)!.receiverWallet = { id: 'wallet-1' };
    await Promise.all([settlePayment(paymentRef), settlePayment(paymentRef), refreshPayment(ref)]);
    const order = adminOrder(ref);
    expect(order).toMatchObject({ paymentStatus: 'payee', status: 'confirmee', payUrl: null });
    expect(order.events.filter((e) => e.text === 'Paiement par carte reçu')).toHaveLength(1);
    expect(popLeft()).toBe(9);
  });

  it('ignores references it doesn’t know', async () => {
    await expect(settlePayment('pay_unknown')).resolves.toBeUndefined();
  });

  it('gives the box back when Konnect can’t be reached', async () => {
    down = true;
    await expect(pay()).rejects.toThrow('paiement à la livraison');
    expect(popLeft()).toBe(10);
  });

  it('can be replaced by cash on delivery', async () => {
    const { ref, token } = await pay();
    expect(payOnDelivery(ref, token)).toMatchObject({ payment: 'livraison', paymentStatus: 'a_encaisser', status: 'a_confirmer' });
    expect(() => payOnDelivery(ref, token)).toThrow('n’attend plus');
  });

  it('is dropped after the deadline, unless it was paid in the meantime', async () => {
    const paid = await pay();
    const forgotten = await pay();
    const late = new Date(Date.now() - 3 * 3600_000).toISOString();
    database().prepare('UPDATE orders SET created_at = ?').run(late);
    payments.get([...payments.keys()][0])!.status = 'completed';

    down = true; // no answer: nothing is cancelled on a doubt
    await dropUnpaid();
    expect(adminOrder(forgotten.ref).status).toBe('attente_paiement');

    down = false;
    await dropUnpaid();
    expect(adminOrder(paid.ref)).toMatchObject({ status: 'confirmee', paymentStatus: 'payee' });
    expect(adminOrder(forgotten.ref)).toMatchObject({ status: 'annulee', paymentStatus: 'echouee' });
    expect(popLeft()).toBe(9);
  });

  it('reopens an order paid after it was cancelled', async () => {
    const { ref } = await pay();
    setStatus(ref, 'annulee');
    expect(popLeft()).toBe(10);
    const [paymentRef] = [...payments.keys()];
    payments.get(paymentRef)!.status = 'completed';
    await settlePayment(paymentRef);
    expect(adminOrder(ref)).toMatchObject({ status: 'confirmee', paymentStatus: 'payee' });
    expect(popLeft()).toBe(9);
  });

  it('is offered only when the keys are set', () => {
    expect(getShop().cardPayment).toBe(true);
    vi.stubEnv('KONNECT_API_KEY', '');
    expect(getShop().cardPayment).toBe(false);
    vi.unstubAllEnvs();
  });
});
