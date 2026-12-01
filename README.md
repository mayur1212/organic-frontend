# Virar Organics assessment

FreshBasket is an online store and mini CRM for Virar Organics. Customers can browse and order organic products or send a bulk enquiry. Staff manage inventory, orders and lead follow-ups.

## Live demo

| Resource | Link |
| --- | --- |
| Storefront | [Open FreshBasket](https://organicfrontend.netlify.app/) |
| Admin dashboard | [Open Admin Dashboard](https://organicfrontend.netlify.app/admin/dashboard) |
| Sales workspace | [Open Leads](https://organicfrontend.netlify.app/admin/leads) |
| Backend health | [Check API health](https://organicbackend.netlify.app/api/health) |
| Source code | [Frontend repository](https://github.com/mayur1212/organic-frontend) · [Backend repository](https://github.com/mayur1212/organic-backend) |

The production assessment database contains **12 product records, 6 leads and 11 orders**. Six products are currently published in active categories. Admin can view all product records in inventory.

### Reviewer accounts

| Role | Email | Access |
| --- | --- | --- |
| Admin | `takkemayur456@gmail.com` | Dashboard, catalog and inventory, orders, leads, and website settings |
| Sales Executive | `rohit18@gmail.com` | Leads, notes and Today’s Follow-ups |
| Customer | `customer@virarorganics.test` | Checkout, My Orders and bulk enquiries |

Open the relevant link and sign in with the password supplied privately in the submission. Sign out before switching roles. The API checks staff permissions and customer order ownership. New sign-ups receive the Customer role.

## Assessment scope

- **Store** — Category browsing and search, product details with price and stock, customer sign-up and sign-in, a browser-persisted cart, delivery checkout, Cash on Delivery, Razorpay Test Mode and My Orders.
- **Bulk enquiries** — A form collects the customer’s name, phone, email, product, quantity and optional message. Each submission creates a lead for staff.
- **Admin** — Add, edit and archive products, manage stock, view orders and advance them from Pending to Paid, Shipped and Delivered. Cancelling eligible orders returns reserved stock.
- **Mini CRM** — Move leads from New to Contacted and then Converted or Lost. Staff can add notes, set a follow-up date and view Today’s Follow-ups.
- **Dashboard** — Orders placed today, revenue this month and leads currently marked New.

## Stack

- Next.js App Router, React, TypeScript, Redux for the local cart, and CSS with Tailwind utilities.
- Express, TypeScript, Zod, PostgreSQL and bcrypt. Next.js route handlers forward the HttpOnly session cookie to Express as a bearer token. The database stores token hashes and expiration times.
- Razorpay Standard Checkout in Test Mode. Express handles both the checkout callback and signed webhooks.
- Netlify hosts the Next.js frontend and the Express API. The API runs through a Netlify Function and connects to Neon PostgreSQL.
- The backend separates Express setup in `src/app.ts` from server startup in `src/server.ts`. Endpoint definitions, request handlers and role checks live in `src/routes/`, `src/controllers/` and `src/middleware/`, respectively.

## Run locally

Use Node.js 22+ and PostgreSQL. Clone the frontend and backend repositories. Run the commands from their respective directories.

1. In the backend, run `npm ci` and copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to your development database, `FRONTEND_ORIGIN=http://localhost:3000` and `PORT=5000`. To seed local reviewer accounts, set `DEMO_ADMIN_PASSWORD`, `DEMO_SALES_PASSWORD` and `DEMO_CUSTOMER_PASSWORD` to distinct development passwords of at least 10 characters.
3. Run `npm run db:migrate`, `npm run db:seed` and `npm run dev` in the backend. The seed provides 12 products and, when the three demo passwords are configured, five leads, three orders and the local accounts `admin@virarorganics.test`, `sales@virarorganics.test` and `customer@virarorganics.test`.
4. In the frontend, set `NEXT_PUBLIC_API_URL=http://localhost:5000` in `.env`, then run `npm ci` and `npm run dev`. Open the [local storefront](http://localhost:3000/) or [local admin dashboard](http://localhost:3000/admin/dashboard).
5. If you configure a delivery PIN allowlist, use the same `DELIVERY_PIN_CODES` in both apps. The assessment accepts any valid Indian PIN by default.

The backend migration sets up coupon offers, including `8JD33` for 20% off. Customers can find codes at `/coupon-offers` and apply them at checkout. Admins manage codes and discount percentages at `/admin/coupons`.

Admins manage Popular picks and Today’s top deals at `/admin/homepage-products`. Each section starts in Automatic mode. In Manual mode, select products, arrange them in display order and save the section.

### Deployment configuration

The frontend repository’s Netlify production config points to the live API. To override it, set `NEXT_PUBLIC_API_URL` to the backend HTTPS origin. On the backend site, set `FRONTEND_ORIGIN` to the storefront HTTPS origin and keep `DATABASE_URL` and payment credentials in Netlify’s environment settings. Configure the optional `GEOAPIFY_API_KEY` on the relevant site for geocoding. Seed password variables are only needed when creating or updating local demo accounts through the seed script.

## Razorpay Test Mode

Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in the backend environment using a Razorpay **Test Mode** key pair. Enable automatic capture. Set `RAZORPAY_WEBHOOK_SECRET` to the webhook signing secret and point Razorpay at a reachable HTTPS URL ending in `/api/payments/razorpay/webhook`. Subscribe to `payment.captured`. The [production webhook endpoint](https://organicbackend.netlify.app/api/payments/razorpay/webhook) accepts signed POST requests. For local testing, direct a development HTTPS tunnel to the Express port. Restart the backend after changing these values. COD remains available independently. [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)

## Database

| Tables | Purpose |
| --- | --- |
| `categories`, `products` | Catalog, public visibility, prices and available stock. Deleted products are archived so order and lead references remain valid. |
| `accounts`, `account_sessions` | Customer and staff identities, password hashes, roles and expiring sessions. |
| `store_orders` | Customer ownership, delivery details, item snapshots, totals in paise, fulfillment status, inventory reservation, and Razorpay references. |
| `leads`, `lead_notes` | Enquiry details, activity status, follow-up date, and staff-attributed notes. |
| `website_content`, `website_logo`, `storefront_settings` | Announcements and banners, custom logo, and category display settings. |

Dashboard dates and follow-up dates use Asia/Kolkata. Monthly revenue counts recorded payments on non-cancelled orders in the current month. New leads counts enquiries with status New. For COD orders, the staff action **Paid** records cash collection. Online orders become **Paid** when Razorpay confirms capture.

## Problem 1 — Two customers want the last item

Checkout locks the relevant PostgreSQL product rows using `SELECT … FOR UPDATE` in product-ID order. Inside that transaction, it validates stock, computes the order total from catalog prices, reserves stock by reducing available quantity, and inserts the order. A second checkout waits for the first transaction and then reads the updated quantity. It receives a stock error if the first order took the last unit. The reservation applies to COD and online orders. A transaction-scoped lock and unique checkout key prevent a browser retry from reserving the same order twice.

Cancelling an order locks that order and restores stock in the same transaction that changes its status. A retry sees the already-cancelled state and leaves stock unchanged. An unpaid online order holds its stock until it is paid or an admin cancels it.

## Problem 2 — Payment captured after the browser closes

The webhook verifies Razorpay’s signature against the raw request body. The browser callback separately verifies its order/payment signature and queries Razorpay to confirm capture. Both paths use the same database update, which locks the order, compares the gateway order reference, currency and amount, and records the payment ID once. Concurrent callbacks and repeated deliveries return the already-recorded payment without reserving stock again. My Orders also offers a manual status check for pending payments. [Razorpay webhook validation](https://razorpay.com/docs/webhooks/validate-test/)

If a payment is captured after cancellation, the dashboard displays **Refund required** and the order stays cancelled. The released stock remains available to other customers.

## Verification

- The Netlify storefront, admin route and backend health endpoint returned HTTP 200. The live frontend rendered banners and catalog pages, and the admin route directed guests to sign in.
- Local checks covered role-restricted API access, COD order creation, duplicate checkout retries, stock deduction, My Orders, bulk enquiry persistence, and signed webhook handling. Razorpay capture was simulated separately.
- Frontend checks are `npm run lint` and `npm run build`. Backend check is `npm run typecheck`.
- For a last-unit test, give a test product one unit and submit two checkouts from different customer accounts at the same time. One should succeed. Cancel the successful order twice and check that only one unit is restored.
- For an end-to-end Razorpay test, complete a Test Mode payment, close the storefront before its callback, then confirm the signed webhook marks the order Paid. Replay the event to confirm the order is updated once.
- To check CRM permissions, submit a bulk enquiry, sign in as Sales Executive and set its follow-up date to today. Confirm it appears under **Today’s Follow-ups** and that admin products, orders and dashboard APIs return HTTP 403 for that account.

## Written answers

### A. GoDaddy domain, Hostinger email lands in spam

1. Check the domain’s authoritative nameservers and edit records in that DNS provider’s zone.
2. Check the mailbox plan and add the Hostinger MX records from hPanel for incoming mail.
3. Publish one SPF record that includes Hostinger and any other authorized sender.
4. Add the DKIM records Hostinger supplies and verify outbound messages are signed.
5. Add DMARC with reporting, verify From-domain alignment, then tighten the policy after reviewing reports.
6. Send test messages to Gmail and Outlook. Inspect the authentication headers and check bounce patterns, sending volume and domain reputation. [Hostinger Mail DNS records](https://www.hostinger.com/support/8671319-set-up-a-domain-for-hostinger-email-manually/)

### B. 502 Bad Gateway during a sale

1. Confirm the affected paths from an external connection and record the start time and error rate.
2. Check gateway logs and correlation IDs, then call the upstream health endpoint directly from the gateway environment.
3. Check process health, CPU, memory, disk, and database connections. Look for recent changes, upstream resets and timeouts.
4. If the failure follows a release, roll back to the last healthy version. If evidence points to overload, scale the constrained service or temporarily limit traffic.
5. Verify that browsing, checkout and webhook processing have recovered. Reconcile pending payments before attempting any checkout replay.
6. Share the impact and recovery timeline, then add monitoring for the actual failure mode and load-test checkout before the next sale.

### C. What I would improve with more time

1. Add timed reservation expiry with gateway reconciliation so abandoned checkouts release inventory automatically.
2. Add a managed refund workflow and audit trail for captured payments on cancelled orders.
3. Add verified email, password reset and stronger staff authentication.
4. Add filterable order and enquiry lists, pagination and automated follow-up reminders.
5. Add CI that runs PostgreSQL concurrency tests and Razorpay webhook contract tests on every change.
6. Complete the live Test Mode capture check with the storefront closed and verify that Razorpay delivers the webhook to the hosted API.

## Five-minute walkthrough

The recording link is supplied separately with the submission.

- **0:00–0:55** Browse/search the catalog, open a product, and sign in as a customer.
- **0:55–1:55** Place a COD order, then show a Test Mode online order and payment status in My Orders.
- **1:55–2:45** Open the admin dashboard, change fulfillment status, cancel an order and show the returned stock.
- **2:45–3:35** Submit a bulk enquiry and sign in as Sales Executive. Update its status, follow-up date and notes, then show the restricted navigation.
- **3:35–5:00** Explain the last-unit row locks, the order idempotency key, and why the signed webhook still updates the order after the customer leaves.
