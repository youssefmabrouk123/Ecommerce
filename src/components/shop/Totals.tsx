import { money } from '@/config/format';
import s from './Totals.module.css';

export function Totals({ subtotal, shipping, total, label }: { subtotal: number; shipping: number; total: number; label: string }) {
  return (
    <dl className={s.totals}>
      <div>
        <dt>{label}</dt>
        <dd>{money(subtotal)}</dd>
      </div>
      <div>
        <dt>Livraison</dt>
        <dd>{shipping ? money(shipping) : 'Offerte'}</dd>
      </div>
      <div className={s.total}>
        <dt>Total</dt>
        <dd className="num">{money(total)}</dd>
      </div>
    </dl>
  );
}
