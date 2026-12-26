import type { OrderStatus, PaymentStatus } from './types';

export const STATUS: Record<OrderStatus, string> = {
  attente_paiement: 'En attente de paiement',
  a_confirmer: 'À confirmer',
  confirmee: 'Confirmée',
  expediee: 'Expédiée',
  livree: 'Livrée',
  refusee: 'Refusée',
  annulee: 'Annulée',
};

export const PAYMENT: Record<PaymentStatus, string> = {
  a_encaisser: 'À encaisser à la livraison',
  en_attente: 'Paiement en attente',
  payee: 'Payée',
  echouee: 'Paiement non abouti',
  remboursee: 'Remboursée',
};
