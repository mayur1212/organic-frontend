"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { shop, type Category } from "@/lib/catalog";
import { signInPath, apiRequest, type Account, type StaffAccount } from "@/lib/account";
import { LeadManagement } from "./lead-management";
import { orderRequest, type ServerOrder } from "@/lib/orders";
import { money } from "./storefront";
import { ProductManagement } from "./product-management";
import { CategoryManagement } from "./category-management";
import { CouponManagement } from "./coupon-management";
import { HomepageProductManagement } from "./homepage-product-management";
import { WebsiteManagement } from "./website-management";
import { StaffManagement } from "./staff-management";

const pageLabels: Record<string, string> = {
  "website-management": "Website Management",
  "category-home-section": "Category Home Section",
  "homepage-products": "Homepage Products",
  "change-password": "Staff Users",
  coupons: "Coupons",
};

function nextStatuses(order: ServerOrder) {
  switch (order.status) {
    case "Pending": return order.payment === "Cash on delivery" ? ["Paid", "Cancelled"] : ["Cancelled"];
    case "Paid":
    case "Processing":
    case "Packed": return ["Shipped", "Cancelled"];
    case "Shipped": return ["Delivered", "Cancelled"];
    case "Paid · Stock review": return ["Cancelled"];
    default: return [];
  }
}

type Summary = { ordersToday: number; revenueThisMonth: number; newLeads: number; publishedProducts: number };

