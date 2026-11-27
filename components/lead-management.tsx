"use client";

import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/account";

function nextStatuses(status: string) {
  if (status === "New") return ["New", "Contacted"];
  if (status === "Contacted") return ["Contacted", "Converted", "Lost"];
  return [status];
}
type Lead = {
  id: string; name: string; phone: string; email: string; product: string; quantity: number;
  message: string; status: string; followUpDate: string | null; dueToday: boolean;
  notes: { id: string; body: string; author: string; createdAt: string }[];
};

export function LeadManagement() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{ leads: Lead[] }>("crm/leads")
      .then(({ leads }) => { if (active) setLeads(leads); })
      .catch((error: Error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, []);

  async function save(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setSaving(id);
    setError("");
    try {
      await apiRequest("crm/leads", "PUT", {
        id, status: fields.get("status"), followUpDate: fields.get("followUpDate") || null, note: fields.get("note"),
      });
      form.reset();
      setLeads((await apiRequest<{ leads: Lead[] }>("crm/leads")).leads);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the lead.");
    } finally {
      setSaving(null);
    }
  }

  const dueToday = leads?.filter((lead) => lead.dueToday) ?? [];
  return <>
    {error && <p role="alert">{error}</p>}
    {!leads && !error && <p role="status">Loading leads…</p>}
    {leads && <>
      <section className="panel lead-follow-ups" aria-labelledby="lead-follow-ups-title">
        <div className="lead-section-heading">
          <h2 id="lead-follow-ups-title">Today’s follow-ups</h2>
          <span>{dueToday.length} due</span>
        </div>
        {dueToday.length ? <ul>{dueToday.map((lead) => <li key={lead.id}>
          <a href={"#lead-" + lead.id}>
            <span><strong>{lead.name}</strong><small>{lead.product}</small></span>
            <span className="admin-status" data-status={lead.status}>{lead.status}</span>
          </a>
        </li>)}</ul> : <p>No follow-ups due today.</p>}
      </section>
      <div className="lead-section-heading"><h2>All leads</h2><span>{leads.length} {leads.length === 1 ? "lead" : "leads"}</span></div>
      {leads.length === 0 && <p>No enquiries yet.</p>}
      {leads.map((lead) => <article id={"lead-" + lead.id} key={lead.id} className="panel lead-card">
        <div className="lead-card-heading">
          <h2>{lead.name}</h2>
          <span className="admin-status" data-status={lead.status}>{lead.status}</span>
        </div>
        <div className="lead-card-grid">
          <div className="lead-details stack">
            <dl>
              <div><dt>Email</dt><dd>{lead.email}</dd></div>
              <div><dt>Phone</dt><dd>+91 {lead.phone}</dd></div>
              <div><dt>Requested product</dt><dd>{lead.product} × {lead.quantity}</dd></div>
              {lead.message && <div><dt>Message</dt><dd>{lead.message}</dd></div>}
            </dl>
            {lead.notes.length > 0 && <section className="lead-note-history">
              <h3>Notes</h3>
              <ul>{lead.notes.map((note) => <li key={note.id}>
                <div><strong>{note.author}</strong><time dateTime={note.createdAt}>{new Date(note.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</time></div>
                <p>{note.body}</p>
              </li>)}</ul>
            </section>}
          </div>
          <form key={JSON.stringify([lead.status, lead.followUpDate, lead.notes.length])} className="lead-edit stack" onSubmit={(event) => void save(event, lead.id)}>
            <div className="lead-edit-fields">
              <label>Status<select name="status" defaultValue={lead.status}>{nextStatuses(lead.status).map((status) => <option key={status}>{status}</option>)}</select></label>
              <label>Follow-up date<input name="followUpDate" type="date" defaultValue={lead.followUpDate ?? ""} /></label>
            </div>
            <label>Add a note<textarea name="note" maxLength={2000} rows={3} /></label>
            <button className="primary" disabled={saving !== null}>{saving === lead.id ? "Saving…" : "Save lead"}</button>
          </form>
        </div>
      </article>)}
    </>}
  </>;
}
