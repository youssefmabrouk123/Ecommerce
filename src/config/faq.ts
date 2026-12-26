import { BUILD_HOURS, MIN_AGE } from './shop';

export interface Question {
  q: string;
  a: string;
  /** Shown on the home page too. */
  top?: boolean;
}

export const faq = (cardPayment: boolean): Question[] => [
  {
    q: 'Quelle photo donne le plus beau résultat ?',
    a: 'Un visage bien éclairé, pris de près et de face. À deux, serrez-vous. Les photos de groupe, prises de loin ou à contre-jour, se lisent moins bien. Vous voyez l’aperçu avant d’acheter, alors essayez-en plusieurs.',
    top: true,
  },
  {
    q: 'Devez-vous recevoir ma photo ?',
    a: 'Non. Elle est transformée dans votre navigateur et ne quitte pas votre téléphone. Quand vous montez le tableau, nous enregistrons seulement la place des briques et votre avancement, liés à votre code.',
    top: true,
  },
  {
    q: 'Et si je change d’avis sur la photo ?',
    a: 'Le code sert autant de fois que vous voulez. Démontez avec l’outil fourni, choisissez une autre photo ou un autre thème, et recommencez.',
    top: true,
  },
  {
    q: 'Combien de temps prend le montage ?',
    a: `Comptez ${BUILD_HOURS} seul, moins à plusieurs. Vous n’êtes pas obligé de tout faire d’un coup : l’atelier retient où vous en êtes.`,
    top: true,
  },
  {
    q: 'Faut-il savoir dessiner ou bricoler ?',
    a: 'Non. Il suffit de reconnaître cinq couleurs et de suivre l’écran. L’atelier peut aussi vous lire chaque ligne à voix haute, pour garder les mains libres.',
    top: true,
  },
  {
    q: 'À partir de quel âge ?',
    a: `${MIN_AGE} ans. Les briques sont petites et peuvent être avalées : gardez-les loin des enfants de moins de 3 ans.`,
    top: true,
  },
  {
    q: 'Vais-je manquer de briques ?',
    a: 'Non : l’atelier ne propose que des tableaux réalisables avec votre boîte. Elle contient 3 500 briques pour 2 500 emplacements. Il en restera 1 000, mais une couleur peut être utilisée jusqu’à la dernière, alors ne les perdez pas.',
  },
  {
    q: 'Puis-je mélanger deux coffrets ?',
    a: 'Chaque code ouvre l’atelier dans les couleurs de son coffret. Avec deux coffrets vous montez deux tableaux.',
  },
  {
    q: 'Comment payer ?',
    a: cardPayment
      ? 'En espèces à la livraison, ou en ligne par carte bancaire, e-Dinar ou portefeuille mobile. Le paiement en ligne passe par Konnect : nous ne voyons jamais votre numéro de carte.'
      : 'En espèces, au livreur, quand vous recevez le colis.',
  },
  {
    q: 'Mon code ne marche pas',
    a: 'Vérifiez chaque caractère : le code n’a jamais de zéro, de O, de 1, de I ni de L. Si le problème reste, écrivez-nous avec une photo de la carte.',
  },
  {
    q: 'J’ai changé de téléphone, est-ce que je perds mon avancement ?',
    a: 'Non. Entrez le même code sur le nouvel appareil : l’atelier reprend au même carré.',
  },
  {
    q: 'Les briques sont-elles compatibles avec d’autres marques ?',
    a: 'Oui, elles ont le format courant de 8 mm. Elles ne sont ni fabriquées ni approuvées par le groupe LEGO.',
  },
];
