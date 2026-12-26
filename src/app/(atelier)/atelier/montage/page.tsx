import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Build } from '@/components/atelier/Build';
import { resumeWorkshop } from '@/server/codes';
import { currentKit } from '@/server/session';

export const metadata: Metadata = { title: 'Montage', robots: { index: false } };

export default async function Page() {
  const code = await currentKit();
  const workshop = code ? resumeWorkshop(code) : null;
  if (!workshop) redirect('/atelier');
  if (!workshop.project) redirect('/atelier/creer');
  return <Build workshop={workshop} />;
}
