# Déploiement & maintenance — South Boat

## 1. Mettre le site en ligne (Hostinger)

Le site doit être servi **à la racine** du domaine `south-boat.com` (hébergement PHP/Apache).

### La règle d'or : on téléverse le dossier `deploy/`, jamais les fichiers source

```bash
npm install        # une seule fois (Babel + puppeteer-core)
npm run deploy     # compile les .jsx, puis fabrique le dossier deploy/
```

`npm run deploy` ouvre chaque page du site dans Chrome (celui du Mac) et
enregistre son HTML final : **une vraie page par adresse**, avec son propre
titre, sa description, son canonical, ses balises Open Graph / Twitter, ses
données structurées et son texte. Google, Facebook, WhatsApp ou LinkedIn
lisent ainsi chaque page sans exécuter le JavaScript.

Le script vérifie tout seul, et **refuse de terminer** s'il trouve un problème :
page sans titre ou sans description, titre en double, canonical faux, page
non indexable par erreur, lien interne cassé, image du sitemap absente, page
manquante dans `sitemap.xml`, fichier de clés copié par erreur.

Ensuite : **téléverser le CONTENU de `deploy/`** dans `public_html/`
(`index.html`, `404.html`, `_pages/`, `dist/`, `images/`, `videos/`,
`.htaccess`...). Ne rien téléverser d'autre.

