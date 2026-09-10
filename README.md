# GROUPE DIVANYA LUXURY

Système d’administration des ventes et générateur de devis, désormais servi par **une seule application Laravel 13** (`backend/`) : React SPA, API Sanctum, et persistance SQLite.

## Démarrage local

Prérequis : PHP 8.3, Composer, Node.js. Sous Laragon, ajoutez PHP et Composer au PATH, ou utilisez les binaires Laragon.

```powershell
cd backend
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
cd backend
php artisan serve
```

Ouvrez [http://localhost:8000](http://localhost:8000).

Comptes de démonstration (mot de passe `DivanyaDemo2026!`) :

- Directrice : `directrice@divanya.ma`
- Commercial : `commercial@divanya.ma`

## Production

```powershell
cd backend
php artisan migrate --force
npm run build
php artisan config:cache
```
