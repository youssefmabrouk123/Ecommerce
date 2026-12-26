/** "149 DT", or "8,500 DT" when there are millimes. */
export function money(millimes: number): string {
  const dinars = Math.trunc(millimes / 1000);
  const rest = Math.abs(millimes % 1000);
  const whole = String(dinars).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  return rest ? `${whole},${String(rest).padStart(3, '0')}\u00a0DT` : `${whole}\u00a0DT`;
}

/** Eight digits, or null. Accepts spaces, dots and the +216 prefix. */
export function parsePhone(input: string): string | null {
  const digits = input.replace(/[\s.\-()]/g, '').replace(/^(\+|00)216/, '').replace(/^216(?=\d{8}$)/, '');
  return /^[2-57-9]\d{7}$/.test(digits) ? digits : null;
}
export const showPhone = (digits: string) => digits.replace(/^(\d{2})(\d{3})(\d{3})$/, '$1 $2 $3');

const DAY = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tunis' });
const DAY_TIME = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tunis' });
export const showDay = (iso: string) => DAY.format(new Date(iso));
export const showDayTime = (iso: string) => DAY_TIME.format(new Date(iso));
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('fr-FR')} ${n > 1 ? many : one}`;
