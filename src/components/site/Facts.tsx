import { money } from '@/config/format';
import { DELIVERY_DAYS, WITHDRAWAL_DAYS } from '@/config/shop';
import type { ShopInfo } from '@/shared/types';
import s from './Facts.module.css';

/** The three things people check before ordering online here. */
export function Facts({ shop }: { shop: ShopInfo }) {
  const facts = [
    [
      'Payez en recevant le colis',
      shop.cardPayment
        ? 'En espèces au livreur. Vous pouvez aussi régler en ligne, par carte bancaire ou e-Dinar.'
        : 'En espèces, au livreur. Rien à payer en ligne.',
    ],
    [
      'Livré dans les 24 gouvernorats',
      `En ${DELIVERY_DAYS}, pour ${money(shop.shipping)}. Livraison offerte dès ${money(shop.freeShippingFrom)} d’achat.`,
    ],
    [
      `${WITHDRAWAL_DAYS} jours ouvrables pour changer d’avis`,
      'Renvoyez le kit non monté : nous vous remboursons son prix. Colis abîmé ou erreur de notre part : le retour est à notre charge.',
    ],
  ];
  return (
    <section className={s.band} aria-label="Paiement, livraison et retours">
      <ul className={`wrap ${s.list}`}>
        {facts.map(([title, text]) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
