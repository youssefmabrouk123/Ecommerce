'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SelectField, TextArea, TextField } from '@/components/site/Field';
import { money, parsePhone, plural } from '@/config/format';
import { GOVERNORATES } from '@/config/governorates';
import { DELIVERY_DAYS } from '@/config/shop';
import { getKit } from '@/engine/kits';
import { api, ApiError, messageOf } from '@/lib/api';
import { clearCart, countUnits, totals, useCart } from '@/lib/cart-store';
import { load, save } from '@/lib/storage';
import type { PaymentMethod, ShopInfo } from '@/shared/types';
import { Totals } from './Totals';
import s from './Checkout.module.css';

const EMPTY = { name: '', phone: '', email: '', governorate: '', city: '', address: '', note: '' };
type Form = typeof EMPTY;

/** Same checks as the server, so mistakes show up without waiting. */
function check(form: Form): Partial<Form> {
  const errors: Partial<Form> = {};
  if (form.name.trim().length < 3) errors.name = 'Indiquez votre nom et votre prénom.';
  if (!parsePhone(form.phone)) errors.phone = 'Indiquez un numéro tunisien à 8 chiffres.';
  if (form.email && !/^\S+@\S+\.\S{2,}$/.test(form.email.trim())) errors.email = 'Cette adresse e-mail est incomplète.';
  if (!form.governorate) errors.governorate = 'Choisissez votre gouvernorat.';
  if (form.city.trim().length < 2) errors.city = 'Indiquez votre ville ou délégation.';
  if (form.address.trim().length < 6) errors.address = 'Indiquez la rue et un point de repère pour le livreur.';
  return errors;
}

export function CheckoutPage({ shop }: { shop: ShopInfo }) {
  const lines = useCart();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [payment, setPayment] = useState<PaymentMethod>('livraison');
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [failure, setFailure] = useState('');
  const [state, setState] = useState<'edit' | 'sending' | 'done'>('edit');
  const sums = totals(lines, shop);

  useEffect(() => {
    const saved = load<Partial<Form>>('checkout');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser
    if (saved) setForm((f) => ({ ...f, ...saved, note: '' }));
  }, []);

  const set = (key: keyof Form) => (event: { target: { value: string } }) => {
    const next = { ...form, [key]: event.target.value };
    setForm(next);
    if (errors[key]) setErrors({ ...errors, [key]: check(next)[key] });
  };
  const field = (key: keyof Form) => ({ id: key, name: key, value: form[key], onChange: set(key), error: errors[key] });
  const focusFirst = (keys: string[]) => {
    const order = Object.keys(EMPTY).find((key) => keys.includes(key));
    if (order) formRef.current?.querySelector<HTMLElement>(`#${order}`)?.focus();
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = check(form);
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length) return focusFirst(Object.keys(found));
    setState('sending');
    save('checkout', form);
    try {
      const order = await api<{ ref: string; token: string; payUrl: string | null }>('/api/orders', { body: { ...form, lines, payment } });
      setState('done');
      clearCart();
      if (order.payUrl) window.location.assign(order.payUrl);
      else router.push(`/commande/${order.ref}?t=${order.token}`);
    } catch (error) {
      setState('edit');
      const key = error instanceof ApiError ? error.field : undefined;
      if (key && key in EMPTY) {
        setErrors({ [key]: messageOf(error) });
        focusFirst([key]);
      } else setFailure(messageOf(error));
    }
  }

  if (state === 'done') {
    return (
      <section className="wrap band">
        <h1>Commande enregistrée</h1>
        <p>{payment === 'carte' ? 'Nous vous emmenons vers la page de paiement…' : 'Un instant…'}</p>
      </section>
    );
  }
  if (!lines.length) {
    return (
      <section className={`wrap band ${s.empty}`}>
        <h1>Rien à commander</h1>
        <p>Votre panier est vide.</p>
        <Link href="/kit" className="btn">
          Choisir un coffret
        </Link>
      </section>
    );
  }

  return (
    <section className={`wrap ${s.page}`}>
      <h1>Commander</h1>
      <form ref={formRef} onSubmit={submit} noValidate className={s.columns}>
        <div className={s.fields}>
          <fieldset>
            <legend>Vous</legend>
            <TextField label="Nom et prénom" autoComplete="name" {...field('name')} />
            <div className={s.pair}>
              <TextField
                label="Téléphone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                hint="Nous l’utilisons pour confirmer la commande, et le livreur pour vous joindre."
                {...field('phone')}
              />
              <TextField
                label="E-mail (facultatif)"
                type="email"
                inputMode="email"
                autoComplete="email"
                hint="Pour vous joindre si le téléphone ne répond pas."
                {...field('email')}
              />
            </div>
          </fieldset>

          <fieldset>
            <legend>Livraison</legend>
            <div className={s.pair}>
              <SelectField label="Gouvernorat" autoComplete="address-level1" {...field('governorate')}>
                <option value="">Choisir</option>
                {GOVERNORATES.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </SelectField>
              <TextField label="Ville ou délégation" autoComplete="address-level2" {...field('city')} />
            </div>
            <TextField
              label="Adresse"
              autoComplete="street-address"
              hint="Rue, numéro, étage, et un repère : pharmacie, mosquée, école…"
              {...field('address')}
            />
            <TextArea label="Un mot pour nous (facultatif)" rows={2} maxLength={300} {...field('note')} />
          </fieldset>

          <fieldset>
            <legend>Paiement</legend>
            <label className={s.choice} data-on={payment === 'livraison'}>
              <input type="radio" name="payment" checked={payment === 'livraison'} onChange={() => setPayment('livraison')} />
              <span>
                <strong>À la livraison</strong>
                <span>En espèces, quand le livreur vous remet le colis.</span>
              </span>
            </label>
            {shop.cardPayment && (
              <label className={s.choice} data-on={payment === 'carte'}>
                <input type="radio" name="payment" checked={payment === 'carte'} onChange={() => setPayment('carte')} />
                <span>
                  <strong>En ligne</strong>
                  <span>Carte bancaire, e-Dinar ou portefeuille mobile, sur la page sécurisée de Konnect.</span>
                </span>
              </label>
            )}
          </fieldset>
        </div>

        <aside className={s.summary}>
          <h2>Votre commande</h2>
          <ul>
            {lines.map((l) => (
              <li key={l.kit}>
                <span>
                  {l.quantity} × Coffret {getKit(l.kit).name}
                </span>
                <span>{money(l.quantity * shop.price)}</span>
              </li>
            ))}
          </ul>
          <Link href="/panier" className="link small">
            Modifier le panier
          </Link>
          <Totals {...sums} label={plural(countUnits(lines), 'coffret')} />
          {failure && (
            <p className="error" role="alert">
              {failure}
            </p>
          )}
          <button className="btn" disabled={state === 'sending'}>
            {state === 'sending' ? 'Envoi…' : payment === 'carte' ? 'Confirmer et payer' : 'Confirmer la commande'}
          </button>
          <p className="small quiet">
            Livraison en {DELIVERY_DAYS} après confirmation. En commandant, vous acceptez nos{' '}
            <Link href="/conditions">conditions de vente</Link>. Vous avez 10 jours ouvrables pour changer d’avis.
          </p>
        </aside>
      </form>
    </section>
  );
}
