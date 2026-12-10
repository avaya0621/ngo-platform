# NGO Platform — Donations, CSR Partnerships & Merch Store

https://vercel.com/me-945a/ngo-platform

A unified platform for an NGO building hostels for economically/socially weaker
students: public site, online donations with 80G receipts, CSR partnership
inquiries, and a merch store to fund operations — all sharing one backend and
admin panel.

## Stack
- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Supabase (Postgres + Auth + Storage + Row Level Security)
- **Payments**: Razorpay (test mode by default — swap in live keys once the
  NGO's merchant account is verified)
- **Receipts**: jsPDF (client-side 80G PDF generation — can move to a Supabase
  Edge Function later for server-side generation, which is more robust)

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Create a Supabase project
Go to [supabase.com](https://supabase.com) → New Project (free tier) → copy
**Project URL** and **anon public key** from Settings → API.

### 3. Configure environment variables
```bash
cp .env.example .env
```
Fill in your Supabase URL/key. For Razorpay, sign up at
[razorpay.com](https://razorpay.com) (also free, NGOs can apply for the
razorpay donation-specific product with lower fees) and use your **test** key
to start.

### 4. Set up the database
Open Supabase → SQL Editor → New Query → paste the entire contents of
`supabase/schema.sql` → Run.

### 5. Run the dev server
```bash
npm run dev
```

## Project structure
```
src/
  layouts/
    PublicLayout.jsx  -> nav bar (store, donate, CSR, cart, auth) + outlet
  context/
    AuthContext.jsx   -> session + role (donor/admin)
    CartContext.jsx   -> merch cart state + optional add-on donation
  lib/
    payments/         -> gateway-agnostic payment abstraction (see below)
  pages/
    public/           -> Home, Donate (wired to payments/), CSR
    store/             -> Store (product grid), ProductDetail, Checkout
    auth/               -> Login, Signup
    donor/              -> DonorDashboard (donation + order history, receipts)
    admin/              -> AdminDashboard (donations, CSR, products, orders)
supabase/
  schema.sql          -> full schema + RLS, run once in Supabase SQL editor
```

## Payment provider abstraction
`Donate.jsx` and `Checkout.jsx` never call Razorpay (or any gateway) directly.
They call `paymentProvider.openCheckout(...)` from `src/lib/payments/index.js`,
which routes to whichever adapter is active.

```
src/lib/payments/
  types.js       -> JSDoc contract every adapter must follow
  razorpay.js    -> Razorpay adapter (implemented, default)
  cashfree.js    -> Cashfree adapter (stub — implement when needed)
  index.js       -> picks the active provider from VITE_PAYMENT_PROVIDER
```

**To switch gateways later** (e.g. after comparing NGO-specific rates from
Razorpay vs Cashfree vs PhonePe Business):
1. Implement `openCheckout()` in the relevant adapter file, following the same
   shape as `razorpay.js`
2. Add it to the `providers` map in `index.js`
3. Set `VITE_PAYMENT_PROVIDER=cashfree` (or whichever) in `.env`

No changes needed in `Donate.jsx`, `Checkout.jsx`, or anywhere else.

**Before going live** (important): the Razorpay adapter currently opens
Checkout directly from the browser using only the public key — fine for test
mode. For real payments, move "order creation" to a Supabase Edge Function
using your Razorpay *secret* key (never ship secret keys to the browser), and
have the adapter call that function first. Note added in `razorpay.js`.

## Roles
- `donor` — default role on signup (or guest checkout without an account)
- `admin` — NGO staff; promote manually via Supabase Table Editor after signup

## Build order (recommended)
1. Project setup + auth + cart context + routing (done — this scaffold)
2. Donation flow: amount selector, Razorpay checkout, save to `donations`
3. 80G receipt generation (PDF) + email/download after successful donation
4. Merch store: product grid, product detail, add to cart
5. Checkout: cart summary, add-on donation, shipping form, Razorpay payment
6. Order confirmation + `orders`/`order_items` creation, stock decrement
7. Donor dashboard: donation history, receipts, order tracking
8. CSR page: inquiry form → `csr_inquiries`
9. Admin panel: donations overview, CSR inquiries, product management, order
   fulfillment, homepage content (impact stats, gallery)
10. Polish, real NGO content/photos, deploy

## Important notes
- **80G tax compliance**: consult whoever handles the NGO's actual 80G/12A
  registration before generating real tax receipts — the format and details
  required have legal weight. This scaffold gives you the data model and PDF
  generation approach, not tax/legal advice.
- **Guest checkout**: both donations and orders allow a null `donor_id`/
  `buyer_id` so people don't have to create an account to give money — this
  is standard for NGO donation sites and typically increases completion rate.
- **Test mode**: keep Razorpay in test mode (`rzp_test_...` keys) until launch.
  Test card numbers are on Razorpay's docs.

## Deployment
Push to GitHub → import on [vercel.com](https://vercel.com) → add the same env
vars in Vercel project settings → deploy (free tier).
