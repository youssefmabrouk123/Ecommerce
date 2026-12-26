'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, messageOf } from './api';

/** Reads admin data. When the session has expired, the login form comes back. */
export function useAdmin<T>(path: string): { data: T | null; problem: string; reload: () => void } {
  const [data, setData] = useState<T | null>(null);
  const [problem, setProblem] = useState('');
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let current = true;
    api<T>(path)
      .then((next) => {
        if (!current) return;
        setData(next);
        setProblem('');
      })
      .catch((error) => {
        if (!current) return;
        if (error instanceof ApiError && error.status === 401) window.location.reload();
        else setProblem(messageOf(error));
      });
    return () => {
      current = false;
    };
  }, [path, turn]);
  return { data, problem, reload: useCallback(() => setTurn((n) => n + 1), []) };
}
