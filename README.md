# AMÁ Beauty — Ecommerce Frontend (HTML/CSS/JS + Supabase + Razorpay)

A full beauty ecommerce storefront: home, shop with filters, product detail
(with shade swatches), cart, checkout with Razorpay, auth, and order history.
No build step — plain HTML/CSS/JS, backed by Supabase (DB + Auth + Edge
Functions) and Razorpay for payments.

## 1. What's in this folder

```
index.html            Home page
shop.html              Product listing with filters/sort/search
product.html           Product detail (?slug=... )
cart.html               Cart page
checkout.html          Shipping form + Razorpay payment
login.html              Sign in / Sign up
account.html            Order history + profile
order-success.html     Order confirmation

css/style.css           All styling (design tokens as CSS variables)

js/config.js            <-- put your Supabase & Razorpay PUBLIC keys here
js/supabase-client.js   Supabase client + small shared helpers
js/auth.js               Sign up / sign in / sign out helpers
js/cart.js                localStorage cart
js/products.js           Product/category data fetching + card rendering
js/header.js              Shared header/footer/cart-drawer injection
js/shop.js, product-detail.js, checkout.js, account.js   Page controllers

supabase/schema.sql       Tables, RLS policies, seed products (run this first)
supabase/storage.sql      Optional storage bucket for your own product photos
supabase/functions/       Edge Functions (Deno) used for payments
  create-razorpay-order/     Opens a Razorpay order for an existing DB order
  verify-razorpay-payment/   Verifies payment signature, marks order "paid"
  razorpay-webhook/          Optional backup confirmation via Razorpay webhook
```

## 2. Create your Supabase project

1. Go to https://supabase.com/dashboard and create a new project.
2. Open **SQL Editor** → New query → paste the contents of `supabase/schema.sql` → Run.
   This creates all tables, Row Level Security policies, and seeds ~10 sample products.
3. (Optional) Paste `supabase/storage.sql` and run it if you plan to upload
   your own product photos instead of using the sample Unsplash URLs.
4. Go to **Project Settings → API** and copy:
   - `Project URL`
   - `anon public` key

## 3. Configure the frontend

Open `js/config.js` and fill in:

```js
SUPABASE_URL: "https://YOUR-PROJECT-REF.supabase.co",
SUPABASE_ANON_KEY: "YOUR-ANON-PUBLIC-KEY",
RAZORPAY_KEY_ID: "rzp_test_YOUR_KEY_ID",
```

These are all **public** keys — safe to ship in frontend code. Never put your
Supabase Service Role key or your Razorpay Key Secret in this file.

## 4. Set up Razorpay

1. Create a free account at https://dashboard.razorpay.com/signup.
2. In test mode, go to **Settings → API Keys** and generate a key pair.
   - The **Key Id** (`rzp_test_...`) goes in `js/config.js` (public, safe).
   - The **Key Secret** must only ever live on the server — see step 5.
3. For real payouts later, complete KYC and switch to live mode keys.

## 5. Deploy the Edge Functions (this is what makes payments secure)

The browser never talks to Razorpay's secret key directly. Instead:
- `create-razorpay-order` re-reads the order total from your database and
  opens a matching Razorpay order — the amount can't be tampered with client-side.
- `verify-razorpay-payment` checks the cryptographic signature Razorpay
  returns after payment, using your Key Secret, before marking an order "paid".

Install the Supabase CLI, then from this project folder:

```bash
supabase login
supabase link --project-ref YOUR-PROJECT-REF

# Secrets (server-side only — never exposed to the browser)
supabase secrets set RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
supabase secrets set RAZORPAY_KEY_SECRET=YOUR_KEY_SECRET

# Deploy
supabase functions deploy create-razorpay-order
supabase functions deploy verify-razorpay-payment
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are
automatically available inside Edge Functions — you don't need to set those
yourself.

### Optional: webhook safety net

If a customer closes the tab right after paying (before the browser can call
`verify-razorpay-payment`), a webhook keeps the order from getting stuck as
"pending" forever.

```bash
supabase secrets set RAZORPAY_WEBHOOK_SECRET=some-long-random-string
supabase functions deploy razorpay-webhook --no-verify-jwt
```

Then in Razorpay Dashboard → **Settings → Webhooks**, add:
- URL: `https://YOUR-PROJECT-REF.functions.supabase.co/razorpay-webhook`
- Secret: the same random string you set above
- Events: `payment.captured`, `payment.failed`

## 6. Run the site locally

This is a static site — any local web server works (it needs to be served
over http(s), not opened as a `file://` path, for the Supabase JS SDK to work
correctly). For example:

```bash
npx serve .
# or
python3 -m http.server 8080
```

Then open the printed local URL in your browser.

## 7. Deploy it

Since this is just static files, you can host it on Netlify, Vercel, GitHub
Pages, Cloudflare Pages, or any static host — just upload/point it at this
folder. No server-side rendering is required; all dynamic data comes from
Supabase directly from the browser.

## 8. Test a full purchase

1. Use Razorpay's test mode and its documented test card/UPI numbers
   (see https://razorpay.com/docs/payments/payments/test-card-upi-details/)
   — do not use real payment details while `RAZORPAY_KEY_ID` starts with `rzp_test_`.
2. Sign up for an account on `login.html`.
3. Add a product to your bag, go to checkout, fill in shipping details, and pay.
4. Check **Table Editor → orders** in Supabase — status should flip from
   `created` to `paid`, and you should land on `order-success.html`.

## Notes & things you may want to extend

- **Guest checkout**: checkout currently requires sign-in so orders can be
  linked to a user and protected by Row Level Security. You could add guest
  checkout by relaxing the `orders` RLS insert policy and using a service-role
  Edge Function to create the order instead.
- **Admin panel**: there's no product/CMS admin UI here — manage products via
  the Supabase Table Editor, or build a small internal tool later.
- **Email receipts**: not included. You could trigger a transactional email
  (e.g. via Resend or Postmark) from inside `verify-razorpay-payment` once
  payment is confirmed.
- **Shipping cost**: currently a simple flat fee with a free-shipping
  threshold, both configurable in `js/config.js`.
