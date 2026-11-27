"use client";

import { useEffect, useState, type FormEvent } from "react";
import { manageWebsiteLogo } from "@/lib/website-logo-actions";
import { ImageField, readImage } from "./store-image-field";
import { WebsiteLogoImage } from "./website-logo-image";

export function WebsiteLogoManagement({ busy, setBusy }: { busy: boolean; setBusy: (busy: boolean) => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let mounted = true;
    manageWebsiteLogo({ type: "load" }).then((result) => {
      if (!mounted) return;
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setImage(result.image);
      setLoaded(true);
    }).catch(() => {
      if (mounted) setError("Could not load the website logo.");
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, [loadAttempt]);

  async function change(form?: FormData) {
    if (!loaded || busy) return;
    if (!form && !window.confirm("Delete the website logo? The default FreshBasket branding will appear.")) return;

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const nextImage = form ? await readImage(form, "websiteLogo", image ?? "") : "";
      if (form && !nextImage) {
        setError("Upload a logo image or enter an image URL.");
        return;
      }
      const result = await manageWebsiteLogo(form ? { type: "save", image: nextImage } : { type: "delete" });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setImage(result.image);
      setEditing(false);
      setNotice(form ? "Website logo saved." : "Website logo deleted. The storefront now uses the default branding.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not update the website logo.");
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void change(new FormData(event.currentTarget));
  }

  return <>
    <div className="section-head website-section-head"><h2>Logo</h2></div>
    {loading && <p role="status">Loading website logo…</p>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !loaded && <button type="button" className="outline" onClick={() => {
      setLoading(true);
      setError("");
      setLoadAttempt((attempt) => attempt + 1);
    }}>Reload logo</button>}
    {loaded && <div className="panel stack website-form">
      {image ? <WebsiteLogoImage image={image} alt="Current website logo" /> : <p>Using the default FreshBasket branding.</p>}
      {editing ? <form className="stack" onSubmit={save}>
        <ImageField name="websiteLogo" label="Logo image" value={image ?? ""} allowRemove={false} />
        <div className="inline">
          <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save logo"}</button>
          <button type="button" className="outline" disabled={busy} onClick={() => { setEditing(false); setError(""); }}>Cancel</button>
        </div>
      </form> : <div className="inline">
        <button type="button" className="primary" disabled={busy} onClick={() => { setEditing(true); setError(""); setNotice(""); }}>
          {image ? "Edit logo" : "Add logo"}
        </button>
        {image && <button type="button" className="outline" disabled={busy} onClick={() => void change()}>Delete logo</button>}
      </div>}
    </div>}
  </>;
}
