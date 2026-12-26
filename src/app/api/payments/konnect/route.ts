import { route } from '@/server/http';
import { settlePayment } from '@/server/orders';
import { limit, visitor } from '@/server/ratelimit';

/** Konnect calls this address when a payment changes: ?payment_ref=… */
export const GET = route(async (request: Request) => {
  limit(`konnect:${visitor(request)}`, 300, 60);
  const paymentRef = new URL(request.url).searchParams.get('payment_ref');
  if (paymentRef) await settlePayment(paymentRef);
  return Response.json({ received: true });
});
