"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { maxGalleryImages, type AdminProduct, type Category } from "@/lib/catalog";
import { manageProducts } from "@/lib/product-actions";
import { money } from "./storefront";
import { ShopDialog } from "./shop-dialog";
import { ImageField, readImage } from "./store-image-field";

export function ProductManagement({ categories, inventory }: { categories: Category[]; inventory: boolean }) {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [draft, setDraft] = useState<AdminProduct | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [popularOnly, setPopularOnly] = useState(false);
  const product = draft === "new" ? undefined : draft ?? undefined;
  const categoryOptions = categories.filter((category) => category.id !== "offers");
  const visibleProducts = popularOnly ? products.filter((item) => item.popular) : products;

  useEffect(() => {
    let mounted = true;
    manageProducts({ type: "list" }).then((result) => {
      if (!mounted) return;
      if (result.products) setProducts(result.products);
      if (result.error) setError(result.error);
    }).catch(() => {
      if (mounted) setError("Could not load products.");
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, [attempt]);

  function edit(next: AdminProduct | "new") {
    setDraft(next);
    setError("");
    setNotice("");
  }

  function closeEditor() {
    if (busy) return;
    setDraft(null);
    setError("");
  }

  function applyProduct(updated: AdminProduct) {
    setProducts((current) => [...current.filter((item) => item.id !== updated.id), updated]
      .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id)));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const value = (field: string) => String(form.get(field) ?? "").trim();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const imageUrl = await readImage(form, "imageUrl", product?.imageUrl ?? "");
      const galleryImages = (await Promise.all(Array.from({ length: maxGalleryImages }, (_, index) =>
        readImage(form, `galleryImage${index}`, product?.galleryImages?.[index] ?? ""),
      ))).filter(Boolean);
      const result = await manageProducts({ type: product ? "update" : "create", product: {
        id: product?.id ?? "", name: value("name"), category: value("category"), size: value("size"),
        price: Number(value("price")), mrp: Number(value("mrp")), stock: Number(value("stock")),
        expectedStock: product && Number(value("stock")) !== product.stock ? product.stock : undefined,
        position: Number(value("position")), imageUrl, galleryImages, active: form.has("active"), popular: form.has("popular"),
      } });
      if (!result.product) {
        setError(result.error || "Could not save the product.");
        return;
      }
      applyProduct(result.product);
      setDraft(null);
      setNotice("Product saved.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the product.");
    } finally {
      setBusy(false);
    }
  }

  async function change(item: AdminProduct, operation: "delete" | "unpublish") {
    if (busy || (operation === "delete" && !window.confirm(`Delete “${item.name}” from the catalog?`))) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await manageProducts(operation === "delete"
        ? { type: "delete", id: item.id }
        : { type: "update", product: { ...item, active: false, imageUrl: item.imageUrl ?? "" } });
      if (result.error) {
        setError(result.error);
        return;
      }
      if (operation === "delete") setProducts((current) => current.filter((entry) => entry.id !== item.id));
      else if (result.product) applyProduct(result.product);
      if (product?.id === item.id) setDraft(null);
      setNotice(operation === "delete" ? "Product deleted." : "Product unpublished.");
    } catch {
      setError("Could not update the product.");
    } finally {
      setBusy(false);
    }
  }

  return <section>
    {!inventory && <div className="section-head website-section-head">
      <div className="inline">
        <label className="inline"><input type="checkbox" checked={popularOnly} onChange={(event) => setPopularOnly(event.target.checked)} /> Automatic Popular picks only</label>
        <Link href="/admin/homepage-products" className="outline">Manage homepage products</Link>
      </div>
      <button type="button" className="primary" disabled={loading || busy || !categoryOptions.length} onClick={() => edit("new")}>Add product</button>
    </div>}
    <p role="status">{notice}</p>
    {!draft && error && <div className="inline"><p role="alert">{error}</p>
      <button type="button" className="outline" disabled={loading || busy} onClick={() => {
        setError("");
        setLoading(true);
        setAttempt((current) => current + 1);
      }}>Reload products</button>
    </div>}
    {draft && <ShopDialog className="product-editor-dialog" titleId="product-editor-title" onDismiss={closeEditor}>
      <form className="stack" key={product?.id ?? "new"} onSubmit={save}>
        <div className="product-editor-head">
          <h2 id="product-editor-title">{product ? "Edit product" : "Add product"}</h2>
          <button className="dialog-close" type="button" onClick={closeEditor} disabled={busy} aria-label="Close product form">×</button>
        </div>
        <div className="product-editor-fields stack">
          <div className="website-field-grid">
            <label>Product name<input name="name" required maxLength={160} defaultValue={product?.name} /></label>
            <label>Category<select name="category" required defaultValue={categoryOptions.some((item) => item.id === product?.category) ? product?.category : ""}>
              <option value="" disabled>Choose a category</option>
              {categoryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label>
            <label>Pack size<input name="size" defaultValue={product?.size} maxLength={100} required /></label>
            <label>MRP (₹)<input name="mrp" type="number" min="0" step="0.01" defaultValue={product?.mrp} required /></label>
            <label>Selling price (₹)<input name="price" type="number" min="0" step="0.01" defaultValue={product?.price} required /></label>
            <label>Stock quantity<input name="stock" type="number" min="0" defaultValue={product?.stock ?? 0} required /></label>
            <label>Display order<input name="position" type="number" min="0" max="999999" defaultValue={product?.position ?? Math.min(999999, (products.at(-1)?.position ?? -1) + 1)} required /></label>
          </div>
          <ImageField name="imageUrl" label="Main product photo" value={product?.imageUrl ?? ""} />
          <details className="stack" open={Boolean(product?.galleryImages?.length)}>
            <summary>Additional product photos (up to {maxGalleryImages})</summary>
            <div className="website-field-grid">
              {Array.from({ length: maxGalleryImages }, (_, index) => <ImageField
                key={index} name={`galleryImage${index}`} label={`Photo ${index + 2}`}
                value={product?.galleryImages?.[index] ?? ""} />)}
            </div>
          </details>
          <label className="inline"><input type="checkbox" name="active" defaultChecked={product?.active ?? true} /> Publish to storefront</label>
          <label className="inline"><input type="checkbox" name="popular" defaultChecked={product?.popular ?? false} /> Include in automatic Popular picks</label>
        </div>
        <div className="product-editor-actions stack">
          {error && <p role="alert">{error}</p>}
          <div className="inline">
            <button className="outline" type="button" disabled={busy} onClick={closeEditor}>Cancel</button>
            <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
          </div>
        </div>
      </form>
    </ShopDialog>}
    {loading ? <p role="status">Loading products…</p> : visibleProducts.length > 0
      ? <div className="panel table-wrap"><table>
        <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Status</th><th>Automatic Popular picks</th><th>Actions</th></tr></thead>
        <tbody>{visibleProducts.map((item) => <tr key={item.id}>
          <td>{item.name}</td><td>{money(item.price)}</td><td>{item.stock}</td><td>{item.active ? "Published" : "Draft"}</td><td>{item.popular ? "Yes" : "No"}</td>
          <td><div className="inline">
            <button type="button" className="outline" disabled={busy} aria-label={`Edit ${item.name}`} onClick={() => edit(item)}>Edit</button>
            {!inventory && item.active && <button type="button" className="outline" disabled={busy} onClick={() => change(item, "unpublish")}>Unpublish</button>}
            {!inventory && <button type="button" className="outline" disabled={busy} aria-label={`Delete ${item.name}`} onClick={() => change(item, "delete")}>Delete</button>}
          </div></td>
        </tr>)}</tbody>
      </table></div> : !error && <p>{popularOnly ? "No products are marked for automatic Popular picks." : "No products yet."}</p>}
  </section>;
}
