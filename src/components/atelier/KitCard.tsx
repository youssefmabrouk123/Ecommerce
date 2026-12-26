import { Mark } from '@/components/site/Logo';
import { BRAND } from '@/config/shop';
import { getKit, type KitId } from '@/engine/kits';
import type { Qr } from '@/lib/qr';
import { showCode } from '@/shared/code';
import s from './KitCard.module.css';

/**
 * The card slipped into each box, at business card size. Printed from the admin,
 * and shown in the workshop so people know what to look for.
 */
export function KitCard({ kit, code, address, qr }: { kit: KitId; code: string; address: string; qr: Qr }) {
  return (
    <div className={s.card} data-kit={kit}>
      <div className={s.brand}>
        <Mark size={30} />
        <strong>{BRAND.name}</strong>
      </div>
      <p className={s.text}>
        Scannez, ou entrez ce code sur <b>{address}</b>
      </p>
      <p className={`num ${s.code}`}>{showCode(code)}</p>
      <svg className={s.qr} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" aria-hidden>
        <path d={qr.path} />
      </svg>
      <span className={s.colors} aria-hidden>
        {getKit(kit).colors.map((c) => (
          <i key={c.hex} style={{ background: c.hex }} />
        ))}
      </span>
    </div>
  );
}
