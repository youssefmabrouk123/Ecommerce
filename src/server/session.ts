import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { AppError } from './errors';

const KIT_COOKIE = 'atelier';
const ADMIN_COOKIE = 'gestion';
const YEAR = 365 * 24 * 3600;
const ADMIN_SECONDS = 12 * 3600;

let developmentSecret: string | null = null;
function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET is missing or shorter than 32 characters. Run: openssl rand -base64 48');
  }
  return (developmentSecret ??= randomBytes(32).toString('hex'));
}

const signature = (value: string) => createHmac('sha256', secret()).update(value).digest('base64url');
const seal = (value: string) => `${value}.${signature(value)}`;

function open(sealed: string | undefined): string | null {
  const dot = sealed?.lastIndexOf('.') ?? -1;
  if (!sealed || dot < 1) return null;
  const value = sealed.slice(0, dot);
  const given = Buffer.from(sealed.slice(dot + 1));
  const expected = Buffer.from(signature(value));
  return given.length === expected.length && timingSafeEqual(given, expected) ? value : null;
}

const options = (maxAge: number) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: (process.env.SITE_URL ?? '').startsWith('https://'),
  path: '/',
  maxAge,
});

/* ------------------------------------------------------------- kit codes */

export async function rememberKit(code: string) {
  (await cookies()).set(KIT_COOKIE, seal(`kit:${code}`), options(YEAR));
}
export async function currentKit(): Promise<string | null> {
  const value = open((await cookies()).get(KIT_COOKIE)?.value);
  return value?.startsWith('kit:') ? value.slice(4) : null;
}
export async function forgetKit() {
  (await cookies()).delete(KIT_COOKIE);
}

/* ----------------------------------------------------------------- admin */

export const adminReady = () => (process.env.ADMIN_PASSWORD ?? '').length >= 10;

export function isAdminPassword(given: string): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? '';
  if (!adminReady()) return false;
  const salt = 'fsifsa-admin';
  return timingSafeEqual(scryptSync(given, salt, 32), scryptSync(expected, salt, 32));
}

export async function openAdmin() {
  const until = Date.now() + ADMIN_SECONDS * 1000;
  (await cookies()).set(ADMIN_COOKIE, seal(`admin:${until}`), options(ADMIN_SECONDS));
}
export async function closeAdmin() {
  (await cookies()).delete(ADMIN_COOKIE);
}
export async function isAdmin(): Promise<boolean> {
  const value = open((await cookies()).get(ADMIN_COOKIE)?.value);
  return Boolean(value?.startsWith('admin:') && Number(value.slice(6)) > Date.now());
}
export async function requireAdmin() {
  if (!(await isAdmin())) throw new AppError('Reconnectez-vous pour continuer.', 401);
}
