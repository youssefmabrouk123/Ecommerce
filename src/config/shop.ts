/** What the shop sells and promises. Prices are in millimes (1 DT = 1000 millimes). */

export const BRAND = {
  name: 'Fsifsa',
  arabic: 'فسيفسا',
  /** Used in page titles and shared links. */
  pitch: 'Votre photo, en 2 500 briques',
} as const;

/** Starting values. The owner changes them in the admin, under "Réglages". */
export const DEFAULTS = {
  price: 149_000,
  shipping: 8_000,
  freeShippingFrom: 250_000,
} as const;

export const LIMITS = { perOrder: 10 } as const;

/** Working days to change one's mind (Tunisian law 2000-83, article 30). */
export const WITHDRAWAL_DAYS = 10;
/** Working days announced for delivery. Adjust to your courier. */
export const DELIVERY_DAYS = '2 à 4 jours ouvrables';
/** Announced building time, in hours, for one person. */
export const BUILD_HOURS = '5 à 6 heures';
export const MIN_AGE = 14;
/** Side of the finished picture: 50 studs of 8 mm. */
export const SIDE_CM = 40;

/** What the box holds. Must match exactly what is shipped. */
export const BOX = [
  ['3 500 briques', 'cinq couleurs, 700 de chaque, en sachets numérotés de 1 à 5'],
  ['1 plaque', '50 × 50 tenons, d’une seule pièce'],
  ['1 cadre noir', 'avec son crochet'],
  ['1 carte', 'avec votre code pour l’atelier en ligne'],
  ['1 outil', 'pour décoller les briques sans les abîmer'],
] as const;