function OrderManagement({ dashboard }: { dashboard: boolean }) {
  const [orders, setOrders] = useState<ServerOrder[] | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const refresh = () => Promise.all([
      orderRequest<{ orders: ServerOrder[] }>("/admin"),
      dashboard ? apiRequest<{ summary: Summary }>("crm/summary") : null,
    ]).then(([{ orders }, result]) => {
      if (active) { setOrders(orders); setSummary(result?.summary ?? null); setError(""); }
    }).catch((error: Error) => { if (active) setError(error.message); });
    void refresh();
    const interval = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(interval); };
  }, [dashboard]);

  async function updateStatus(id: string, status: string) {
    if (status === "Cancelled" && !window.confirm("Cancel this order and return its reserved stock?")) return;
    setBusy(true);
    setError("");
    try {
      const { order } = await orderRequest<{ order: ServerOrder }>("/admin", { id, status });
      setOrders((current) => current?.map((entry) => entry.id === order.id ? order : entry) ?? null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update the order.");
    } finally {
      setBusy(false);
    }
  }

  if (!orders || (dashboard && !summary)) return <p role={error ? "alert" : "status"}>{error || (dashboard ? "Loading dashboard…" : "Loading orders…")}</p>;

  if (dashboard && summary) {
    const stats = [
      ["Orders today", summary.ordersToday],
      ["Revenue this month", money(summary.revenueThisMonth)],
      ["New leads", summary.newLeads],
      ["Published products", summary.publishedProducts],
    ];
    return <>
      {error && <p role="alert">{error}</p>}
      <div className="stats">{stats.map(([title, value]) => <section className="panel" key={title}>
        <p>{title}</p><h2>{value}</h2>
      </section>)}</div>
      <section className="panel admin-recent">
        <div className="section-head"><h2>Recent orders</h2><Link href="/admin/orders" className="outline">All orders <span aria-hidden="true">→</span></Link></div>
        {orders.length === 0 ? <p>No orders yet.</p> : <div className="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Fulfillment</th><th>Payment</th><th>Total</th></tr></thead>
            <tbody>{orders.slice(0, 5).map((order) => <tr key={order.id}>
              <td><strong title={order.id}>#{order.id.slice(-8).toUpperCase()}</strong>
                {order.gatewayOrderId && <small className="admin-order-ref">Razorpay<br />{order.gatewayOrderId}</small>}
              </td>
              <td>{order.customerName || "—"}</td>
              <td>{new Date(order.date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" })}</td>
              <td><span className="admin-status" data-status={order.status}>{order.status}</span></td>
              <td>{order.payment}<small>{order.paymentStatus}</small></td>
              <td><strong>{money(order.total)}</strong></td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>
    </>;
  }

  return <>
    {error && <p role="alert">{error}</p>}
    {orders.length === 0 && <p>No orders yet.</p>}
    <div className="admin-orders-list">
      {orders.map((order) => {
        const address = order.address.startsWith(order.customerName + ", ") ? order.address.slice(order.customerName.length + 2) : order.address;
        const availableStatuses = nextStatuses(order);
        return <article className="panel order-detail" key={order.id}>
          <div className="order-detail-header">
            <div>
              <h2>Order #{order.id.slice(-8).toUpperCase()}</h2>
              <time dateTime={order.date}>{new Date(order.date).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</time>
            </div>
            <span className="admin-status" data-status={order.status}>{order.status}</span>
          </div>
          <div className="order-detail-grid">
            <section className="stack">
              <h3>Customer &amp; delivery</h3>
              {order.customerName && <strong>{order.customerName}</strong>}
              <p>{address}</p>
              <p>+91 {order.phone}</p>
            </section>
            <section className="stack">
              <h3>Items</h3>
              <ul className="order-detail-items">{order.items.map((item) => <li key={item.id}>
                <span>{item.name} <small>× {item.quantity}</small></span><strong>{money(item.unitPrice * item.quantity / 100)}</strong>
              </li>)}</ul>
            </section>
            <section className="stack">
              <h3>Payment</h3>
              <p>{order.payment} · {order.paymentStatus}</p>
              {order.gatewayOrderId && <p className="order-detail-reference"><small>Razorpay Order ID</small><code>{order.gatewayOrderId}</code></p>}
              {order.gatewayPaymentId && <p className="order-detail-reference"><small>Razorpay Payment ID{order.gatewayMethod ? " · " + order.gatewayMethod : ""}</small><code>{order.gatewayPaymentId}</code></p>}
              {order.paidAt && <p><small>Recorded {new Date(order.paidAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</small></p>}
              {order.paymentStatus === "Refund required" && <p>Refund this captured payment in Razorpay.</p>}
            </section>
          </div>
          <div className="order-detail-footer">
            <div className="order-detail-totals">
              <span>Subtotal <b>{money(order.subtotal / 100)}</b></span>
              <span>Delivery <b>{money(order.shipping / 100)}</b></span>
              <span>Discount <b>{money(order.discount / 100)}</b></span>
              <strong>Total {money(order.total)}</strong>
            </div>
            {availableStatuses.length > 0 && <label>Fulfillment status
              <select value={order.status} disabled={busy} onChange={(event) => void updateStatus(order.id, event.target.value)}>
                {[order.status, ...availableStatuses].map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>}
          </div>
        </article>;
      })}
    </div>
  </>;
}

export function Admin({ page, account, categories = [], staffAccounts = null }: {
  page: string; account: Account; categories?: Category[]; staffAccounts?: StaffAccount[] | null;
}) {
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  async function signOut() {
    setSigningOut(true);
    setError("");
    try {
      await apiRequest("account/logout", "POST");
      window.location.replace(signInPath);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Sign-out failed.");
      setSigningOut(false);
    }
  }

  const pages = account.role === "sales" ? ["leads"] : ["dashboard", "change-password", "products", "inventory", "homepage-products", "orders", "coupons", "leads", "website-management", "category-home-section"];
  return <div className="admin-shell">
    <aside className="admin-nav">
      <Link className="admin-brand" href={account.role === "sales" ? "/admin/leads" : "/admin/dashboard"}>
        <span className="admin-brand-mark" aria-hidden="true">✿</span><strong>{shop.name} Staff</strong>
      </Link>
      <nav aria-label="Staff navigation">{pages.map((name) => <Link key={name} href={"/admin/" + name} aria-current={name === page ? "page" : undefined}>
        {pageLabels[name] ?? name}
      </Link>)}</nav>
    </aside>
    <main className="admin-main">
      <header className="admin-heading">
        <h1>{pageLabels[page] ?? page}</h1>
        <details className="admin-profile"
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && event.currentTarget.open) {
              event.currentTarget.querySelector("summary")?.focus();
              event.currentTarget.open = false;
            }
          }}>
          <summary aria-label="Profile">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="8" r="3" /><path d="M5 20v-1a7 7 0 0 1 14 0v1" />
            </svg>
            <span className="admin-profile-role">{account.role === "sales" ? "Sales Executive" : "Admin"}</span>
            <span className="admin-profile-chevron" aria-hidden="true" />
          </summary>
          <div className="admin-profile-dropdown">
            <div className="admin-profile-details"><strong>{account.name}</strong><small>{account.email}</small></div>
            <button type="button" disabled={signingOut} onClick={() => void signOut()}>{signingOut ? "Logging out…" : "Logout"}</button>
          </div>
        </details>
      </header>
      {error && <p role="alert">{error}</p>}
      {page === "leads" && <LeadManagement />}
      {page === "coupons" && <CouponManagement />}
      {page === "website-management" && <WebsiteManagement />}
      {page === "category-home-section" && <CategoryManagement />}
      {page === "homepage-products" && <HomepageProductManagement />}
      {page === "change-password" && <StaffManagement initialAccounts={staffAccounts} adminId={account.id} />}
      {(page === "dashboard" || page === "orders") && <OrderManagement dashboard={page === "dashboard"} />}
      {(page === "products" || page === "inventory") && <ProductManagement key={page} categories={categories} inventory={page === "inventory"} />}
    </main>
  </div>;
}
