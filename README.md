# Oishii Cloud Box — Customer Website

Standalone React + Vite + Tailwind customer ordering website for **Oishii Cloud Box**.  
Connects to the existing `oishiicloud` Express + MongoDB + Socket.io backend so orders arrive on the owner app in real time.

## Features
- Live menu synced with the backend (`GET /api/menu` + Socket.io `menu:updated` & `settings:public:updated`)
- Category, diet (`veg` / `egg` / `non-veg`), and search filters
- Dish detail modal with quantity and special instructions
- Persistent cart (`localStorage`) and returning customer lookup by phone
- **Offline payment only** (no online payment options; submits `paymentMethod: 'COD'` to match the backend schema)
- Delivery and Pickup checkout
- Real-time order tracking (`/order/:id`) via Socket.io rooms (`order:updated`)
- Order history lookup by phone (`/orders`)

## Local Development

```bash
cp .env.example .env
# Set VITE_API_URL to your backend URL (default: http://localhost:5000)
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

Deploy the `dist/` output to Vercel, Netlify, or Render Static Site with `VITE_API_URL` set to your deployed backend URL.
# oishii-website
