"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FiEdit2, FiLock, FiPlus, FiSearch, FiTrash2, FiX } from "react-icons/fi";
import { apiRequest, signInPath, type StaffAccount, type StaffRole } from "@/lib/account";
import { RetryButton } from "./retry-button";
import { ShopDialog } from "./shop-dialog";
import styles from "./staff-management.module.css";

type StaffAction = { kind: "create" } | { kind: "update" | "password" | "delete"; account: StaffAccount };
type StaffResult = { data?: StaffAccount; deleted?: string; signInRequired?: boolean };

const roleLabels: Record<StaffRole, string> = { admin: "Admin", sales: "Sales" };
const actionTitles: Record<StaffAction["kind"], string> = {
  create: "Add user", update: "Edit user", password: "Change password", delete: "Delete user",
};
const actionMethods = { create: "POST", update: "PUT", password: "POST", delete: "DELETE" } as const;

function StaffDialog({ action, adminId, onClose, onSaved }: {
  action: StaffAction;
  adminId: string;
  onClose: () => void;
  onSaved: (result: StaffResult) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const account = "account" in action ? action.account : undefined;
  const editsDetails = action.kind === "create" || action.kind === "update";
  const setsPassword = action.kind === "create" || action.kind === "password";
  const title = actionTitles[action.kind];

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const newPassword = fields.get("newPassword");
    setError("");
    if (setsPassword && newPassword !== fields.get("confirmPassword")) {
      setError("The new passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const path = action.kind === "password" ? "account/staff-password" : "account/staff-accounts";
      const result = await apiRequest<StaffResult>(path, actionMethods[action.kind], {
        accountId: account?.id,
        currentPassword: fields.get("currentPassword"),
        ...(editsDetails && {
          name: fields.get("name"), email: fields.get("email"), phone: fields.get("phone"),
          role: fields.get("role") ?? account?.role,
        }),
        ...(setsPassword && { newPassword }),
      });
      onSaved(result);
    } catch (error) {
      setError(error instanceof Error ? error.message : "The change could not be saved. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return <ShopDialog className={styles.dialog} titleId="staff-dialog-title" onDismiss={() => { if (!saving) onClose(); }}>
    <header className={styles.dialogHeading}>
      <div>
        <h2 id="staff-dialog-title">{title}</h2>
        {account && <p>{account.name} · {account.email}</p>}
      </div>
      <button type="button" className={styles.close} aria-label="Close" onClick={onClose} disabled={saving}><FiX aria-hidden="true" /></button>
    </header>
    <form method="post" onSubmit={save}>
      <fieldset className={styles.fields} disabled={saving}>
        {editsDetails && <div className={styles.detailsFields}>
          <label>Name<input name="name" defaultValue={account?.name} autoComplete="off" maxLength={100} required autoFocus /></label>
          <label>Role
            <select name="role" defaultValue={account?.role ?? "sales"} disabled={account?.id === adminId}>
              <option value="sales">Sales</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <label>Email<input type="email" name="email" defaultValue={account?.email} autoComplete="off" maxLength={254} required /></label>
          <label>Phone (optional)<input type="tel" name="phone" defaultValue={account?.phone} autoComplete="off" maxLength={40} /></label>
        </div>}
        {action.kind === "delete" && <p>This user will lose dashboard access and be signed out on all devices. Their CRM history will be kept.</p>}
        <label>Current Admin password
          <input type="password" name="currentPassword" autoComplete="current-password" maxLength={72} required autoFocus={!editsDetails} />
        </label>
        {setsPassword && <>
          <label>New password
            <input type="password" name="newPassword" autoComplete="new-password" minLength={10} maxLength={72} required aria-describedby="staff-password-length" />
            <small id="staff-password-length">Use at least 10 characters.</small>
          </label>
          <label>Confirm new password
            <input type="password" name="confirmPassword" autoComplete="new-password" minLength={10} maxLength={72} required />
          </label>
        </>}
        {action.kind === "password" && <small>Changing the password signs this user out on all devices.</small>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.dialogActions}>
          <button type="button" className="outline" onClick={onClose}>Cancel</button>
          <button type="submit" className={action.kind === "delete" ? styles.remove : "primary"}>
            {saving ? "Saving…" : action.kind === "update" ? "Save changes" : title}
          </button>
        </div>
      </fieldset>
    </form>
  </ShopDialog>;
}

export function StaffManagement({ initialAccounts, adminId }: { initialAccounts: StaffAccount[] | null; adminId: string }) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initialAccounts ?? []);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [action, setAction] = useState<StaffAction | null>(null);
  const [notice, setNotice] = useState("");
  const [signInMessage, setSignInMessage] = useState("");

  function saved(result: StaffResult) {
    if (!action) return;
    setAction(null);
    if (result.signInRequired) {
      setSignInMessage(action.kind === "password"
        ? "Your password was updated. Sign in with your new password."
        : "Your email was updated. Sign in with your new email.");
      return;
    }
    if (result.data) {
      const updated = result.data;
      setAccounts((current) => [...current.filter(({ id }) => id !== updated.id), updated]);
      setNotice(action.kind === "create" ? `${updated.name} was added.` : `${updated.name} was updated.`);
      if (updated.id === adminId) router.refresh();
    } else if (result.deleted && action.kind === "delete") {
      setAccounts((current) => current.filter(({ id }) => id !== result.deleted));
      setNotice(`${action.account.name} was removed.`);
    } else if (action.kind === "password") {
      setNotice(`Password updated for ${action.account.name}.`);
    }
  }

  if (signInMessage) return <section className="panel stack max-w-lg">
    <p role="status">{signInMessage}</p>
    <div><button className="primary" type="button" onClick={() => window.location.replace(signInPath)}>Sign in</button></div>
  </section>;
  if (initialAccounts === null) return <section className="panel stack max-w-lg">
    <p role="alert">Staff accounts could not be loaded.</p>
    <div><RetryButton /></div>
  </section>;

  const term = search.trim().toLowerCase();
  const visibleAccounts = accounts.filter(({ name, email, role }) => (roleFilter === "all" || role === roleFilter)
    && `${name} ${email}`.toLowerCase().includes(term))
    .sort((first, second) => first.role.localeCompare(second.role) || first.name.localeCompare(second.name) || first.email.localeCompare(second.email));

  return <>
    <section className={styles.panel} aria-label="Staff users">
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <FiSearch aria-hidden="true" />
          <span className="sr-only">Search staff users</span>
          <input type="search" placeholder="Search by name or email" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <select aria-label="Filter by role" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
          <option value="all">All roles</option><option value="admin">Admin</option><option value="sales">Sales</option>
        </select>
        <button type="button" className={`primary ${styles.add}`} onClick={() => { setNotice(""); setAction({ kind: "create" }); }}>
          <FiPlus aria-hidden="true" /> Add user
        </button>
      </div>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th scope="col">User</th><th scope="col">Role</th><th scope="col">Actions</th></tr></thead>
          <tbody>{visibleAccounts.map((account) => <tr key={account.id}>
            <td>
              <strong>{account.name}</strong>{account.id === adminId && <small className={styles.you}>You</small>}
              <small className={styles.email}>{account.email}</small>
            </td>
            <td><span className={styles.role} data-role={account.role}>{roleLabels[account.role]}</span></td>
            <td><div className={styles.rowActions}>
              <button type="button" className="outline" aria-label={`Edit ${account.name}`} onClick={() => setAction({ kind: "update", account })}><FiEdit2 aria-hidden="true" /> Edit</button>
              <button type="button" className="outline" aria-label={`Change password for ${account.name}`} onClick={() => setAction({ kind: "password", account })}><FiLock aria-hidden="true" /> Change password</button>
              {account.id !== adminId && <button type="button" className={`outline ${styles.deleteButton}`} aria-label={`Delete ${account.name}`} onClick={() => setAction({ kind: "delete", account })}><FiTrash2 aria-hidden="true" /> Delete</button>}
            </div></td>
          </tr>)}</tbody>
        </table>
        {!visibleAccounts.length && <p className={styles.empty}>No staff users match your filters.</p>}
      </div>
    </section>
    <p className={styles.notice} role="status">{notice}</p>
    {action && <StaffDialog action={action} adminId={adminId} onClose={() => setAction(null)} onSaved={saved} />}
  </>;
}
