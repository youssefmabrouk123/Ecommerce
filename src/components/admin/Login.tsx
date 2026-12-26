'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Mark } from '@/components/site/Logo';
import { api, messageOf } from '@/lib/api';
import { TextField } from '@/components/site/Field';
import s from './Admin.module.css';

export function Login({ ready }: { ready: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem('');
    try {
      await api('/api/admin/login', { body: { password } });
      router.refresh();
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  };
  return (
    <main className={s.login}>
      <form onSubmit={submit}>
        <Mark size={56} />
        <h1>Gestion</h1>
        {ready ? (
          <>
            <TextField
              id="password"
              label="Mot de passe"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={problem}
              required
            />
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Connexion…' : 'Se connecter'}
            </button>
          </>
        ) : (
          <p className="notice">
            Aucun mot de passe n’est défini. Ajoutez la variable ADMIN_PASSWORD (10 caractères ou plus) sur le serveur, puis redémarrez le site.
          </p>
        )}
      </form>
    </main>
  );
}
