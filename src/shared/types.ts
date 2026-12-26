/** Data exchanged between the server and the pages. */
import type { Governorate } from '@/config/governorates';
import type { KitId } from '@/engine/kits';
import type { ThemeId } from '@/engine/mosaic';

export interface Seller {
  legalName: string;
  taxId: string;
  registry: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  facebook: string;
}

export interface ShopInfo {
  price: number;
  shipping: number;
  freeShippingFrom: number;
  /** Units left for each kit; a kit that is off sale is at 0. */
  stock: Record<KitId, number>;
  cardPayment: boolean;
  seller: Seller;
}

export interface CartLine {
  kit: KitId;
  quantity: number;
}

export type PaymentMethod = 'livraison' | 'carte';
export type PaymentStatus = 'a_encaisser' | 'en_attente' | 'payee' | 'echouee' | 'remboursee';
export type OrderStatus =
  | 'attente_paiement'
  | 'a_confirmer'
  | 'confirmee'
  | 'expediee'
  | 'livree'
  | 'refusee'
  | 'annulee';

export interface OrderInput {
  lines: CartLine[];
  name: string;
  phone: string;
  email?: string;
  governorate: Governorate;
  city: string;
  address: string;
  note?: string;
  payment: PaymentMethod;
}

export interface OrderView {
  ref: string;
  createdAt: string;
  status: OrderStatus;
  payment: PaymentMethod;
  paymentStatus: PaymentStatus;
  /** Where to finish a card payment, while the order waits for it. */
  payUrl: string | null;
  lines: (CartLine & { unitPrice: number })[];
  subtotal: number;
  shipping: number;
  total: number;
  name: string;
  phone: string;
  governorate: string;
  city: string;
  address: string;
  carrier: string;
  tracking: string;
}

export interface OrderEvent {
  at: string;
  text: string;
}
export interface AdminOrder extends OrderView {
  token: string;
  email: string;
  note: string;
  adminNote: string;
  events: OrderEvent[];
  /** Earlier parcels refused by the same phone number. */
  refusals: number;
}

export type GuideMode = 'couleur' | 'ligne';
export interface Progress {
  /** Finished sections, 0 to 24. */
  done: number[];
  section: number;
  step: number;
  mode: GuideMode;
  /** Time spent building, in seconds. */
  seconds: number;
}
export interface Project {
  theme: ThemeId;
  grid: string;
  progress: Progress;
  updatedAt: string;
}
export interface Workshop {
  code: string;
  kit: KitId;
  project: Project | null;
}

export type CodeStatus = 'neuf' | 'active' | 'bloque';
export interface CodeRow {
  code: string;
  kit: KitId;
  batch: number;
  status: CodeStatus;
  activatedAt: string | null;
  lastSeenAt: string | null;
  opens: number;
  doneSections: number | null;
}
export interface Batch {
  id: number;
  kit: KitId;
  label: string;
  createdAt: string;
  total: number;
  used: number;
}
export interface AdminSummary {
  counts: Record<OrderStatus, number>;
  /** Paid or to collect, for orders that are neither cancelled nor refused. */
  revenue: number;
  sold: number;
  refusalRate: number | null;
  stock: { kit: KitId; units: number; active: boolean }[];
  codes: { free: Record<KitId, number>; used: number };
  todo: string[];
}

export const NEW_PROGRESS: Progress = { done: [], section: 0, step: 0, mode: 'couleur', seconds: 0 };
