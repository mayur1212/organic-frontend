import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { accountHome, signInPath } from "@/lib/account";
import { currentAccount } from "@/lib/session";
import { Admin } from "@/components/admin";
import { getCategories } from "@/lib/catalog-api";

async function AdminPage({ params }: PageProps<"/admin/[[...section]]">) {
  const { section = [] } = await params;
  const [page] = section;
  if (!page) redirect("/admin/dashboard");
  if (section.length !== 1 || !["login", "dashboard", "products", "inventory", "orders", "leads", "website-management", "category-home-section"].includes(page)) notFound();
  const account = await currentAccount();
  const staff = account?.role === "admin" || account?.role === "sales" ? account : null;
  if (page === "login" || !staff) redirect(account ? accountHome[account.role] : signInPath);
  if (staff?.role === "sales" && page !== "leads") redirect("/admin/leads");
  const categories = page === "products" || page === "inventory" ? await getCategories() : undefined;
  return <Admin page={page} account={staff} categories={categories} />;
}

export default function Page(props: PageProps<"/admin/[[...section]]">) {
  return <Suspense fallback={<main className="container main">Loading…</main>}><AdminPage {...props} /></Suspense>;
}
