"use client";

import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { manageWebsiteContent } from "@/lib/website-content-actions";
import { entriesForSection, newWebsiteEntry, websiteSections, type WebsiteEntry, type WebsiteSection } from "@/lib/website-content";

import { ImageField, isWebPath, readImage } from "./store-image-field";
import { WebsiteLogoManagement } from "./website-logo-management";

const tabs = [...websiteSections, { id: "logo", name: "Logo" }] as const;
type WebsiteTab = WebsiteSection | "logo";

export function WebsiteManagement() {
  const [websiteContent, setWebsiteContent] = useState<WebsiteEntry[]>([]);
  const [section, setSection] = useState<WebsiteTab>("announcement");
  const [draft, setDraft] = useState<WebsiteEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const entries = section === "logo" ? [] : entriesForSection(websiteContent, section);
  const sectionName = websiteSections.find((tab) => tab.id === section)?.name;
  const isAnnouncement = section === "announcement";

  useEffect(() => {
    let mounted = true;
    manageWebsiteContent({ type: "list" }).then((result) => {
      if (!mounted) return;
      if (result.entries) setWebsiteContent(result.entries);
      if (result.error) setError(result.error);
    }).catch(() => {
      if (mounted) setError("Could not load Website Management.");
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, [loadAttempt]);

  function showSection(next: WebsiteTab) {
    setSection(next);
    setDraft(null);
    setError("");
    setNotice("");
  }

  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = tabs.length;
    const next = { ArrowRight: (index + 1) % count, ArrowLeft: (index + count - 1) % count, Home: 0, End: count - 1 }[event.key];
    if (next === undefined || busy) return;
    event.preventDefault();
    const id = tabs[next].id;
    showSection(id);
    document.getElementById(`website-tab-${id}`)?.focus();
  }

  function edit(entry: WebsiteEntry) {
    setError("");
    setNotice("");
    setDraft(entry);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busy) return;
    const form = new FormData(event.currentTarget);
    const value = (field: string) => String(form.get(field) ?? "").trim();
    const title = isAnnouncement ? value("title") : sectionName ?? "Banner";
    const redirectUrl = value("redirectUrl");
    if (!title || (redirectUrl && !isWebPath(redirectUrl)) || (value("buttonText") && !redirectUrl)) {
      setError("Enter a title and give any button a valid site path or HTTP(S) redirect URL.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const [desktopImage, mobileImage] = draft.section === "announcement" ? ["", ""] : await Promise.all([
        readImage(form, "desktopImage", draft.desktopImage),
        readImage(form, "mobileImage", draft.mobileImage),
      ]);
      if (!isAnnouncement && !desktopImage && !mobileImage) {
        setError("Add a desktop or mobile image to save this banner.");
        return;
      }
      const entry: WebsiteEntry = {
        id: draft.id, section: draft.section, title, subtitle: "",
        description: "", desktopImage, mobileImage, buttonText: value("buttonText"), redirectUrl,
        backgroundColor: isAnnouncement ? value("backgroundColor") : draft.backgroundColor,
        textColor: isAnnouncement ? value("textColor") : draft.textColor,
        displayOrder: Number(value("displayOrder")), active: form.has("active"),
      };
      const result = await manageWebsiteContent({ type: "save", entry });
      if (result.entries) setWebsiteContent(result.entries);
      if (result.saved) {
        setDraft(null);
        setNotice("Saved to storefront.");
      }
      if (result.error) setError(result.error);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save this entry.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(entry: WebsiteEntry, label: string) {
    if (busy || !window.confirm(`Delete “${label}”?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await manageWebsiteContent({ type: "delete", id: entry.id });
      if (result.entries) setWebsiteContent(result.entries);
      if (result.saved) {
        if (draft?.id === entry.id) setDraft(null);
        setNotice("Entry deleted.");
      }
      if (result.error) setError(result.error);
    } catch {
      setError("Could not delete this entry.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="website-management">
    <div className="website-tabs" role="tablist" aria-label="Website content">
      {tabs.map((tab, index) => <button key={tab.id} type="button" role="tab" id={`website-tab-${tab.id}`}
        aria-selected={section === tab.id} aria-controls="website-panel" tabIndex={section === tab.id ? 0 : -1}
        disabled={busy} onClick={() => showSection(tab.id)} onKeyDown={(event) => navigateTabs(event, index)}>{tab.name}</button>)}
    </div>
    <section id="website-panel" role="tabpanel" aria-labelledby={`website-tab-${section}`}>
      {section === "logo" ? <WebsiteLogoManagement busy={busy} setBusy={setBusy} /> : <>
        <div className="section-head website-section-head">
          <h2>{sectionName}</h2>
          <button type="button" className="primary" disabled={busy || loading} onClick={() => edit(newWebsiteEntry(section, Math.min(999999, (entries.at(-1)?.displayOrder ?? 0) + 1)))}>Add {section === "announcement" ? "announcement" : "banner"}</button>
        </div>
        <p role="status">{notice}</p>
        {!draft && error && <div className="inline">
          <p role="alert">{error}</p>
          <button type="button" className="outline" disabled={loading || busy} onClick={() => {
            setError("");
            setLoading(true);
            setLoadAttempt((attempt) => attempt + 1);
          }}>Reload list</button>
        </div>}
        {draft && <form className="panel stack website-form" key={draft.id || `new-${section}`} onSubmit={save}>
          <h3>{draft.id ? "Edit entry" : "New entry"}</h3>
          {isAnnouncement
            ? <label>Title<textarea name="title" rows={2} maxLength={200} required defaultValue={draft.title} /></label>
            : <div className="website-field-grid">
              <ImageField name="desktopImage" label="Desktop Image" value={draft.desktopImage} />
              <ImageField name="mobileImage" label="Mobile Image" value={draft.mobileImage} />
            </div>}
          <div className="website-field-grid">
            {isAnnouncement && <label>Button Text<input name="buttonText" maxLength={100} defaultValue={draft.buttonText} /></label>}
            <label>Redirect URL<input name="redirectUrl" defaultValue={draft.redirectUrl} placeholder="/products or https://…" /></label>
            {isAnnouncement && <>
              <label>Background Color<input type="color" name="backgroundColor" defaultValue={draft.backgroundColor} /></label>
              <label>Text Color<input type="color" name="textColor" defaultValue={draft.textColor} /></label>
            </>}
            <label>Display Order<input name="displayOrder" type="number" min="0" max="999999" required defaultValue={draft.displayOrder} /></label>
            <label className="inline"><input type="checkbox" name="active" defaultChecked={draft.active} /> Active on storefront</label>
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="inline"><button className="primary" disabled={busy}>{busy ? "Saving…" : "Save entry"}</button><button type="button" className="outline" disabled={busy} onClick={() => setDraft(null)}>Cancel</button></div>
        </form>}
        {loading ? <p role="status">Loading website content…</p> : entries.length > 0 ? <div className="panel table-wrap"><table>
          <thead><tr><th>{isAnnouncement ? "Title" : "Image"}</th><th>Display Order</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{entries.map((entry, index) => {
            const label = isAnnouncement ? entry.title : `${sectionName} ${index + 1}`;
            const image = entry.desktopImage || entry.mobileImage;
            return <tr key={entry.id}>
              <td>{isAnnouncement ? entry.title : image
                ? <span className="website-banner-thumbnail" role="img" aria-label={label} style={{ backgroundImage: `url(${JSON.stringify(image)})` }} />
                : "No image"}</td>
              <td>{entry.displayOrder}</td><td>{entry.active ? "Active" : "Inactive"}</td>
              <td><div className="inline">
                <button type="button" className="outline" disabled={busy} aria-label={`Edit ${label}`} onClick={() => edit(entry)}>Edit</button>
                <button type="button" className="outline" disabled={busy} aria-label={`Delete ${label}`} onClick={() => remove(entry, label)}>Delete</button>
              </div></td>
            </tr>;
          })}</tbody>
        </table></div> : !error && <p>No entries in this tab.</p>}
      </>}
    </section>
  </div>;
}
