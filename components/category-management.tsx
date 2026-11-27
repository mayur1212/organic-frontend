"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { categoryHref, type Category } from "@/lib/catalog";
import { manageCategories } from "@/lib/category-actions";
import { HeaderCategorySettings } from "./header-category-settings";
import { ImageField, readImage } from "./store-image-field";

export function CategoryManagement() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [headerLimit, setHeaderLimit] = useState<number | null>(null);
  const [headerSettingsLoaded, setHeaderSettingsLoaded] = useState(false);
  const [draft, setDraft] = useState<Category | "new" | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const entry = draft === "new" ? undefined : draft ?? undefined;

  useEffect(() => {
    let mounted = true;
    manageCategories({ type: "list" }).then((result) => {
      if (!mounted) return;
      if (result.categories) {
        setCategories(result.categories);
        setHeaderLimit(result.headerLimit ?? null);
        setHeaderSettingsLoaded(true);
      }
      if (result.error) setError(result.error);
    }).catch(() => {
      if (mounted) setError("Could not load categories.");
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, [attempt]);

  function edit(next: Category | "new") {
    setError("");
    setNotice("");
    setDraft(next);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const value = (field: string) => String(form.get(field) ?? "").trim();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const [imageUrl, bannerUrl] = await Promise.all([
        readImage(form, "imageUrl", entry?.imageUrl ?? ""),
        readImage(form, "bannerUrl", entry?.bannerUrl ?? ""),
      ]);
      const result = await manageCategories({
        type: entry ? "update" : "create",
        category: {
          id: entry?.id ?? value("slug"), name: value("name"), description: value("description"), imageUrl, bannerUrl,
          brand: value("brand"), position: Number(value("position")), showOnHome: form.has("showOnHome"), active: form.has("active"),
        },
      });
      if (!result.category) {
        setError(result.error || "Could not save the category.");
        return;
      }
      const saved = result.category;
      setCategories((current) => [...current.filter((item) => item.id !== saved.id), saved]
        .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id)));
      setDraft(null);
      setNotice("Category saved.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the category.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(category: Category) {
    if (busy || !window.confirm(`Remove “${category.name}” from the dashboard and storefront?`)) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const result = await manageCategories({ type: "delete", id: category.id });
      if (result.error) {
        setError(result.error);
        return;
      }
      setCategories((current) => current.filter((item) => item.id !== category.id));
      if (entry?.id === category.id) setDraft(null);
      setNotice("Category deleted.");
    } catch {
      setError("Could not delete the category.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="website-management">
    <div className="section-head website-section-head">
      <Link className="outline" href="/categories">View storefront categories</Link>
      <button type="button" className="primary" disabled={loading || busy} onClick={() => edit("new")}>Add category</button>
    </div>
    <p role="status">{notice}</p>
    {error && <div className="inline">
      <p role="alert">{error}</p>
      {!draft && <button type="button" className="outline" disabled={loading || busy} onClick={() => {
        setError("");
        setLoading(true);
        setAttempt((current) => current + 1);
      }}>Reload categories</button>}
    </div>}
    {!loading && headerSettingsLoaded && <HeaderCategorySettings key={attempt} categories={categories} limit={headerLimit}
      onSave={({ limit, categoryIds }) => {
        const selected = new Set(categoryIds);
        setHeaderLimit(limit);
        setCategories((current) => current.map((item) => ({ ...item, showInHeader: selected.has(item.id) })));
      }} />}
    {draft && <form className="panel stack website-form" key={entry?.id ?? "new"} onSubmit={save}>
      <h2>{entry ? "Edit category" : "New category"}</h2>
      <div className="website-field-grid">
        <label>Category name<input name="name" maxLength={120} required defaultValue={entry?.name} /></label>
        <label>URL slug<input name="slug" required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" readOnly={Boolean(entry)}
          defaultValue={entry?.id} placeholder="fruits-and-vegetables" /></label>
      </div>
      <label>Description<textarea name="description" rows={3} maxLength={1000} defaultValue={entry?.description} /></label>
      <div className="website-field-grid">
        <ImageField name="imageUrl" label="Category tile image" value={entry?.imageUrl ?? ""} />
        <ImageField name="bannerUrl" label="Category page banner" value={entry?.bannerUrl ?? ""} />
        <label>Default brand<input name="brand" maxLength={120} defaultValue={entry?.brand} /></label>
        <label>Display order<input name="position" type="number" min="0" max="999999" required
          defaultValue={entry?.position ?? Math.min(999999, (categories.at(-1)?.position ?? -1) + 1)} /></label>
        <label className="inline"><input name="showOnHome" type="checkbox" defaultChecked={entry?.showOnHome ?? true} /> Show on homepage</label>
        <label className="inline"><input name="active" type="checkbox" defaultChecked={entry?.active ?? true} /> Active</label>
      </div>
      <div className="inline">
        <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save category"}</button>
        <button type="button" className="outline" disabled={busy} onClick={() => setDraft(null)}>Cancel</button>
      </div>
    </form>}
    {loading ? <p role="status">Loading categories…</p> : categories.length > 0
      ? <div className="panel table-wrap"><table>
        <thead><tr><th>Image</th><th>Category</th><th>Order</th><th>Homepage</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{categories.map((item) => <tr key={item.id}>
          <td>{item.imageUrl && <span className="website-banner-thumbnail" aria-hidden="true" style={{ backgroundImage: `url(${JSON.stringify(item.imageUrl)})` }} />}</td>
          <td>{item.active ? <Link href={categoryHref(item.id)}>{item.name}</Link> : item.name}<br /><small>{item.id}</small></td>
          <td>{item.position}</td><td>{item.showOnHome && item.active ? "Visible" : "Hidden"}</td><td>{item.active ? "Active" : "Inactive"}</td>
          <td><div className="inline">
            <button type="button" className="outline" disabled={busy} aria-label={`Edit ${item.name}`} onClick={() => edit(item)}>Edit</button>
            <button type="button" className="outline" disabled={busy} aria-label={`Delete ${item.name}`} onClick={() => remove(item)}>Delete</button>
          </div></td>
        </tr>)}</tbody>
      </table></div> : !error && <p>No categories yet.</p>}
  </section>;
}
