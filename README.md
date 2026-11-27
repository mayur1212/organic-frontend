# Virar Organics assessment

FreshBasket is the storefront brand for this Virar Organics assessment. Customers can browse the catalog, create an account, place orders using Cash on Delivery or Razorpay Test Mode, and send bulk enquiries. Staff use the existing admin layout for product inventory, orders and enquiry follow-ups.

## Stack

- Next.js App Router, React, TypeScript, Redux for the local cart, and the existing storefront styles.
- Express, TypeScript, Zod, PostgreSQL and bcrypt. Next.js route handlers forward the HttpOnly session cookie to Express as a bearer token. The database stores token hashes and expiration times.
- Razorpay Standard Checkout in Test Mode. Express handles both the checkout callback and signed webhooks.

## Run locally

Use Node.js 22+ and a PostgreSQL database. This workspace has sibling `ecommerce-frontend` and `ecommerce-backend` directories.

1. In the backend, install dependencies with `npm install`. Copy `.env.example` to `.env` if you are starting fresh.
2. Set `DATABASE_URL`, `FRONTEND_ORIGIN=http://localhost:3000` and `PORT=5000`. Set the three `DEMO_*_PASSWORD` variables to distinct passwords of at least 10 characters.
3. Run `npm run db:migrate`, `npm run db:seed` and `npm run dev` in the backend. The seed provides 12 catalog products, five leads, three orders, and the accounts below. Seed credentials can be changed by updating the variables and rerunning the seed on the assessment database.
4. In the frontend, set `NEXT_PUBLIC_API_URL=http://localhost:5000` in `.env`, then run `npm install` and `npm run dev`. Open [Storefront](http://localhost:3000), [Sign in](http://localhost:3000/my-account?signin=1), or [Bulk order enquiry](http://localhost:3000/bulk-enquiry).
5. If you configure a delivery PIN allowlist, use the same `DELIVERY_PIN_CODES` in both apps. The assessment accepts any valid Indian PIN by default.

| Role | Email | Password variable in backend `.env` | Access |
| --- | --- | --- | --- |
| Admin | `admin@virarorganics.test` | `DEMO_ADMIN_PASSWORD` | Dashboard, products and inventory, orders, leads, and website settings |
| Sales Executive | `sales@virarorganics.test` | `DEMO_SALES_PASSWORD` | Leads and today’s follow-ups |
| Customer | `customer@virarorganics.test` | `DEMO_CUSTOMER_PASSWORD` | Store, checkout, own orders and enquiry form |

All three roles can use the storefront sign-in popup from the profile icon. Use the **value** of the matching password variable from `../ecommerce-backend/.env`. If you change a seeded password, run `npm run db:seed` from the backend to update the stored password hash.

Use a separate browser profile or sign out when switching roles. The server checks role membership and customer order ownership for every protected API request. New registrations always receive the customer role. Orders created before accounts were added stay visible to admins and are not claimed based on an unverified phone number.

## Razorpay Test Mode

Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in the backend environment using a Razorpay **Test Mode** key pair. Enable automatic capture. Set `RAZORPAY_WEBHOOK_SECRET` to the webhook signing secret and point Razorpay at a reachable HTTPS URL ending in `/api/payments/razorpay/webhook`. Subscribe to `payment.captured`. For local testing, direct a development HTTPS tunnel to the Express port. Restart the backend after changing these values. COD remains available independently. [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)

## Database

| Tables | Purpose |
| --- | --- |
| `categories`, `products` | Catalog, public visibility, prices and available stock. Deleted products are archived so order and lead references remain valid. |
| `accounts`, `account_sessions` | Customer and staff identities, password hashes, roles and expiring sessions. |
| `store_orders` | Customer ownership, delivery details, item snapshots, totals in paise, fulfillment status, inventory reservation, and Razorpay references. |
| `leads`, `lead_notes` | Enquiry details, activity status, follow-up date, and staff-attributed notes. |
| `website_content`, `storefront_settings` | Existing storefront content and category display settings. |

Dashboard dates and follow-up dates use Asia/Kolkata. Monthly revenue counts recorded payments on non-cancelled orders in the current month. New leads counts enquiries with status New. For COD orders, the staff action **Paid** records cash collection. Online orders become **Paid** when Razorpay confirms capture.

## Problem 1 — Two customers want the last item

Checkout locks the relevant PostgreSQL product rows using `SELECT … FOR UPDATE` in product-ID order. Inside that transaction, it validates stock, computes the order total from catalog prices, reserves stock by reducing available quantity, and inserts the order. A second checkout waits for the first transaction and then reads the updated quantity. It receives a stock error if the first order took the last unit. The reservation applies to COD and online orders. A transaction-scoped lock and unique checkout key prevent a browser retry from reserving the same order twice.

Cancelling an order locks that order and restores stock in the same transaction that changes its status. A retry sees the already-cancelled state and leaves stock unchanged. An unpaid online order holds its stock until it is paid or an admin cancels it.

## Problem 2 — Payment captured after the browser closes

The webhook verifies Razorpay’s signature against the raw request body. The browser callback separately verifies its order/payment signature and queries Razorpay to confirm capture. Both paths use the same database update, which locks the order, compares the gateway order reference, currency and amount, and records the payment ID once. Concurrent callbacks and repeated deliveries return the already-recorded payment without reserving stock again. My Orders also offers a manual status check for pending payments. [Razorpay webhook validation](https://razorpay.com/docs/webhooks/validate-test/)

If a payment is captured after cancellation, the dashboard displays **Refund required** and the order stays cancelled. The released stock remains available to other customers.

## Verification

- Frontend: `npm run lint` and `npm run build`. Backend: `npm run typecheck`.
- Register a customer, place a COD order, and sign in again in a fresh browser to see it in My Orders.
- Set a test product to one unit and submit two different customer checkouts together. One should succeed. Cancel that order twice and confirm the product returns to one available unit.
- With Razorpay Test Mode and a reachable webhook configured, pay and close the tab before the storefront callback. Confirm the webhook marks the order Paid and replay the webhook to confirm it records only once.
- Submit a bulk enquiry, sign in as Sales Executive, add a note, and set the follow-up date to today. Confirm it appears under **Today’s follow-ups**. Requests by Sales Executive to admin products, orders and dashboard APIs should return 403.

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
6. Test Mode order creation was checked against Razorpay. End-to-end gateway capture still needs a reachable webhook and a completed test payment.

## Five-minute walkthrough outline

- **0:00–0:55** Browse/search the catalog, open a product, and sign in as a customer.
- **0:55–1:55** Place a COD order, then show a Test Mode online order and payment status in My Orders.
- **1:55–2:45** Open the admin dashboard, change fulfillment status, cancel an order and show the returned stock.
- **2:45–3:35** Submit a bulk enquiry and sign in as Sales Executive. Update its status, follow-up date and notes, then show the restricted navigation.
- **3:35–5:00** Explain the last-unit row locks, the order idempotency key, and why the signed webhook still updates the order after the customer leaves.
