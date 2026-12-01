"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { manageCoupons, type CouponOperation } from "@/lib/coupon-actions";
import type { Coupon } from "@/lib/coupons";

export function CouponManagement() {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [editing, setEditing] = useState<Coupon>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    void manageCoupons({ type: "list" }).then((result) => {
      if ("coupons" in result) {
        setCoupons(result.coupons);
        setError("");
      } else {
        setError("error" in result ? result.error : "Coupons could not be loaded.");
      }
    }).catch(() => {
      setError("Coupons could not be loaded. Try again.");
    });
  }, []);

  useEffect(load, [load]);

  async function change(operation: Exclude<CouponOperation, { type: "list" }>) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const result = await manageCoupons(operation);
      if ("saved" in result) {
        const { saved } = result;
        setCoupons((current) => [...(current ?? []).filter(({ id }) => id !== saved.id), saved]);
        setEditing(undefined);
        setNotice(`Coupon ${saved.code} saved.`);
        return true;
      }
      if ("deleted" in result) {
        setCoupons((current) => (current ?? []).filter(({ id }) => id !== result.deleted));
        if (editing?.id === result.deleted) setEditing(undefined);
        setNotice("Coupon deleted.");
        return true;
      }
      setError("error" in result ? result.error : "The coupon could not be saved.");
    } catch {
      setError("The coupon request failed. Try again.");
    } finally {
      setBusy(false);
    }
    return false;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const saved = await change({
      type: "save",
      id: editing?.id,
      fields: { code: String(fields.get("code")).trim(), discountPercent: Number(fields.get("discountPercent")) },
    });
    if (saved) form.reset();
  }

  function edit(coupon?: Coupon) {
    setEditing(coupon);
    setNotice("");
    setError("");
  }

  const sorted = coupons && [...coupons].sort((a, b) => b.discountPercent - a.discountPercent || a.code.localeCompare(b.code));
  return <div className="coupon-management">
    <form key={editing?.id ?? "new"} className="panel stack" onSubmit={save}>
      <h2>{editing ? "Edit coupon" : "Add coupon"}</h2>
      <div className="coupon-admin-fields">
        <label>Coupon code
          <input name="code" defaultValue={editing?.code} required maxLength={32} pattern="[A-Za-z0-9_\-]{1,32}"
            autoComplete="off" autoFocus={Boolean(editing)} aria-describedby="coupon-code-help" />
          <small id="coupon-code-help">Letters, numbers, hyphens and underscores.</small>
        </label>
        <label>Discount percentage
          <input name="discountPercent" type="number" inputMode="numeric" min={1} max={100} step={1}
            defaultValue={editing?.discountPercent} required />
        </label>
      </div>
      <div className="inline">
        <button className="primary" disabled={busy || !coupons}>{editing ? "Save changes" : "Add coupon"}</button>
        {editing && <button type="button" className="outline" disabled={busy} onClick={() => edit()}>Cancel</button>}
      </div>
    </form>
    <p className="coupon-admin-feedback" role="status">{notice}</p>
    {error && <div className="coupon-admin-feedback inline">
      <p className="coupon-error" role="alert">{error}</p>
      {!coupons && <button type="button" className="outline" onClick={load}>Retry</button>}
    </div>}
    <section className="panel coupon-admin-list" aria-labelledby="coupon-list-heading">
      <h2 id="coupon-list-heading">Current coupons</h2>
      {sorted ? sorted.length ? <ul>
        {sorted.map((coupon) => <li key={coupon.id}>
          <div><strong>{coupon.code}</strong><small>{coupon.discountPercent}% off</small></div>
          <div className="inline">
            <button type="button" className="outline" aria-label={`Edit ${coupon.code}`} disabled={busy} onClick={() => edit(coupon)}>Edit</button>
            <button type="button" className="outline coupon-delete" aria-label={`Delete ${coupon.code}`} disabled={busy}
              onClick={() => {
                if (window.confirm(`Delete coupon ${coupon.code}?`)) void change({ type: "delete", id: coupon.id });
              }}>Delete</button>
          </div>
        </li>)}
      </ul> : <p>No coupons yet.</p> : !error && <p role="status">Loading coupons…</p>}
    </section>
  </div>;
}
