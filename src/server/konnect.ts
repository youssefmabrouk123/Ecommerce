/**
 * Card, e-Dinar and wallet payments through Konnect (konnect.network).
 * API reference: https://api.konnect.network/api/v2/konnect-gateway
 *
 * The webhook isn't signed, so a payment only counts once we have asked Konnect
 * for its state ourselves and checked the amount.
 */
import { BRAND } from '@/config/shop';
import { AppError } from './errors';

const config = () => ({
  key: process.env.KONNECT_API_KEY ?? '',
  wallet: process.env.KONNECT_WALLET_ID ?? '',
  base: (process.env.KONNECT_API_URL ?? 'https://api.konnect.network/api/v2').replace(/\/$/, ''),
});

export const siteUrl = () => (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const cardPaymentReady = () => Boolean(config().key && config().wallet);

/** Minutes the customer has to pay before the order is dropped. */
export const PAYMENT_MINUTES = 30;

async function call(path: string, init: RequestInit = {}): Promise<unknown> {
  const { key, base } = config();
  let response: Response;
  try {
    response = await fetch(base + path, {
      ...init,
      headers: { 'x-api-key': key, 'content-type': 'application/json', accept: 'application/json' },
      signal: AbortSignal.timeout(15_000),
      cache: 'no-store',
    });
  } catch (error) {
    console.error('Konnect unreachable', error);
    throw new AppError('Le paiement par carte ne répond pas. Réessayez, ou choisissez le paiement à la livraison.', 502);
  }
  if (!response.ok) {
    console.error('Konnect refused', response.status, await response.text().catch(() => ''));
    throw new AppError('Le paiement par carte est indisponible. Choisissez le paiement à la livraison.', 502);
  }
  return response.json();
}

export interface PaymentRequest {
  orderRef: string;
  token: string;
  amount: number;
  name: string;
  phone: string;
  email: string;
}

export async function startPayment(order: PaymentRequest): Promise<{ url: string; paymentRef: string }> {
  const back = `${siteUrl()}/commande/${order.orderRef}?t=${order.token}`;
  const [firstName, ...rest] = order.name.split(' ');
  const answer = (await call('/payments/init-payment', {
    method: 'POST',
    body: JSON.stringify({
      receiverWalletId: config().wallet,
      token: 'TND',
      amount: order.amount,
      type: 'immediate',
      description: `${BRAND.name}, commande ${order.orderRef}`,
      acceptedPaymentMethods: ['wallet', 'bank_card', 'e-DINAR'],
      lifespan: PAYMENT_MINUTES,
      checkoutForm: false,
      addPaymentFeesToAmount: false,
      firstName,
      lastName: rest.join(' ') || firstName,
      phoneNumber: order.phone,
      ...(order.email ? { email: order.email } : {}),
      orderId: order.orderRef,
      webhook: `${siteUrl()}/api/payments/konnect`,
      silentWebhook: true,
      successUrl: back,
      failUrl: back,
      theme: 'light',
    }),
  })) as { payUrl?: string; paymentRef?: string };
  if (!answer.payUrl || !answer.paymentRef) {
    console.error('Unexpected Konnect answer', answer);
    throw new AppError('Le paiement par carte est indisponible. Choisissez le paiement à la livraison.', 502);
  }
  return { url: answer.payUrl, paymentRef: answer.paymentRef };
}

export interface PaymentState {
  paid: boolean;
  amount: number;
  orderRef: string;
}

export async function readPayment(paymentRef: string): Promise<PaymentState> {
  if (!/^[\w-]{6,64}$/.test(paymentRef)) throw new AppError('Référence de paiement invalide.', 400);
  const answer = (await call(`/payments/${paymentRef}`)) as {
    payment?: { status?: string; amount?: number; token?: string; orderId?: string; receiverWallet?: { id?: string } };
  };
  const payment = answer.payment ?? {};
  const wallet = payment.receiverWallet?.id;
  return {
    paid: payment.status === 'completed' && payment.token === 'TND' && (!wallet || wallet === config().wallet),
    amount: payment.amount ?? 0,
    orderRef: payment.orderId ?? '',
  };
}
