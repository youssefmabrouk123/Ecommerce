import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Create } from '@/components/atelier/Create';
import { resumeWorkshop } from '@/server/codes';
import { currentKit } from '@/server/session';

export const metadata: Metadata = { title: 'Choisir ma photo', robots: { index: false } };

export default async function Page() {
  const code = await currentKit();
  const workshop = code ? resumeWorkshop(code) : null;
  if (!workshop) redirect('/atelier');
  return <Create workshop={workshop} />;
}
