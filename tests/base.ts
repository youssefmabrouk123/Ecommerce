import { beforeEach } from 'vitest';
import { openDatabase, useDatabase } from '@/server/db';
import { setStock } from '@/server/settings';
import type { OrderInput } from '@/shared/types';

/** A fresh shop in memory before each test, with ten boxes of each kit but one. */
export function freshShop() {
  beforeEach(() => {
    useDatabase(openDatabase(':memory:'));
    for (const kit of ['pop', 'sidi-bou', 'carthage'] as const) setStock(kit, 10, true);
    setStock('noir-blanc', 0, true);
  });
}

export const ORDER: OrderInput = {
  lines: [{ kit: 'pop', quantity: 1 }],
  name: 'Amal Trabelsi',
  phone: '98 123 456',
  email: '',
  governorate: 'Sfax',
  city: 'Sakiet Ezzit',
  address: '12 rue des Oliviers, près de la pharmacie',
  note: '',
  payment: 'livraison',
};
