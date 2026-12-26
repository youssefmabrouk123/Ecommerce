/** Small pieces of state kept on this device. The site works without them. */
export function load<T>(key: string): T | null {
  try {
    const text = localStorage.getItem(`fsifsa:${key}`);
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
}
export function save(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(`fsifsa:${key}`);
    else localStorage.setItem(`fsifsa:${key}`, JSON.stringify(value));
  } catch {
    // private browsing or full storage: nothing to do
  }
}