> ⚠️ **Fichiers de clés** : `cal-config.php` et `mollie-config.php` ne sont
> **jamais** dans `deploy/` (ils contiennent les clés d'API). Ils restent sur
> le serveur, créés une fois à partir des `*.example.php`. Si votre logiciel
> FTP propose de « synchroniser » en supprimant les fichiers absents en local,
> **refusez** : il effacerait ces deux fichiers.

> ⚠️ **Toute modification** (un `.jsx`, `articles.js`, `entretien-prestations.js`,
> `avis-clients.js`, `styles.css`, une photo) demande de relancer
> `npm run deploy` puis de re-téléverser. Sinon les pages figées montrent
> l'ancienne version à Google, et **un nouvel article répond « 404 »** tant
> que sa page n'a pas été fabriquée.

### Tester avant de téléverser (facultatif, recommandé)

```bash
bash scripts/tester-deploy.sh
```

Sert `deploy/` sur http://127.0.0.1:8099 avec le vrai Apache du Mac et le
`.htaccess` de production (sans les redirections vers https://south-boat.com).
On y vérifie les codes : une page existante répond 200, `/contact/` redirige
vers `/contact` (301), une adresse inventée répond 404.

### Comment le serveur trouve les pages (`.htaccess`)

| Adresse demandée | Fichier servi | Code |
|---|---|---|
| `/` | `index.html` (portail) | 200 |
| `/contact`, `/bateau/1`, `/cap-sud/<article>`... | `_pages/contact.html`, `_pages/bateau/1.html`... | 200 |
| `/contact/` ou `/index.html` | redirection vers `/contact` ou `/` | 301 |
| adresse inconnue, fiche inexistante (`/bateau/99`) | `404.html` (page « introuvable ») | **404** |
| fichier absent (`/images/x.jpg`) | `404.html` | 404 |

Avant, toute adresse inconnue renvoyait la page d'accueil avec un code 200 :
Google y voyait des copies de l'accueil (« soft 404 »). C'est corrigé.

### Préprod GitHub Pages : jamais indexée

La préprod (GitHub Pages) sert les fichiers **source** : `index.html` y est
figé en `noindex, nofollow`, et le JavaScript garde `noindex` sur toute autre
adresse que south-boat.com. Seul `deploy/` (fabriqué pour south-boat.com)
passe les pages en `index, follow`. `deploy/` est exclu de Git (`.gitignore`) :
ne jamais le pousser sur GitHub.

## 1 bis. Les tailles multiples des photos (important)

Chaque photo du site existe en plusieurs largeurs, **côte à côte dans le même
dossier**, plus une version WebP de chacune :

```
location-bateau-mandelieu-south-boat.jpg           (originale)
location-bateau-mandelieu-south-boat-800.jpg       (écrans retina)
location-bateau-mandelieu-south-boat-400.jpg       (vignettes, téléphone)
+ un fichier .jpg.webp pour chacune des trois
```

Le navigateur choisit tout seul la bonne taille (`srcset`), et le `.htaccess`
sert le WebP à qui l'accepte. **Il faut donc téléverser tout le dossier
`images/`**, pas seulement les originales : sans les `-400`/`-800`, les
vignettes ne s'affichent pas du tout.

Pour ajouter une photo, générer ses variantes avec :

```bash
ffmpeg -i photo.jpg -vf "scale=800:-2:flags=lanczos" -q:v 4 photo-800.jpg
ffmpeg -i photo.jpg -vf "scale=400:-2:flags=lanczos" -q:v 4 photo-400.jpg
cwebp -q 80 photo-800.jpg -o photo-800.jpg.webp
cwebp -q 80 photo-400.jpg -o photo-400.jpg.webp
```

> ⚠️ Les images sont en cache **un an** et leurs URLs n'ont pas de `?v=`.
> Pour **remplacer** une photo, changer son nom de fichier — sinon les
> visiteurs déjà venus continueront de voir l'ancienne.

**À NE PAS téléverser :** tout ce qui n'est pas dans `deploy/` (sources
`.jsx`, `node_modules/`, anciennes versions `South Boat.html` et
`South-Boat-standalone.html`, ce fichier...). Le script n'y copie que le
nécessaire.

## 1 ter. Paiement et réservation : comment ça marche

1. Le client choisit un créneau (lu dans Cal.eu), remplit ses coordonnées, choisit carte ou Apple Pay.
2. `mollie-proxy.php` revérifie que le créneau est libre **et qu'aucun autre client n'est en train de le payer**, fixe lui-même l'acompte
   (`SB_ACOMPTES` dans `sb-lib.php`), range la réservation dans `sb-reservations/`, puis ouvre le paiement Mollie.
3. Dès que Mollie annonce « payé », **le serveur** réserve dans Cal et écrit à contact@south-boat.com,
   même si le client a fermé la page. Les coordonnées rangées sont effacées une fois l'e-mail parti.
   Si Cal ou l'envoi d'e-mail est en panne, Mollie rappelle et le serveur recommence, sans réserver deux fois
   (la réservation Cal porte le numéro du paiement, champ `paiement`).
4. Créneau refusé par Cal après paiement : e-mail « [À TRAITER] Acompte payé, créneau non réservé ».
   À traiter à la main (autre date, ou remboursement dans Mollie).

- **Changer l'acompte ou ajouter un bateau** : modifier `deposit` dans `app.jsx` **et** `SB_ACOMPTES` dans `sb-lib.php`.
- **`sb-reservations/`** est créé tout seul à côté de `public_html/` (à défaut dedans, bloqué par le `.htaccess`).
  Ne pas le supprimer : il contient les paiements en cours. Les fiches de plus de 30 jours s'effacent seules,
  sauf si leur e-mail n'est jamais parti (il est retenté à la visite suivante, au plus une fois par heure).
- **Wero** retiré le 19/12/2026 : absent des moyens listés par Mollie. Pour le remettre : l'activer dans Mollie,
  puis l'ajouter dans `pages.jsx` (moyens de paiement) et dans `mollie-proxy.php` (moyens autorisés).
- **Sunset (19h-22h30)** retiré de la page Disponibilités : aucun événement Cal ne correspond, le bouton
  menait à une réservation en journée complète. Pour le vendre, créer d'abord l'événement dans Cal.
- **Pas de simulation en ligne** : le faux paiement n'existe plus que sur le poste de travail et la préprod.
- **Paiement abandonné** : le créneau reste bloqué pour les autres jusqu'à ce que Mollie fasse expirer le paiement.
- **Virement** : le créneau est réservé dès la déclaration du client, avant réception de l'argent. L'e-mail et Cal
  disent « à vérifier » : contrôler le compte, et annuler dans Cal si rien n'arrive.
- **Clé Mollie de test** : un faux paiement réserve vraiment dans Cal, avec « [TEST] » devant le nom. Ne pas laisser
  la clé de test en ligne une fois les essais finis.
- **Caution Swikly** : un clic sur le lien suffit à continuer. Vérifier dans Swikly avant la sortie.

Tester sans rien toucher de réel (faux Mollie, faux Cal, faux mails) :

```bash
npm run build && node scripts/tester-reservation.mjs
```

### Passer aux vrais paiements

1. Téléverser `deploy/`, en laissant la clé `test_...` sur le serveur.
2. Faire une réservation de test complète : elle doit apparaître dans Cal et un e-mail « [TEST] » doit arriver.
   Refaire le test en fermant l'onglet juste après avoir payé. Annuler ensuite ces réservations dans Cal.
3. Mettre la clé `live_...` dans `mollie-config.php` **sur le serveur** (au 18/12/2026 il avait encore une clé de test).
4. Faire une vraie réservation, vérifier Cal et l'e-mail, puis rembourser dans Mollie.

## 2. Les deux domaines (south-boat.com + south-boat.fr)

Faites pointer **les deux** noms de domaine (DNS) vers le même hébergement.
Le fichier `.htaccess` redirige automatiquement en 301 :

- `south-boat.fr` → `south-boat.com`
- `www.south-boat.com` → `south-boat.com`
- `http://` → `https://`

> ⚠️ Au 18/12/2026, `south-boat.fr` pointe encore chez IONOS et son https échoue : changer sa zone DNS.

→ Tout le référencement est concentré sur **une seule URL canonique** : `https://south-boat.com`.

## 3. Les deux univers : South Boat Location / South Boat Entretien

| Adresse | Page |
|---|---|
| `/` | **Portail** : logo + deux grands boutons (Location / Entretien), vidéo drone en fond sur ordinateur, photo sur téléphone |
| `/location-bateau` | Accueil de **South Boat Location** (l'ancienne page d'accueil) |
| `/catalogue`, `/disponibilites`, `/feux-artifice`, `/cap-sud`… | Pages de l'univers Location |
| `/entretien-bateau` | Accueil de **South Boat Entretien** : un bouton par prestation, forfaits, FAQ, devis |
| `/entretien-bateau/<id>` | Une page par prestation (`nettoyage-exterieur`, `lustrage`, `antifouling`, `nettoyage-interieur` ; l'ancienne `gelcoat-chromes` redirige vers `lustrage`) |

- Chaque univers a **son menu et son code couleur** : bleu pour la Location,
  vert d'eau pour l'Entretien. Les couleurs se changent à un seul endroit, en
  bas de `styles.css`, bloc « UNIVERS ».
- Le bouton « Entretien → » / « Location → » du menu fait passer d'un univers à
  l'autre ; le logo ramène au portail.
- À propos, Contact et les pages légales sont communes : elles gardent les
  couleurs de l'univers d'où vient le visiteur.

## 4. Modifier le site

### Ajouter / modifier un article (cas courant)
Éditer **`articles.js`** directement (fichier texte simple), puis lancer
`npm run deploy` et re-téléverser `deploy/` : la page du nouvel article est
fabriquée à ce moment-là (sans cela, son adresse répond 404). Ajouter aussi
son adresse dans `sitemap.xml` (le script le rappelle s'il manque).

### « L'article du moment » : rotation automatique chaque semaine

L'article mis en avant (bandeau **« L'article du moment »** sur la page Cap Sud
et bloc **« Dernier article »** en page d'accueil) **change tout seul chaque
lundi**. Rien à faire : le calcul est fait dans le navigateur du visiteur à
partir de la date du jour, il n'y a ni serveur ni tâche planifiée à surveiller.

Avec 3 articles, chacun passe à la une une semaine sur trois. Ajouter un
article à `articles.js` suffit à l'inclure dans la rotation.

Les réglages sont en bas de `articles.js` :

| Ce que vous voulez | Ce qu'il faut écrire |
|---|---|
| Forcer un article à la une et suspendre la rotation | `epingle: true,` dans le bloc de cet article (retirer la ligne pour reprendre la rotation) |
| Qu'un article ne passe jamais à la une | `rotation: false,` dans son bloc |
| Qu'un article sorte de la rotation après une date (article d'événement) | `alaUneJusquau: "2026-09-20",` dans son bloc |
| Arrêter complètement la rotation | `active: false` dans le bloc `ROTATION` |

### La photo de la bannière Location : une par jour

La grande photo derrière « Location de bateau à Mandelieu-la-Napoule »
(`/location-bateau`) **change toute seule chaque nuit à minuit, heure de
Paris**. Six photos de drone du client (août 2026, dossier `Photo /defilement`)
passent dans l'ordre 0083 → 0120 → 0124 → 0130 → 0132 → 0140, puis le cycle
recommence. Départ fixé au **11 décembre 2026** (photo 0083). Tous les
visiteurs voient la même photo le même jour, quel que soit leur pays ; une
page restée ouverte passe à la suivante à minuit sans rechargement. Rien à
faire au quotidien, ni serveur ni tâche planifiée.

- **La liste** : `index.html`, script `window.BANDEAU_LOCATION` (en haut du
  `<head>`). C'est la seule : le préchargement de l'image et la page la lisent
  tous les deux. Ne pas changer la date `debut`, sinon toute la suite se décale.
- **Les images** : `images/bandeau/`, deux cadrages faits à la main par photo
  (large pour ordinateur, vertical pour téléphone ≤ 700 px), deux tailles
  chacun, plus un WebP à côté quand il pèse moins que le JPEG (sinon le
  `.htaccess` sert le JPEG). Elles sont fabriquées par
  `scripts/cadrer-bandeau.py`, qui ne touche jamais aux originaux et
  convertit tout en sRGB (certains originaux DJI sont en Display P3 : le WebP
  perdait ce profil et changeait les couleurs).
- **Ajouter une photo** : la mettre dans `Photo /defilement`, ajouter sa
  ligne de cadrage dans `scripts/cadrer-bandeau.py`, lancer
  `python3 scripts/cadrer-bandeau.py <n° de prise de vue>`, contrôler le
  rendu (texte lisible, bateau hors du titre et du logo), ajouter la ligne
  dans `BANDEAU_LOCATION`, puis `npm run deploy`. Le cycle passe à 7 jours ;
  la photo du jour peut changer le jour de la mise en ligne.
- **Pré-rendu** : la photo est retirée du HTML figé (`data-runtime`), sinon
  la page en cache montrerait la photo du jour du déploiement. React la remet
  à l'ouverture ; un fond bleu nuit (`.home .hero-bg`) tient le titre lisible
  en attendant. Si la photo du jour ne charge pas, l'ancienne photo fixe
  (`images/drone/bateau-eau-turquoise-esterel-vue-drone`) s'affiche pour la
  journée.
- **Cadrages, ce qu'on sait** : sur ordinateur, bateau vers 45-58 % de la
  largeur et à hauteur du bouton (le logo est vers 79 %). Plus haut, il passe
  sous le paragraphe sur les fenêtres de ~800 px de large ; plus bas, il sort
  de la bannière sur tablette verticale. Dans une fenêtre en paysage de moins
  de 700 px (téléphone couché), le cadrage vertical montre sa bande du milieu
  et le bateau arrive à hauteur du texte, comme avec l'ancienne photo.

### Univers Entretien : prestations, photos et prix « à partir de »
Les pages **/entretien-bateau** et **/entretien-bateau/&lt;id&gt;** lisent leurs prestations dans **`entretien-prestations.js`**
(fichier texte simple, comme `articles.js`). Tant qu'aucun montant n'est
renseigné, chaque carte affiche **« Sur devis »**.

Pour afficher un prix, remplacer `aPartirDe: null,` par le montant dans le bloc
de la prestation (ou du niveau de lustrage, ou du forfait), et préciser l'unité
si besoin :

```js
aPartirDe: 150,
unite: "€ / m",
```

La carte affiche alors « À partir de 150 € / m » (« From 150 € / m » en anglais).
Incrémenter son `?v=` dans `index.html`, puis `npm run deploy` et re-téléverser `deploy/`.

Pour mettre une **photo** en haut de la page d'une prestation (à la place du
visuel coloré), remplacer `photo: null,` par son chemin, par exemple
`photo: "images/entretien/antifouling.jpg",` — et générer sa version
`-800.jpg` à côté (voir § 1 bis). Le libellé du bouton se change dans `court`.
**Ne jamais modifier un `id`** : c'est l'adresse de la page, connue de Google.

Pour mettre une **vidéo** (déc. 2026 ; **le client ne veut aucune vidéo sur les
cartes ni dans les fiches** depuis le 11/12/2026, champs retirés des données),
des champs facultatifs dans le bloc de la prestation, tous en MP4 muet au format 4:5 :

- `videoCarte` + `videoCartePoster` + `videoCarteLabel` : clip en haut de la
  carte sur /entretien-bateau, lu au survol de la souris (le clic ouvre la fiche ;
  sur téléphone, seule l'image d'aperçu s'affiche). **Plus utilisé** : le client
  ne veut pas de vidéo sur les cartes (11/12/2026), le champ reste disponible ;
- `video` + `videoPoster` + `videoDuree` (`"PT24S"`) + `videoLabel` : grande
  vidéo à côté du titre de la fiche, lancée au clic ; `videoLegende` ajoute une
  légende dessous ; `videoNom` / `videoDescription` servent à Google (VideoObject) ;
- `videoDetail` (`titre`, `src`, `poster`, `label`) : vidéo dans sa propre
  section après « Ce que comprend la prestation » (ex. « Reflets sur le flanc »).

Écrits directement dans `entretien.jsx` (page Services) : la vidéo d'ouverture
(bateau de profil, en boucle muette, sans cartouche dessous) et le bloc « Le
bateau au chantier, en vidéo » sous les étapes : 4 miniatures lues au clic
(bateau sur ses supports, avant et ligne de coque, coque de profil, capot
moteur). Originaux dans
`Photo /Video polisage/neuf-videos-bateau-et-entretien/` (8 utilisés ;
`entretien-vue-arriere.mp4` est retiré de la page à la demande du client) ;
versions web : `ffmpeg -an -crf 25-26 -movflags +faststart`, largeur 640
(cartes, miniatures) ou 960 (grandes vidéos).

Niveaux de lustrage : `passes` donne le texte après « Niveau N · » ; un champ
`etiquette` (ex. « Finition ») remplace « Niveau N » sur la carte.

Choix du client à garder (déc. 2026) : logo du menu Services en noir ;
liseré lumineux à la couleur de l'univers au **survol** des deux cartes du
portail (exception voulue à la règle « pas de halos ») ; titre du haut de
/entretien-bateau volontairement simple (« Entretien et nettoyage de bateaux à
Mandelieu »), le client trouvait l'ancien prétentieux. Accueil Location
allégé (11/12/2026) : plus d'encadré « Tarifs du Mochi » (les prix restent sur la
fiche et dans « Des prix affichés »), textes courts, pas de barre au-dessus des
trois atouts, plus de section « Exemple de journée » ni de galerie « À bord du
Mochi ». L'accueil Location ne cite plus le Mochi (présentation, guide, FAQ) : il
parle des bateaux en général, le détail est sur chaque fiche. Le client préfère une page
épurée à une page très écrite.

Les demandes de devis du formulaire arrivent sur la même adresse que la page
Contact (service Web3Forms), avec l'objet « [Devis entretien South Boat] ».

### Modifier le code des pages (rare)
Si vous modifiez un fichier **`.jsx`** (`pages.jsx`, `app.jsx`, etc.), il faut **recompiler** :

```bash
npm install      # une seule fois
npm run build    # régénère le dossier dist/
```

En pratique, `npm run deploy` fait la compilation ET le pré-rendu : c'est
la seule commande à retenir. Puis re-téléverser `deploy/`.

> ⚠️ Important : modifier un `.jsx` sans lancer `npm run build` n'a **aucun effet** en ligne (le site charge `dist/`, pas les `.jsx`). Pensez aussi à incrémenter le `?v=...` dans `index.html` pour forcer le rafraîchissement du cache.

## 5. Après la mise en ligne — référencement

1. Créer/valider la propriété **Google Search Console** pour `https://south-boat.com`.
2. Y soumettre le sitemap : `https://south-boat.com/sitemap.xml`.
   Après la mise en ligne des deux univers (novembre 2026), le **re-soumettre**,
   puis demander l'indexation (outil « Inspection d'URL ») de `/`,
   `/location-bateau` et `/entretien-bateau`.
3. Créer/réclamer la fiche **Google Business Profile** (Mandelieu) — cohérente avec le JSON-LD (nom, téléphone, adresse).
4. À faire encore : pages **Mentions légales / CGV / Politique de confidentialité (RGPD)** — obligatoires en France.

## 5 bis. En attente du client (décembre 2026)

- **Adresse exacte du port de départ** : le JSON-LD de `index.html`
  (`streetAddress`) porte une adresse provisoire, « Port de Mandelieu-La Napoule,
  quai visiteur ». La remplacer par la rue et le code postal exacts dès que le
  client les donne, puis `npm run deploy`.
- **Vrais avis clients** : voir § 6.
- **Textes à la voix du client** (page À propos, article « Cap sur l'histoire ») :
  quelques formules toutes faites restent, à revoir avec lui.

## 6. Avis clients

Le bloc « Avis de nos clients » de la page Location est prêt mais **masqué**
tant que `avis-clients.js` est vide. On n'y met que de vrais avis (Google,
message d'un client), avec son accord : prénom + initiale, texte exact, note,
mois de la sortie, source. Le mode d'emploi est en tête du fichier. Ensuite :
incrémenter le `?v=` de `avis-clients.js` dans `index.html`, `npm run deploy`,
re-téléverser.
