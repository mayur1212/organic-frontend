"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { money } from "@/lib/catalog";
import { loadHomepageProducts, saveHomepageProducts } from "@/lib/homepage-product-actions";
import {
  homepageSectionLabels,
  type HomepageCatalogProduct,
  type HomepageProductEditor,
  type HomepageProductSelection,
  type HomepageSectionId,
} from "@/lib/homepage-products";

const sectionIds: HomepageSectionId[] = ["popular-picks", "top-deals"];
const selectionDescription = {
  "popular-picks": {
    automatic: "Shows published products marked for automatic Popular picks in catalog order.",
    manual: "Published products appear in the display order you save.",
  },
  "top-deals": {
    automatic: "Shows up to 12 in-stock products priced below MRP in catalog order.",
    manual: "Published products appear in your saved order while they are in stock and priced below MRP.",
  },
};

function hiddenReason(product: HomepageCatalogProduct, section: HomepageSectionId) {
  if (!product.published) return "Unpublished";
  if (section === "top-deals") {
    if (product.stock <= 0) return "Out of stock";
    if (product.price >= product.mrp) return "Needs a discount";
  }
  return null;
}

function ProductDetails({ product, section }: { product: HomepageCatalogProduct; section: HomepageSectionId }) {
  const reason = hiddenReason(product, section);
  return <div className="homepage-product-details">
    <strong>{product.name}</strong>
    <small>{product.category} · {product.size}</small>
    <small>{money(product.price)}{product.price < product.mrp && <> <del>{money(product.mrp)}</del></>} · {product.stock} in stock</small>
    {reason && <span className="homepage-product-status">{reason}</span>}
  </div>;
}

