import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { accountHome, signInPath, type StaffAccount } from "@/lib/account";
import { requestBackend } from "@/lib/backend-api";
import { BackendUnavailable } from "@/lib/backend-fetch";
import { currentAccount } from "@/lib/session";
import { Admin } from "@/components/admin";
import { BackendPage } from "@/components/backend-page";
import { PageLoader } from "@/components/page-loader";
import { getCategories } from "@/lib/catalog-api";

async function AdminPage({ params }: PageProps<"/admin/[[...section]]">) {
  await connection();
  const { section = [] } = await params;
  const [page] = section;
  if (!page) redirect("/admin/dashboard");
  if (section.length !== 1 || !["login", "dashboard", "products", "inventory", "orders", "coupons", "leads", "website-management", "category-home-section", "homepage-products", "change-password"].includes(page)) notFound();
  const account = await currentAccount();
  const staff = account?.role === "admin" || account?.role === "sales" ? account : null;
  if (page === "login" || !staff) redirect(account ? accountHome[account.role] : signInPath);
  if (staff?.role === "sales" && page !== "leads") redirect("/admin/leads");
  const categories = page === "products" || page === "inventory" ? await getCategories() : undefined;
  const staffAccounts = page === "change-password"
    ? await requestBackend<{ data: StaffAccount[] }>("staff-accounts", { admin: true })
      .then(({ data }) => data.every(({ name, phone }) => typeof name === "string" && typeof phone === "string") ? data : null)
      .catch((error: unknown) => {
        if (error instanceof BackendUnavailable) throw error;
        return null;
      })
    : undefined;
  return <Admin page={page} account={staff} categories={categories} staffAccounts={staffAccounts} />;
}

export default function Page(props: PageProps<"/admin/[[...section]]">) {
  return <Suspense fallback={<PageLoader label="Loading staff dashboard…" />}>
    <BackendPage load={() => AdminPage(props)} />
  </Suspense>;
}
