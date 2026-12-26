'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/site/Field';
import { api, messageOf } from '@/lib/api';
import s from './Track.module.css';

export function TrackPage() {
  const router = useRouter();
  const [ref, setRef] = useState('');
  const [phone, setPhone] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem('');
    try {
      const found = await api<{ ref: string; token: string }>('/api/orders/find', { body: { ref, phone } });
      router.push(`/commande/${found.ref}?t=${found.token}`);
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  }

  return (
    <section className={`wrap band ${s.page}`}>
      <h1>Où est mon colis ?</h1>
      <form onSubmit={submit}>
        <TextField
          id="ref"
          label="Numéro de commande"
          hint="Six chiffres, affichés à la fin de votre commande."
          inputMode="numeric"
          value={ref}
          onChange={(e) => setRef(e.target.value)}
          required
        />
        <TextField
          id="phone"
          label="Téléphone"
          hint="Celui donné en commandant."
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
        {problem && (
          <p className="error" role="alert">
            {problem}
          </p>
        )}
        <button className="btn" disabled={busy}>
          {busy ? 'Recherche…' : 'Voir ma commande'}
        </button>
      </form>
    </section>
  );
}
