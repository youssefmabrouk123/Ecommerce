import Link from 'next/link';
import type { ReactNode } from 'react';
import { faq } from '@/config/faq';
import { money, showPhone } from '@/config/format';
import { BRAND, DELIVERY_DAYS, MIN_AGE, WITHDRAWAL_DAYS } from '@/config/shop';
import type { Seller, ShopInfo } from '@/shared/types';
import { Faq } from './Faq';
import { Prose } from './Prose';

const MISSING = 'Information à venir';

function contact(seller: Seller): ReactNode {
  const ways = [
    seller.phone && `au ${showPhone(seller.phone.replace(/\D/g, ''))}`,
    seller.whatsapp && `sur WhatsApp au ${showPhone(seller.whatsapp.replace(/\D/g, ''))}`,
    seller.email && `à ${seller.email}`,
  ].filter(Boolean);
  return ways.length ? ways.join(', ou ') : 'aux coordonnées indiquées dans les mentions légales';
}

export function HelpPage({ shop }: { shop: ShopInfo }) {
  return (
    <Prose
      title="Questions fréquentes"
      intro={
        <>
          Une autre question ? Écrivez-nous {contact(shop.seller)}. Pour un colis en cours, passez par{' '}
          <Link href="/suivi">le suivi de commande</Link>.
        </>
      }
    >
      <Faq items={faq(shop.cardPayment)} />
    </Prose>
  );
}

export function TermsPage({ shop }: { shop: ShopInfo }) {
  const { seller } = shop;
  return (
    <Prose title="Conditions de vente" intro="Ce à quoi nous nous engageons, et ce que nous attendons de vous, quand vous commandez ici.">
      <h2>Le vendeur</h2>
      <p>
        {BRAND.name} est exploité par {seller.legalName || MISSING}, {seller.address || MISSING}, identifiant fiscal {seller.taxId || MISSING}. Vous
        pouvez nous joindre {contact(seller)}.
      </p>
      <h2>Les produits et leur prix</h2>
      <p>
        Nous vendons des kits de briques à monter. Leur contenu est décrit sur la <Link href="/kit">page du kit</Link>. Les images de synthèse
        montrent le produit fidèlement, mais les teintes peuvent varier un peu selon l’écran.
      </p>
      <p>
        Les prix sont en dinars tunisiens, toutes taxes comprises. Le coffret coûte {money(shop.price)}. La livraison coûte{' '}
        {money(shop.shipping)}, et elle est offerte dès {money(shop.freeShippingFrom)} d’achat. Le prix appliqué est celui affiché au moment où
        vous confirmez la commande ; il est valable tant qu’il est affiché et dans la limite du stock.
      </p>
      <h2>La commande</h2>
      <ol>
        <li>Vous choisissez un ou plusieurs coffrets et les mettez au panier.</li>
        <li>Vous donnez vos coordonnées et choisissez le moyen de paiement.</li>
        <li>Vous relisez le récapitulatif, que vous pouvez corriger, puis vous confirmez.</li>
        <li>Une page de suivi s’affiche avec le numéro et le détail de la commande. Conservez-la.</li>
        <li>Nous vous contactons pour confirmer l’adresse avant l’envoi. Sans réponse de votre part, la commande peut être annulée.</li>
      </ol>
      <h2>Le paiement</h2>
      <p>
        {shop.cardPayment
          ? 'Vous payez en espèces à la livraison, ou en ligne par carte bancaire, e-Dinar ou portefeuille mobile. Le paiement en ligne est traité par Konnect ; vos données bancaires ne passent pas par notre site.'
          : 'Vous payez en espèces, au livreur, à la réception du colis.'}{' '}
        Une facture vous est remise avec le colis.
      </p>
      <h2>La livraison</h2>
      <p>
        Nous livrons dans les 24 gouvernorats, en {DELIVERY_DAYS} après confirmation. Vérifiez l’état du colis devant le livreur et signalez-lui
        tout dommage. Si le colis n’arrive pas dans les temps, vous pouvez le refuser ou le renvoyer et être remboursé.
      </p>
      <h2 id="retours">Retours et remboursements</h2>
      <p>
        <strong>Vous changez d’avis.</strong> Vous avez {WITHDRAWAL_DAYS} jours ouvrables à partir de la réception pour nous le dire, sans avoir à
        vous justifier. Renvoyez le kit complet, non monté, dans sa boîte. Nous vous remboursons dans les {WITHDRAWAL_DAYS} jours ouvrables qui
        suivent le retour. Les frais de renvoi sont à votre charge.
      </p>
      <p>
        <strong>Le produit n’est pas conforme, est abîmé ou arrive en retard.</strong> Prévenez-nous dans les {WITHDRAWAL_DAYS} jours ouvrables qui
        suivent la réception. Nous remplaçons le kit ou nous vous remboursons, frais de retour compris, dans les {WITHDRAWAL_DAYS} jours ouvrables
        qui suivent le renvoi.
      </p>
      <p>Pour un retour, contactez-nous {contact(seller)}, avec votre numéro de commande.</p>
      <h2>Le code de l’atelier</h2>
      <p>
        Chaque coffret contient un code. Il ouvre l’atelier en ligne dans les couleurs du coffret, autant de fois que vous voulez. Il est destiné à
        l’acheteur et à ses proches : un code diffusé publiquement peut être bloqué. Le plan de montage peut être téléchargé en PDF, pour finir sans
        connexion.
      </p>
      <h2>Sécurité</h2>
      <p>
        Le kit est prévu dès {MIN_AGE} ans. Il contient de petites pièces et ne convient pas aux enfants de moins de 3 ans : risque d’étouffement.
      </p>
      <h2>Réclamations et droit applicable</h2>
      <p>
        Contactez-nous d’abord : la plupart des problèmes se règlent en un message. Ces conditions sont soumises au droit tunisien, notamment à la loi
        n° 2000-83 sur le commerce électronique et à la loi n° 92-117 sur la protection du consommateur. À défaut d’accord, les tribunaux tunisiens
        sont compétents.
      </p>
    </Prose>
  );
}

