# Fsifsa

Boutique en ligne et atelier de montage pour des kits de portrait en briques, pensés pour la Tunisie.

Le client commande un coffret, trouve un code dans la boîte, l'entre dans l'atelier, choisit une photo et l'un des 16 thèmes, puis monte son tableau carré par carré. Son avancement est enregistré : il peut s'arrêter, changer de téléphone ou monter à plusieurs avec le même code.

![Un portrait en briques accroché sur un mur corail](src/app/opengraph-image.jpg)

## Lancer le site chez vous

Il faut Node.js 22 ou plus.

```bash
npm install
cp .env.example .env.local   # mettez au moins ADMIN_PASSWORD
npm run dev
```

- La boutique : <http://localhost:3000>
- La gestion : <http://localhost:3000/gestion>, avec le mot de passe de `.env.local`

Pour essayer l'atelier, créez un lot dans **Gestion > Codes** et prenez l'un de ses codes.

## Ce que contient le site

| Page | Rôle |
| --- | --- |
| `/`, `/kit` | Présentation, 4 coffrets de couleurs, achat |
| `/essayer` | L'atelier photo gratuit, avant d'acheter |
| `/panier`, `/commande`, `/suivi` | Commande sans compte, paiement à la livraison ou par carte, suivi |
| `/atelier` | Code du coffret, photo, thème, guide pas à pas, plan PDF |
| `/gestion` | Commandes, codes et cartes à imprimer, stock, prix, identité du vendeur |

Trois choix à connaître :

- **La photo ne quitte pas l'appareil du client.** La recherche du visage, le détourage et la conversion en briques se font dans le navigateur. Le serveur ne garde que la place des 2 500 briques et l'avancement.
- **Un tableau est toujours réalisable.** Le moteur ne dépasse jamais les 700 briques de chaque couleur, quels que soient la photo, le thème ou les retouches. Des tests le vérifient.
- **Les prix sont calculés par le serveur**, en millimes. Rien de ce que le navigateur envoie n'est cru.

## Avant d'ouvrir la boutique

- [ ] **Le nom.** « Fsifsa » (فسيفسا, mosaïque) est une proposition. Vérifiez la marque à l'INNORPI et le domaine en `.tn`. Il se change dans `src/config/shop.ts`, le logo dans `src/components/site/Logo.tsx`.
- [ ] **La boîte.** `BOX` et `SIDE_CM` dans `src/config/shop.ts` doivent décrire exactement ce que livre votre fournisseur : nombre de briques, plaque, cadre, outil.
- [ ] **Les couleurs.** Reportez les vraies teintes des briques dans `src/engine/kits.ts`, puis lancez `npm run mosaiques`.
- [ ] **Les prix.** 149 DT, 8 DT de livraison et la livraison offerte dès 250 DT sont des hypothèses. Ils se changent dans **Gestion > Réglages**.
- [ ] **Votre identité.** Nom, identifiant fiscal, adresse et téléphone, dans **Gestion > Réglages**. La loi les impose sur le site.
- [ ] **Les photos.** Les vues du produit sont des images de synthèse. Remplacez-les par de vraies photos dans `public/images`.
- [ ] **Les démarches.** INPDP, import, fiscalité : voir [l'étude de marché](docs/etude-marche.md).

## Mettre en ligne

Sur un serveur avec Docker, le domaine pointant déjà vers lui :

```bash
git clone https://github.com/youssefmabrouk123/Ecommerce.git && cd Ecommerce
cp .env.example .env         # remplissez SITE_URL, DOMAINE, SESSION_SECRET et ADMIN_PASSWORD
docker compose up -d --build
```

Caddy obtient le certificat https tout seul. Pour une mise à jour : `git pull && docker compose up -d --build`.

### Sauvegarder

Les commandes et les codes sont dans une base SQLite. Ne copiez pas le fichier à la main pendant que le site tourne, demandez une sauvegarde :

```bash
docker compose exec site node -e "require('better-sqlite3')('/data/fsifsa.db').backup('/data/sauvegarde.db')"
docker compose cp site:/data/sauvegarde.db ./sauvegarde.db
```

Faites-le chaque jour et gardez une copie hors du serveur : sans cette base, les codes déjà imprimés ne fonctionnent plus.

### Paiement par carte

Le paiement passe par [Konnect](https://konnect.network). Il s'affiche dès que `KONNECT_API_KEY` et `KONNECT_WALLET_ID` sont remplis. Commencez avec le bac à sable (`KONNECT_API_URL` dans `.env.example`). Le code suit leur documentation et il est testé contre un faux serveur, pas encore contre un vrai compte.

Une commande n'est marquée payée qu'après avoir interrogé Konnect et vérifié le montant : l'appel reçu sur `/api/payments/konnect` ne suffit pas.

## Travailler sur le code

```
src/engine      photo > briques : visage, thèmes, répartition des couleurs, guide (sans dépendance)
src/server      base, commandes, codes, paiement, sessions
src/shared      types et règles communs au serveur et aux pages
src/components  l'interface, rangée par partie du site
src/app         pages et API (Next.js)
src/config      nom, contenu de la boîte, textes, formats
outils          images d'exemple, conversion des modèles, typographie
```

| Commande | Effet |
| --- | --- |
| `npm test` | Moteur, guide, codes, commandes et paiement |
| `npm run lint`, `npm run typecheck` | Qualité du code |
| `npm run typo` | Espaces insécables devant `? ! : ;` |
| `npm run mosaiques` | Refait les portraits d'exemple |

Pour ajouter un coffret, complétez `src/engine/kits.ts` : TypeScript montre les autres endroits à remplir. Ajoutez ensuite `contenu-<coffret>.webp` et `macro-<coffret>.webp` dans `public/images`, puis lancez `npm run mosaiques`.

## Crédits

- Détection du visage et détourage : modèles [MediaPipe](https://github.com/google-ai-edge/mediapipe) de Google, licence Apache 2.0, convertis par `outils/convert_model.py`.
- Polices Rubik et Handjet, licence SIL Open Font (textes dans `src/app/fonts`).
- Photo du chat : « Chelsea », Stéfan van der Walt, domaine public (CC0). Les autres visages sont des images de synthèse.
- LEGO® est une marque du groupe LEGO, sans lien avec ce projet.
