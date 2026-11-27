"use client";

import { useState, type FormEvent } from "react";
import { apiRequest, type Account } from "@/lib/account";
import type { Product } from "@/lib/catalog";

export function BulkEnquiry({ products, suggested, customer, embedded = false }: { products: Product[]; suggested?: string; customer: Account | null; embedded?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      await apiRequest("crm/enquiries", "POST", { ...Object.fromEntries(form), quantity: Number(form.get("quantity")) });
      setSent(true);
      setMessage("Enquiry received. Our sales team will contact you.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send your enquiry.");
    } finally {
      setBusy(false);
    }
  }

  return <section className={embedded ? "section bulk-enquiry" : "section bulk-enquiry bulk-enquiry-page"}>
    {embedded ? <h2>Bulk order enquiry</h2> : <h1>Bulk order enquiry</h1>}
    <div className="panel stack bulk-enquiry-panel">
      {message && <p className="bulk-enquiry-feedback" role={sent ? "status" : "alert"}>{message}</p>}
      {sent ? <button className="outline bulk-enquiry-reset" type="button" onClick={() => { setSent(false); setMessage(""); }}>Send another enquiry</button>
        : <form className="stack bulk-enquiry-form" onSubmit={submit}>
          <label>Name<input name="name" autoComplete="name" required maxLength={100} defaultValue={customer?.name} /></label>
          <label>Mobile number (+91)<input name="phone" autoComplete="tel-national" required type="tel" pattern="[6-9][0-9]{9}" defaultValue={customer?.phone} /></label>
          <label className="bulk-enquiry-wide">Email<input name="email" autoComplete="email" required type="email" maxLength={254} defaultValue={customer?.email} /></label>
          <label>Product<select name="productId" required defaultValue={products.some((product) => product.id === suggested) ? suggested : ""}>
            <option value="">Choose a product</option>
            {products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.size}</option>)}
          </select></label>
          <label>Quantity<input name="quantity" type="number" min="1" max="100000" required /></label>
          <label className="bulk-enquiry-wide"><span>Message <span className="bulk-enquiry-optional">(optional)</span></span><textarea name="message" rows={4} maxLength={2000} /></label>
          <button className="primary bulk-enquiry-submit bulk-enquiry-wide" type="submit" disabled={busy}>{busy ? "Sending…" : "Send enquiry"}</button>
        </form>}
    </div>
  </section>;
}
