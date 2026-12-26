import type { Metadata } from 'next';
import { Login } from '@/components/admin/Login';
import { Nav } from '@/components/admin/Nav';
import { adminReady, isAdmin } from '@/server/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { default: 'Gestion', template: '%s | Gestion' }, robots: { index: false, follow: false } };

/**
 * Decides what to show, nothing more: every admin page reads its data from
 * /api/admin, and each of those routes checks the session itself.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) return <Login ready={adminReady()} />;
  return (
    <>
      <Nav />
      <main className="wrap">{children}</main>
    </>
  );
}
