import { useSyncExternalStore } from 'react';
import { load, save } from './storage';

/** A value shared by every component and kept on this device. */
export interface Store<T> {
  get(): T;
  set(value: T): void;
  use(): T;
}

export function createStore<T>(key: string, initial: T, accept: (stored: unknown) => T | null, onChange?: (value: T) => void): Store<T> {
  let value = initial;
  let ready = false;
  const listeners = new Set<() => void>();
  const read = () => {
    if (!ready && typeof window !== 'undefined') {
      ready = true;
      value = accept(load<unknown>(key)) ?? initial;
    }
    return value;
  };
  const store: Store<T> = {
    get: read,
    set(next) {
      read();
      value = next;
      save(key, next);
      onChange?.(next);
      listeners.forEach((listener) => listener());
    },
    use: () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        read,
        () => initial,
      ),
  };
  return store;
}
