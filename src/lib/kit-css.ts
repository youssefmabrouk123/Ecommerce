import { KITS } from '@/engine/kits';
import { inkOn } from '@/engine/render';

/**
 * The whole site is painted with the five bricks of the chosen kit:
 * --c1 (darkest) to --c5 (lightest), and --on1 to --on5 for text on each of them.
 */
export const kitCss = KITS.map((kit, i) => {
  const vars = kit.colors
    .map((c, k) => `--c${k + 1}:${c.hex};--on${k + 1}:${inkOn(c.hex, kit)}`)
    .join(';');
  return `${i === 0 ? ':root,' : ''}[data-kit='${kit.id}']{${vars}}`;
}).join('\n');

/** Runs before the first paint, so a returning visitor doesn't see the colors change. */
export const KIT_SCRIPT = `try{var k=JSON.parse(localStorage.getItem('fsifsa:kit'));if(k)document.documentElement.dataset.kit=k}catch(e){}`;
