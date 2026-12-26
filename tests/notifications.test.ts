import { afterEach, expect, it, vi } from 'vitest';
import { orderSchema, placeOrder } from '@/server/orders';
import { freshShop, ORDER } from './base';

freshShop();
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const order = () => placeOrder(orderSchema.parse(ORDER));

it('tells the owner about each order on Telegram, when a bot is set up', async () => {
  const send = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json({ ok: true }));
  vi.stubGlobal('fetch', send);
  await order();
  expect(send).not.toHaveBeenCalled();

  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'bot-1');
  vi.stubEnv('TELEGRAM_CHAT_ID', '42');
  vi.stubEnv('SITE_URL', 'https://boutique.test');
  const { ref } = await order();
  await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
  expect(send.mock.calls[0][0]).toBe('https://api.telegram.org/botbot-1/sendMessage');
  const { chat_id, text } = JSON.parse(String(send.mock.calls[0][1].body));
  expect(chat_id).toBe('42');
  for (const part of [ref, 'Pop', 'Amal Trabelsi', '98 123 456', `https://boutique.test/gestion/commandes/${ref}`]) expect(text).toContain(part);
});

it('never loses an order because a message could not be sent', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'bot-1');
  vi.stubEnv('TELEGRAM_CHAT_ID', '42');
  await expect(order()).resolves.toMatchObject({ payUrl: null });
});
