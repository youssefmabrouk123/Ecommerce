'use client';

import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/site/Field';
import { useAdmin } from '@/lib/admin';
import { api, messageOf } from '@/lib/api';
import type { Seller, ShopInfo } from '@/shared/types';
import s from './Admin.module.css';

const toDinars = (millimes: number) => String(millimes / 1000).replace('.', ',');
const toMillimes = (dinars: string) => Math.round(Number(dinars.replace(/\s/g, '').replace(',', '.')) * 1000);

const PRICES = [
  ['price', 'Prix du coffret, en dinars', 'Toutes taxes comprises.'],
  ['shipping', 'Livraison, en dinars', ''],
  ['freeShippingFrom', 'Livraison offerte à partir de, en dinars', ''],
] as const;
const SELLER: [keyof Seller, string, string][] = [
  ['legalName', 'Nom ou raison sociale', 'Celui de votre patente.'],
  ['taxId', 'Identifiant fiscal', ''],
  ['registry', 'Numéro au registre national des entreprises (RNE)', ''],
  ['address', 'Adresse', ''],
  ['phone', 'Téléphone', ''],
  ['whatsapp', 'WhatsApp', 'Huit chiffres.'],
  ['email', 'E-mail', ''],
  ['instagram', 'Instagram', 'Le nom du compte, sans @.'],
  ['facebook', 'Page Facebook', 'Le nom qui suit facebook.com/'],
];

export function Settings() {
  const { data, problem } = useAdmin<ShopInfo>('/api/shop');
  if (problem) return <p className={`error ${s.page}`}>{problem}</p>;
  if (!data) return <p className={s.page}>Chargement…</p>;
  return (
    <div className={s.page}>
      <h1>Réglages</h1>
      <div className={s.columns}>
        <Prices shop={data} />
        <Identity seller={data.seller} />
      </div>
    </div>
  );
}

function useSaver() {
  const [state, setState] = useState<'idle' | 'busy' | 'saved'>('idle');
  const [problem, setProblem] = useState('');
  return {
    problem,
    text: state === 'busy' ? 'Enregistrement…' : state === 'saved' ? 'Enregistré' : 'Enregistrer',
    busy: state === 'busy',
    touch: () => setState('idle'),
    async save(body: object) {
      setState('busy');
      setProblem('');
      try {
        await api('/api/admin/settings', { method: 'PUT', body });
        setState('saved');
      } catch (error) {
        setProblem(messageOf(error));
        setState('idle');
      }
    },
  };
}

function Prices({ shop }: { shop: ShopInfo }) {
  const [values, setValues] = useState({
    price: toDinars(shop.price),
    shipping: toDinars(shop.shipping),
    freeShippingFrom: toDinars(shop.freeShippingFrom),
  });
  const saver = useSaver();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void saver.save({
      prices: Object.fromEntries(Object.entries(values).map(([key, value]) => [key, toMillimes(value)])),
    });
  };
  return (
    <form className={s.stack} onSubmit={submit}>
      <h2>Prix</h2>
      {PRICES.map(([key, label, hint]) => (
        <TextField
          key={key}
          id={key}
          label={label}
          hint={hint}
          inputMode="decimal"
          required
          pattern="[0-9\s]+([.,][0-9]{1,3})?"
          value={values[key]}
          onChange={(e) => {
            setValues({ ...values, [key]: e.target.value });
            saver.touch();
          }}
        />
      ))}
      {saver.problem && (
        <p className="error" role="alert">
          {saver.problem}
        </p>
      )}
      <div>
        <button type="submit" className="btn" disabled={saver.busy}>
          {saver.text}
        </button>
      </div>
    </form>
  );
}

function Identity({ seller }: { seller: Seller }) {
  const [values, setValues] = useState(seller);
  const saver = useSaver();
  return (
    <form
      className={s.stack}
      onSubmit={(event) => {
        event.preventDefault();
        void saver.save({ seller: values });
      }}
    >
      <h2>Vendeur</h2>
      <p>Ces informations s’affichent en bas du site, dans les mentions légales et les conditions de vente. La loi les impose.</p>
      {SELLER.map(([key, label, hint]) => (
        <TextField
          key={key}
          id={key}
          label={label}
          hint={hint}
          value={values[key]}
          onChange={(e) => {
            setValues({ ...values, [key]: e.target.value });
            saver.touch();
          }}
        />
      ))}
      {saver.problem && (
        <p className="error" role="alert">
          {saver.problem}
        </p>
      )}
      <div>
        <button type="submit" className="btn" disabled={saver.busy}>
          {saver.text}
        </button>
      </div>
    </form>
  );
}