export function HomepageProductManagement() {
  const [editor, setEditor] = useState<HomepageProductEditor | null>(null);
  const [drafts, setDrafts] = useState<Partial<Record<HomepageSectionId, HomepageProductSelection>>>({});
  const [section, setSection] = useState<HomepageSectionId>("popular-picks");
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    loadHomepageProducts().then((result) => {
      if (!active) return;
      if ("editor" in result) setEditor(result.editor);
      else setError(result.error);
    }).catch(() => {
      if (active) setError("Could not load homepage products.");
    });
    return () => { active = false; };
  }, [attempt]);

  function reload() {
    setEditor(null);
    setDrafts({});
    setError("");
    setNotice("");
    setAttempt((current) => current + 1);
  }

  if (!editor) {
    return error ? <div className="inline">
      <p role="alert">{error}</p>
      <button type="button" className="outline" onClick={reload}>Reload homepage products</button>
    </div> : <p role="status">Loading homepage products…</p>;
  }

  const saved = editor.sections[section];
  const draft = drafts[section] ?? saved;
  const manual = draft.mode === "manual";
  const dirty = draft.mode !== saved.mode || draft.productIds.length !== saved.productIds.length
    || draft.productIds.some((id, index) => id !== saved.productIds[index]);
  const automaticIds = editor.automaticIds[section];
  const selected = new Set(draft.productIds);
  const byId = new Map(editor.products.map((product) => [product.id, product]));
  const ordered = (manual ? draft.productIds : automaticIds).flatMap((id) => {
    const product = byId.get(id);
    return product ? [product] : [];
  });
  const term = query.trim().toLowerCase();
  const choices = manual ? editor.products.filter((product) =>
    !selected.has(product.id) && [product.name, product.category, product.size].join(" ").toLowerCase().includes(term),
  ) : [];
  const eligible = ordered.filter((product) => !hiddenReason(product, section)).length;

  function updateDraft(changes: Partial<Pick<HomepageProductSelection, "mode" | "productIds">>) {
    setDrafts((current) => ({ ...current, [section]: { ...(current[section] ?? saved), ...changes } }));
    setNotice("");
  }

  function changeMode(mode: HomepageProductSelection["mode"]) {
    const firstManualSelection = mode === "manual" && !drafts[section] && !saved.productIds.length;
    updateDraft({ mode, productIds: firstManualSelection ? automaticIds : draft.productIds });
  }

  function move(id: string, direction: -1 | 1) {
    const index = draft.productIds.indexOf(id);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= draft.productIds.length) return;
    const productIds = [...draft.productIds];
    productIds.splice(index, 1);
    productIds.splice(nextIndex, 0, id);
    updateDraft({ productIds });
  }

  async function save() {
    if (!dirty || saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await saveHomepageProducts(section, draft);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setEditor((current) => current && { ...current, sections: { ...current.sections, [section]: result.selection } });
      setDrafts((current) => ({ ...current, [section]: undefined }));
      setNotice(`${homepageSectionLabels[section]} saved.`);
    } catch {
      setError("Could not save this section. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="homepage-product-editor">
    <nav className="homepage-product-tabs" aria-label="Homepage sections">
      {sectionIds.map((id) => <button key={id} type="button" className="outline" aria-pressed={section === id}
        disabled={saving} onClick={() => { setSection(id); setQuery(""); setError(""); setNotice(""); }}>
        {homepageSectionLabels[id]}
      </button>)}
    </nav>
    <div className="panel homepage-selection-settings">
      <label>Selection method
        <select value={draft.mode} disabled={saving}
          onChange={(event) => changeMode(event.target.value as HomepageProductSelection["mode"])}>
          <option value="automatic">Automatic</option>
          <option value="manual">Manual</option>
        </select>
      </label>
      <p>{selectionDescription[section][draft.mode]}</p>
    </div>
    {section === "top-deals" && !editor.dealsCategoryActive && <p className="panel">
      Publish the Top Offers category to display this section. <Link className="outline" href="/admin/category-home-section">Manage categories</Link>
    </p>}
    <div className="homepage-product-panels">
      {manual && <section className="panel homepage-product-panel" aria-labelledby="homepage-add-heading">
        <h2 id="homepage-add-heading">Add products</h2>
        <input className="homepage-product-search" type="search" aria-label="Search catalog products"
          placeholder="Search by name, category or size" value={query} onChange={(event) => setQuery(event.target.value)} />
        {choices.length ? <ul className="homepage-product-list" role="list">
          {choices.map((product) => <li className="homepage-product-row" key={product.id}>
            <ProductDetails product={product} section={section} />
            <button type="button" className="outline" disabled={saving} aria-label={`Add ${product.name}`}
              onClick={() => updateDraft({ productIds: [...draft.productIds, product.id] })}>Add</button>
          </li>)}
        </ul> : <p>{term ? "No available products match this search." : "There are no catalog products available to add."}</p>}
      </section>}
      <section className="panel homepage-product-panel" aria-labelledby="homepage-order-heading">
        <div className="homepage-product-panel-heading">
          <h2 id="homepage-order-heading">{manual ? "Display order" : "Automatic preview"}</h2>
          <small>{manual ? `${eligible} of ${ordered.length} eligible` : `${ordered.length} products`}</small>
        </div>
        {ordered.length ? <ol className="homepage-product-list" role="list">
          {ordered.map((product, index) => <li className="homepage-product-row" key={product.id}>
            <span className="homepage-product-position" aria-hidden="true">{index + 1}</span>
            <ProductDetails product={product} section={section} />
            {manual && <div className="inline homepage-product-order-actions">
              <button type="button" className="outline" aria-label={`Move ${product.name} up`} disabled={saving || index === 0}
                onClick={() => move(product.id, -1)}><FiChevronUp aria-hidden="true" /></button>
              <button type="button" className="outline" aria-label={`Move ${product.name} down`}
                disabled={saving || index === ordered.length - 1} onClick={() => move(product.id, 1)}><FiChevronDown aria-hidden="true" /></button>
              <button type="button" className="outline" disabled={saving} aria-label={`Remove ${product.name}`}
                onClick={() => updateDraft({ productIds: draft.productIds.filter((id) => id !== product.id) })}>Remove</button>
            </div>}
          </li>)}
        </ol> : <p>{manual ? "Add products to show this section on the homepage." : "No products match the automatic selection."}</p>}
      </section>
    </div>
    <div className="homepage-product-save">
      <button type="button" className="primary" disabled={saving || !dirty} onClick={() => void save()}>
        {saving ? "Saving…" : "Save section"}
      </button>
      {dirty && !saving && <small>Unsaved changes</small>}
      <p role="status">{notice}</p>
    </div>
    {error && <div className="inline homepage-product-error">
      <p role="alert">{error}</p>
      <button type="button" className="outline" disabled={saving} onClick={reload}>Reload saved settings</button>
    </div>}
  </div>;
}
