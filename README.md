# Genthrift

A responsive front-end demo for a circular fashion marketplace where people can buy and sell pre-loved clothes.

Live repo: https://github.com/andrewjimmer692-max/Genthrift

## What's included

- Editorial storefront with hero, category strip, and curated seed listings
- Search, category/size/condition/price filters, and sorting
- Product detail modal with seller trust signals, wishlist, follow, and report actions
- Buyer flows: demo sign-in/up, cart, demo checkout, orders, offers, wishlist, following
- Seller flows: create/publish/manage listings
- Buyer–seller messaging inbox
- Admin/moderation view for reviewing and resolving reports
- Local persistence via `localStorage` (demo data survives refresh)
- Responsive layout for desktop, tablet, and mobile

## Tech

- React 19 + TypeScript
- Vite 6
- Lucide icons
- Plain CSS (no Tailwind/build-time CSS framework)

## Run locally

Node.js 20+ is required.

```bash
npm install
npm run dev
```

Then open http://localhost:5173

Production build:

```bash
npm run build
npm run preview
```

## Demo boundaries

This is a **front-end demo**:

- Authentication is local-only; no server or identity provider is connected.
- Checkout does not collect payments or create real orders.
- Images are loaded from Unsplash URLs; image upload is not implemented.
- Admin access is a demo toggle, not a real role system.

To make it production-ready, connect a backend (e.g. Supabase) for auth, database, storage, real-time messaging, and a payment provider, then replace the `useStored` demo hooks with API calls and enforce row-level security.

## Reset demo data

Use **Reset demo data** in the footer to clear local state and restore seed listings.
