import { getKit, isKitId, type Kit, type KitId } from '@/engine/kits';
import { createStore } from './store';

const paint = (kit: KitId) => {
  document.documentElement.dataset.kit = kit;
};
const store = createStore<KitId>('kit', 'pop', (v) => (isKitId(v) ? v : null), paint);

/** The kit whose colors paint the site. */
export function useKit(): [Kit, (id: KitId) => void] {
  return [getKit(store.use()), store.set];
}
export const chooseKit = store.set;
