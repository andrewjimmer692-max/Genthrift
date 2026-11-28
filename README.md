# Genthrift

A full-stack marketplace for buying and selling pre-loved clothes — designed with a quiet,
luxury-house aesthetic: ivory, forest green, champagne gold and couture serif typography.

**Live repo:** https://github.com/andrewjimmer692-max/Genthrift

## What's included

- Editorial luxury storefront: full-bleed hero, moving ticker, curated category tiles, latest edit
- Real accounts with scrypt-hashed passwords and HTTP-only session cookies
- Search plus category, size, condition and price filters, and sorting
- Listing pages with seller profiles, reviews, wishlist, follow, offers and reporting
- Listing creation with image upload (Multer) or image URL
- Cart and cash-on-delivery checkout with shipping totals
- Buyer orders, seller sales and order-status workflow
- Offers sent/received with accept and decline
- Buyer–seller messaging inbox
- Reviews after completed orders
- Admin moderation for reports and listings
- **Private owner analytics** for `andrewjimmer692@gmail.com` only:
  - GMV, orders, pieces sold, average order value and average piece price
  - 14-day revenue chart
  - Buying analytics: unique/repeat buyers, spend per buyer, items per order, wishlist and cart intent
  - Selling analytics: sellers, sellers with sales, repeat sellers, active listings, item revenue
  - Top buyers, top sellers, top categories, order pipeline and recent orders
- SQLite persistence via Node's built-in `node:sqlite`
- Responsive layout for desktop, tablet and mobile

## Tech

- React 19 + TypeScript
- Vite 6
- Express 5
- Node 22+ with built-in `node:sqlite`
- Multer for local image uploads
- Plain CSS with Google Fonts (Cormorant Garamond + Jost)

## Run locally

**Node.js 22 or newer is required** (`node:sqlite`).

```bash
npm install
npm run dev
```

Open http://localhost:5173

- `npm run dev` starts the API on `http://localhost:3001` and Vite on `http://localhost:5173`.
- Vite proxies `/api` and `/uploads` to the API.

Production build:

```bash
npm run build
npm start
```

`npm start` serves the built app and API together on http://localhost:3001.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Buyer | `buyer@genthrift.local` | `demo1234` |
| Buyer | `aarav@genthrift.local` | `demo1234` |
| Buyer | `noor@genthrift.local` | `demo1234` |
| Seller | `mira@genthrift.local` | `demo1234` |
| Seller | `rag@genthrift.local` | `demo1234` |
| Seller | `rewear@genthrift.local` | `demo1234` |
| Seller | `anouk@genthrift.local` | `demo1234` |
| Moderator | `admin@genthrift.local` | `admin1234` |
| Owner | `andrewjimmer692@gmail.com` | see below |

The owner account is created automatically on first run and is the **only** account that can see
the private analytics tab. Copy `.env.example` to `.env` (loaded automatically, never committed) and
set a private password before first run:

```bash
SUPER_ADMIN_EMAIL=andrewjimmer692@gmail.com
SUPER_ADMIN_PASSWORD=choose-a-strong-password
```

Outside production, the local-development fallback is `admin1234`. When `NODE_ENV=production`,
the server refuses to start without `SUPER_ADMIN_PASSWORD`, so no default owner password is ever
used in a deployed environment.

## Data and uploads

- SQLite database: `data/genthrift.db`
- Uploaded images: `data/uploads/`
- Both are ignored by Git.
- To reset all marketplace data, stop the server, delete `data/genthrift.db*`, and restart. The
  seed catalog, demo orders, offers and messages are recreated.

## Payment boundary

This project intentionally uses **cash on delivery**. No card details are collected and no payment
provider is connected. To take online payments, connect a provider (for example Razorpay or Stripe),
add server-side payment intents/webhooks, and only mark an order paid after a verified webhook.

## Admin analytics privacy

- `/api/admin/analytics` is restricted server-side to the owner email.
- The analytics tab is only rendered for that account.
- Other admins keep access to moderation only and receive `403` from the analytics endpoint.

## Production notes

- Set `NODE_ENV=production` so session cookies are marked `Secure`.
- Serve behind HTTPS.
- Replace the default owner password.
- Move uploads to object storage and SQLite to a managed database for multi-instance hosting.
