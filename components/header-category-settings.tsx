"use client";

import { useState, type FormEvent } from "react";
import { type Category } from "@/lib/catalog";
import { saveHeaderCategories } from "@/lib/category-actions";

type SavedSettings = { limit: number | null; categoryIds: string[] };

export function HeaderCategorySettings({ categories, limit, onSave }: {
  categories: Category[];
  limit: number | null;
  onSave: (settings: SavedSettings) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const max = Math.max(Math.min(categories.length, 999), limit ?? 0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const chosenLimit = form.get("headerLimit");
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await saveHeaderCategories(chosenLimit === "all" ? null : Number(chosenLimit), form.getAll("headerCategory").map(String));
      if (result.settings) {
        onSave(result.settings);
        setNotice("Header categories saved.");
      } else {
        setError(result.error || "Could not save header categories.");
      }
    } catch {
      setError("Could not save header categories.");
    } finally {
      setSaving(false);
    }
  }

  return <form className="panel stack header-category-settings" onSubmit={submit}>
    <h2>Header categories</h2>
    <div className="website-field-grid">
      <label>Number of category links
        <select name="headerLimit" defaultValue={limit ?? "all"}>
          <option value="all">All selected</option>
          <option value="0">None</option>
          {Array.from({ length: max }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
        </select>
      </label>
      <details className="header-category-picker">
        <summary>Choose categories</summary>
        <div className="header-category-options">
          {categories.length ? categories.map((item) => <label className="inline" key={item.id}>
            <input type="checkbox" name="headerCategory" value={item.id} defaultChecked={item.showInHeader} />
            {item.name}{!item.active && <small> (inactive)</small>}
          </label>) : <p>No categories yet.</p>}
        </div>
      </details>
    </div>
    <p>Active selections appear in category display order.</p>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <div><button className="primary" disabled={saving}>{saving ? "Saving…" : "Save header categories"}</button></div>
  </form>;
}