export function PrivacyPage({ shop }: { shop: ShopInfo }) {
  return (
    <Prose title="Vos données" intro="Votre photo reste chez vous. Voici le peu que nous gardons, et pourquoi.">
      <h2>Votre photo</h2>
      <p>
        Elle est transformée en briques dans votre navigateur. Elle n’est jamais envoyée sur nos serveurs, ni à personne. La recherche du visage et le
        détourage se font aussi sur votre appareil.
      </p>
      <h2>Votre montage</h2>
      <p>
        Quand vous ouvrez l’atelier avec un code, nous enregistrons la place des 2 500 briques, le thème et votre avancement, liés à ce code. C’est ce
        qui vous permet de reprendre sur un autre appareil. Toute personne qui a le code peut voir ce tableau.
      </p>
      <h2>Votre commande</h2>
      <p>
        Nous demandons votre nom, votre téléphone, votre adresse et, si vous le souhaitez, un e-mail. Ils servent à confirmer la commande, à la livrer,
        à établir la facture et à traiter un retour. Nous les transmettons au transporteur
        {shop.cardPayment ? ' et, si vous payez en ligne, à Konnect, qui traite le paiement' : ''}. Nous ne les vendons pas et ne les utilisons pas pour
        de la publicité. Nous les gardons le temps exigé par la comptabilité, puis nous les supprimons.
      </p>
      <h2>Cookies</h2>
      <p>
        Un seul cookie vous concerne : celui qui retient que vous avez ouvert l’atelier avec votre code. Votre panier, la couleur choisie et vos
        coordonnées de livraison sont gardés dans votre navigateur, pour vous éviter de les retaper. Il n’y a ni publicité ni mesure d’audience.
      </p>
      <h2>Vos droits</h2>
      <p>
        La loi organique n° 2004-63 vous permet de consulter vos données, de les faire corriger ou supprimer et de vous opposer à leur usage. Écrivez-nous{' '}
        {contact(shop.seller)}. Vous pouvez aussi saisir l’Instance nationale de protection des données personnelles (INPDP).
      </p>
    </Prose>
  );
}

export function LegalPage({ seller }: { seller: Seller }) {
  const rows: [string, string][] = [
    ['Entreprise', seller.legalName],
    ['Identifiant fiscal', seller.taxId],
    ['Registre national des entreprises', seller.registry],
    ['Adresse', seller.address],
    ['Téléphone', seller.phone && showPhone(seller.phone.replace(/\D/g, ''))],
    ['E-mail', seller.email],
  ];
  return (
    <Prose title="Mentions légales">
      <dl>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value || MISSING}</dd>
          </div>
        ))}
      </dl>
      <h2>Marques</h2>
      <p>
        LEGO® est une marque du groupe LEGO, qui ne fabrique, ne finance et n’approuve ni ce site ni ce kit. Elle n’est citée que pour indiquer la
        compatibilité.
      </p>
      <h2>Images</h2>
      <p>
        Les portraits d’exemple sont des visages de synthèse : ces personnes n’existent pas. La photo du chat est de Stéfan van der Walt, dans le
        domaine public. Les vues du produit sont des images de synthèse.
      </p>
      <h2>Logiciels libres</h2>
      <p>
        La recherche du visage et le détourage utilisent deux modèles de Google MediaPipe, sous licence Apache 2.0. Les polices sont Rubik et Handjet,
        sous licence SIL Open Font.
      </p>
    </Prose>
  );
}
