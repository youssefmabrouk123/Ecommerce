import { HomePage } from '@/components/home/HomePage';
import { getShop } from '@/server/settings';

export default function Page() {
  return <HomePage shop={getShop()} />;
}
