import type { Metadata } from 'next';
import { Door } from '@/components/atelier/Door';
import { resumeWorkshop } from '@/server/codes';
import { currentKit } from '@/server/session';
import { cleanCode } from '@/shared/code';

export const metadata: Metadata = {
  title: 'L’atelier : entrez votre code',
  description: 'Entrez le code trouvé dans votre coffret, choisissez une photo et un thème, puis montez votre tableau pas à pas.',
  alternates: { canonical: '/atelier' },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const { code } = await searchParams;
  const scanned = typeof code === 'string' ? cleanCode(code) : '';
  const known = await currentKit();
  const open = known ? resumeWorkshop(known) : null;
  // a card scanned on a device where another box is open: the card wins
  return <Door open={open && (!scanned || scanned === open.code) ? open : null} scanned={scanned} />;
}
