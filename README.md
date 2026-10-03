# GROUPE DIVANYA LUXURY

Système d’administration des ventes et générateur de devis — **une seule application Laravel** (React SPA + API Sanctum).

Le dépôt est à la racine Laravel (plus de dossier `backend/`), prêt pour un déploiement Hostinger via GitHub sync.

## Démarrage local

Prérequis : PHP 8.3+, Composer, Node.js. Sous Laragon, ajoutez PHP et Composer au PATH.

```powershell
composer install
copy .env.example .env   # si .env n'existe pas encore
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
npm install
npm run dev
```

Dans un second terminal :

```powershell
php artisan serve
```

Ouvrez [http://localhost:8000](http://localhost:8000).

Comptes de démonstration (mot de passe `DivanyaDemo2026!`) :

- Directrice : `directrice@divanya.ma`
- Commercial : `commercial@divanya.ma`

## Avant chaque push (Hostinger)

Les assets Vite sont versionnés dans `public/build` pour que le sync Git fonctionne sans Node sur l’hébergeur :

```powershell
npm run build
git add public/build
```

## Déploiement Hostinger (GitHub sync)

### Structure serveur recommandée

```
~/domains/VOTRE_DOMAINE/
├── laravel/                 ← dossier de déploiement Git (tout le repo)
│   ├── app/
│   ├── public/              ← point d’entrée web
│   ├── .env                 ← créé UNE fois sur le serveur (jamais dans Git)
│   └── ...
└── public_html -> laravel/public   ← symlink (ou document root = laravel/public)
```

### Première installation (une seule fois)

1. Dans hPanel → **Git** : connecter le dépôt, brancher `main`.
2. **Root directory** du déploiement = `domains/VOTRE_DOMAINE/laravel` (pas `public_html` si possible).
3. Après le premier sync, en SSH :

```bash
cd ~/domains/VOTRE_DOMAINE/laravel
cp .env.example .env
nano .env   # renseigner APP_URL, DB_*, SANCTUM_STATEFUL_DOMAINS, etc.
php artisan key:generate
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
bash scripts/hostinger-link-public.sh   # crée le symlink public_html → public
```

4. Si hPanel ne permet pas le symlink : réglez le **document root** du domaine sur `laravel/public`.

### Déploiements suivants

Après **Commit + Sync**, seules les variables dans `.env` restent manuelles. Sur le serveur (SSH), lancez :

```bash
bash scripts/hostinger-deploy.sh
```

Ce script fait `composer install`, migrations et caches. Il **ne touche pas** à `.env`.

### Fichier `.env` production (exemple)

Voir `.env.example`. Points critiques :

| Variable | Valeur typique |
|----------|----------------|
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | `https://votre-domaine.com` |
| `DB_*` | credentials MySQL hPanel |
| `SANCTUM_STATEFUL_DOMAINS` | `votre-domaine.com,www.votre-domaine.com` |
| `SESSION_DOMAIN` | `.votre-domaine.com` (avec le point) |
