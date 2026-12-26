import { describe, expect, it } from 'vitest';
import { money, parsePhone } from '@/config/format';
import { csv } from '@/server/http';
import { adminOrder, findOrder, listOrders, orderSchema, placeOrder, quote, setStatus, updateOrder, viewOrder } from '@/server/orders';
import { getStock, setPrices, setStock } from '@/server/settings';
import { getSummary } from '@/server/summary';
import type { OrderInput } from '@/shared/types';
import { freshShop, ORDER } from './base';

freshShop();
const place = (change: Partial<OrderInput> = {}) => placeOrder(orderSchema.parse({ ...ORDER, ...change }));
const units = (kit: string) => getStock().find((s) => s.kit === kit)!.units;

describe('an order', () => {
  it('uses the prices of the shop, never those of the browser', async () => {
    setPrices({ price: 149_500, shipping: 8_000, freeShippingFrom: 290_000 });
    const sent = { ...ORDER, total: 1, lines: [{ kit: 'pop' as const, quantity: 1, unitPrice: 1 }] };
    const { ref, token } = await placeOrder(orderSchema.parse(sent));
    expect(viewOrder(ref, token)).toMatchObject({ subtotal: 149_500, shipping: 8_000, total: 157_500, status: 'a_confirmer', phone: '98123456' });
    expect(quote([{ kit: 'pop', quantity: 2 }])).toMatchObject({ subtotal: 299_000, shipping: 0, total: 299_000 });
  });

  it('takes boxes off the shelf, and puts them back when it falls through', async () => {
    const { ref } = await place({ lines: [{ kit: 'pop', quantity: 3 }, { kit: 'carthage', quantity: 1 }] });
    expect([units('pop'), units('carthage')]).toEqual([7, 9]);
    setStatus(ref, 'annulee');
    expect([units('pop'), units('carthage')]).toEqual([10, 10]);
    expect(() => setStatus(ref, 'confirmee')).toThrow('pas possible');
  });

  it('can’t sell a box twice', async () => {
    setStock('pop', 1, true);
    await place();
    await expect(place()).rejects.toThrow('épuisé');
    await expect(place({ lines: [{ kit: 'noir-blanc', quantity: 1 }] })).rejects.toThrow('épuisé');
    setStock('pop', 2, true);
    await expect(place({ lines: [{ kit: 'pop', quantity: 3 }] })).rejects.toThrow('Il ne reste que 2');
    // the same kit split over two lines doesn't get around the limit
    await expect(place({ lines: [{ kit: 'pop', quantity: 2 }, { kit: 'pop', quantity: 1 }] })).rejects.toThrow('Il ne reste que 2');
    setStock('pop', 5, false);
    await expect(place()).rejects.toThrow('épuisé');
    expect(units('pop')).toBe(5);
  });

  it('is only shown to someone who has its secret link, or its phone number', async () => {
    const { ref, token } = await place();
    expect(viewOrder(ref, '')).toBeNull();
    expect(viewOrder(ref, `${token}x`)).toBeNull();
    expect(viewOrder(ref, token.slice(0, -1))).toBeNull();
    expect(findOrder(ref, '+216 98 123 456')).toEqual({ ref, token });
    expect(() => findOrder(ref, '20 000 000')).toThrow('Aucune commande');
  });

  it('goes from the shop to the door', async () => {
    const { ref } = await place();
    expect(() => setStatus(ref, 'livree')).toThrow('pas possible');
    updateOrder(ref, { status: 'confirmee' });
    updateOrder(ref, { status: 'expediee', carrier: 'Intigo', tracking: 'INT-1' });
    expect(updateOrder(ref, { status: 'livree' })).toMatchObject({ status: 'livree', paymentStatus: 'payee', carrier: 'Intigo', tracking: 'INT-1' });
    expect(getSummary()).toMatchObject({ revenue: 157_000, sold: 1 });
  });

  it('warns about a phone number that refused a parcel before', async () => {
    const first = await place();
    for (const status of ['confirmee', 'expediee', 'refusee'] as const) setStatus(first.ref, status);
    expect(units('pop')).toBe(10);
    const second = await place({ phone: '0021698123456', name: 'A. Trabelsi' });
    expect(adminOrder(second.ref).refusals).toBe(1);
  });

  it('can be found by number, name or phone', async () => {
    const { ref } = await place();
    await place({ name: 'Karim Ben Ali', phone: '22456789' });
    for (const search of [ref, 'trabel', '98 123']) expect(listOrders({ search }).map((o) => o.ref)).toEqual([ref]);
    expect(listOrders({ status: 'a_confirmer' })).toHaveLength(2);
    expect(listOrders({ search: 'nobody' })).toHaveLength(0);
  });
});

describe('the order form', () => {
  const problem = (change: object) => orderSchema.safeParse({ ...ORDER, ...change }).error?.issues[0]?.path[0];
  it('names the field to correct', () => {
    expect(problem({})).toBeUndefined();
    expect(problem({ name: ' a ' })).toBe('name');
    expect(problem({ phone: '12' })).toBe('phone');
    expect(problem({ email: 'amal@' })).toBe('email');
    expect(problem({ governorate: 'Paris' })).toBe('governorate');
    expect(problem({ address: 'ici' })).toBe('address');
    expect(problem({ lines: [] })).toBe('lines');
    expect(problem({ lines: [{ kit: 'pop', quantity: 0 }] })).toBe('lines');
    expect(problem({ lines: [{ kit: 'pop', quantity: 1.5 }] })).toBe('lines');
  });
  it('reads Tunisian numbers however they are written', () => {
    for (const typed of ['98123456', '98 123 456', '+216 98 123 456', '0021698123456', '216 98.123.456']) expect(parsePhone(typed)).toBe('98123456');
    for (const typed of ['', '9812345', '198123456', '+33 6 12 34 56 78', 'téléphone']) expect(parsePhone(typed)).toBeNull();
  });
});

describe('formats', () => {
  it('shows dinars and millimes', () => {
    expect(money(149_000)).toBe('149\u00a0DT');
    expect(money(8_500)).toBe('8,500\u00a0DT');
    expect(money(1_250_000)).toBe('1\u202f250\u00a0DT');
  });
  it('writes a CSV that can’t run formulas in a spreadsheet', async () => {
    const text = await csv('x.csv', ['Nom', 'Note'], [['=HYPERLINK("http://x")', 'a;b'], ['+216', 3]]).text();
    expect(text).toContain(`"'=HYPERLINK(""http://x"")";"a;b"`);
    expect(text).toContain(`'+216;3`);
  });
});
