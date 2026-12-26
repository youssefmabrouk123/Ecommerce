import { money, showPhone } from '@/config/format';
import { getKit } from '@/engine/kits';
import { siteUrl } from './konnect';

/**
 * Tells the owner about a new order on Telegram, when a bot is configured.
 * Never blocks or fails the order.
 */
export function notify(ref: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  void (async () => {
    const { adminOrder } = await import('./orders');
    const order = adminOrder(ref);
    const lines = order.lines.map((l) => `${l.quantity} × ${getKit(l.kit).name}`).join(', ');
    const text = [
      `Commande ${order.ref} : ${lines}`,
      `${money(order.total)}, ${order.payment === 'carte' ? 'payée par carte' : 'à encaisser à la livraison'}`,
      `${order.name}, ${showPhone(order.phone)}, ${order.city} (${order.governorate})`,
      `${siteUrl()}/gestion/commandes/${order.ref}`,
    ].join('\n');
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(10_000),
    });
  })().catch((error) => console.error('Telegram message not sent', error));
}
