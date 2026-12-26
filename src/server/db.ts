import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { KITS } from '@/engine/kits';

/** Each entry runs once, in order. Never edit an entry that is already in production: add one. */
const MIGRATIONS = [
  `
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

  CREATE TABLE kits (
    id     TEXT PRIMARY KEY,
    stock  INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE orders (
    id             INTEGER PRIMARY KEY,
    ref            TEXT NOT NULL UNIQUE,
    token          TEXT NOT NULL,
    created_at     TEXT NOT NULL,
    status         TEXT NOT NULL,
    payment        TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    payment_ref    TEXT,
    payment_url    TEXT NOT NULL DEFAULT '',
    name           TEXT NOT NULL,
    phone          TEXT NOT NULL,
    email          TEXT NOT NULL DEFAULT '',
    governorate    TEXT NOT NULL,
    city           TEXT NOT NULL,
    address        TEXT NOT NULL,
    note           TEXT NOT NULL DEFAULT '',
    subtotal       INTEGER NOT NULL,
    shipping       INTEGER NOT NULL,
    total          INTEGER NOT NULL,
    carrier        TEXT NOT NULL DEFAULT '',
    tracking       TEXT NOT NULL DEFAULT '',
    admin_note     TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX orders_status ON orders (status, id);
  CREATE INDEX orders_phone ON orders (phone);
  CREATE UNIQUE INDEX orders_payment_ref ON orders (payment_ref) WHERE payment_ref IS NOT NULL;

  CREATE TABLE order_lines (
    order_id   INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    kit        TEXT NOT NULL REFERENCES kits (id),
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    unit_price INTEGER NOT NULL,
    PRIMARY KEY (order_id, kit)
  );
  CREATE TABLE order_events (
    id       INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    at       TEXT NOT NULL,
    text     TEXT NOT NULL
  );
  CREATE INDEX order_events_order ON order_events (order_id, id);

  CREATE TABLE batches (
    id         INTEGER PRIMARY KEY,
    kit        TEXT NOT NULL REFERENCES kits (id),
    label      TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE TABLE codes (
    code         TEXT PRIMARY KEY,
    batch_id     INTEGER NOT NULL REFERENCES batches (id),
    status       TEXT NOT NULL DEFAULT 'neuf',
    activated_at TEXT,
    last_seen_at TEXT,
    opens        INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX codes_batch ON codes (batch_id);

  CREATE TABLE projects (
    code       TEXT PRIMARY KEY REFERENCES codes (code),
    theme      TEXT NOT NULL,
    grid       TEXT NOT NULL,
    progress   TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  `,
];

export type Db = Database.Database;

export function openDatabase(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  const version = db.pragma('user_version', { simple: true }) as number;
  for (let v = version; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v]);
      db.pragma(`user_version = ${v + 1}`);
    })();
  }
  // a new shop opens empty; development starts with a few boxes to play with
  const stock = process.env.NODE_ENV === 'production' ? 0 : 25;
  const add = db.prepare('INSERT OR IGNORE INTO kits (id, stock) VALUES (?, ?)');
  for (const kit of KITS) add.run(kit.id, stock);
  return db;
}

const store = globalThis as unknown as { shopDatabase?: Db };

export function database(): Db {
  store.shopDatabase ??= openDatabase(process.env.DATABASE_PATH ?? './data/fsifsa.db');
  return store.shopDatabase;
}

/** Tests plug their own database in. */
export function useDatabase(db: Db) {
  store.shopDatabase = db;
}

export const now = () => new Date().toISOString();
