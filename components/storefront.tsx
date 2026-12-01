"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiGrid, FiHome, FiMapPin, FiPercent, FiShoppingBag, FiTag, FiUser } from "react-icons/fi";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { categoryHref, shop, type Category, type Product } from "@/lib/catalog";
import { setCart, updateStore, useStore } from "@/lib/store";
import { accountHome, apiRequest, ApiRequestError, type Account } from "@/lib/account";
import { couponDiscount, type Coupon } from "@/lib/coupons";
import { homepageSectionLabels } from "@/lib/homepage-products";
import { BulkEnquiry } from "./bulk-enquiry";
import { loadRazorpay, orderRequest, type CheckoutOptions, type PaymentResponse, type ServerOrder } from "@/lib/orders";
import type { DeliveryLocation } from "@/lib/delivery-location";

import { art } from "@/lib/website-content";
import { CategoryTiles } from "./category-tiles";
import { ProductFacts } from "./product-facts";
import { ProductGallery } from "./product-gallery";
import { ProductSearch } from "./product-search";
import { CatalogListing } from "./catalog-listing";
import { DeliveryAddressInput } from "./delivery-address-input";
import { LocationDrawer } from "./location-drawer";
import { ShopDialog } from "./shop-dialog";
import { footerPages, ShopFooter } from "./shop-footer";
import { WebsiteLogoImage } from "./website-logo-image";
import { CouponOffers, CouponTicket } from "./coupon-offers";
import { DailyDeals } from "./daily-deals";

export const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;


function PasswordField({ registering }: { registering: boolean }) {
  const [visible, setVisible] = useState(false);

  return <div className="login-password">
    <label htmlFor="login-password">Password</label>
    <input id="login-password" name="password" type={visible ? "text" : "password"}
      autoComplete={registering ? "new-password" : "current-password"} minLength={10} maxLength={72} required />
    <button type="button" className="login-password-toggle" aria-controls="login-password"
      aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
        <circle cx="12" cy="12" r="2.5" />
        {visible && <path d="m3 3 18 18" />}
      </svg>
    </button>
  </div>;
}

type StorefrontProps = {
  page: string;
  slug?: string;
  query: string;
  category: string;
  logo: string | null;
  coupons: Coupon[] | null;
  homeBanners?: ReactNode;
  homeCategories?: ReactNode;
  homeDeals?: { products: Product[]; loadedAt: number };
  categories: Category[];
  catalogProducts?: Product[];
  catalogProduct?: Product;
  productGallery?: string[];
  showSignIn?: boolean;
  accountTab?: "my-orders" | "wishlist" | "bulk-enquiry";
};

export function Storefront({ page, slug, query, category, logo, coupons, homeBanners, homeCategories, homeDeals, categories, catalogProducts = [], catalogProduct, productGallery = [], showSignIn = false, accountTab = "my-orders" }: StorefrontProps) {
  const contentPage = page === "my-account" ? accountTab : page;
  const AccountSectionHeading = page === "my-account" ? "h2" : "h1";
  const store = useStore();
  const router = useRouter();
  const hydrated = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  const [customer, setCustomer] = useState<Account | null | undefined>(undefined);
  const [locationOpen, setLocationOpen] = useState(false);
  const deliveryLabel = store.deliveryLocation?.label ?? (store.deliveryArea !== shop.location ? store.deliveryArea : "");
  const [checkoutFields, setCheckoutFields] = useState<Record<string, string>>({});
  const fillCheckoutFields = useCallback((location: DeliveryLocation) => {
    setCheckoutFields({
      City: location.city ?? "",
      State: location.state ?? "",
      Pincode: location.pin ?? "",
    });
  }, []);
  const promptForLocation = page !== "coupon-offers" && hydrated && !deliveryLabel && !store.locationPromptDismissed
    && !(page === "checkout" && customer?.phone);
  const [menu, setMenu] = useState(false);
  const [promo, setPromo] = useState("");
  const [offersOpen, setOffersOpen] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [ordering, setOrdering] = useState(false);
  const inCheckout = useRef(false);
  const [remoteOrders, setRemoteOrders] = useState<ServerOrder[]>([]);
  const [orderLookupError, setOrderLookupError] = useState("");
  const [otp, setOtp] = useState<"login" | "register" | null>(showSignIn ? "login" : null);
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<{ account: Account | null }>("account/session")
      .then(({ account }) => { if (active) setCustomer(account?.role === "customer" ? account : null); })
      .catch(() => { if (active) setCustomer(null); });
    return () => { active = false; };
  }, []);

  const customerId = customer?.id;
  useEffect(() => {
    if (contentPage !== "my-orders" || !customerId) return;
    let active = true;
    const refresh = () => orderRequest<{ orders: ServerOrder[] }>("/status")
      .then(({ orders }) => { if (active) { setRemoteOrders(orders); setOrderLookupError(""); } })
      .catch((error: Error) => { if (active) setOrderLookupError(error.message); })
      .finally(() => { if (active) setLoadingOrders(false); });
    void refresh();
    const interval = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(interval); };
  }, [contentPage, customerId]);
  const [continueCheckout, setContinueCheckout] = useState(false);
  const profileIcon = <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <circle cx="16" cy="16" r="13.5" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="16" cy="13" r="4" fill="currentColor" />
    <path d="M8.5 26a7.5 7.5 0 0 1 15 0" fill="currentColor" />
  </svg>;
  const activeProducts = (page === "cart" || page === "checkout" ? catalogProducts : store.products).filter((product) => product.active);
  const product = catalogProduct;
  const productCategory = categories.find((item) => item.id === product?.category);
  const similarTrack = useRef<HTMLDivElement>(null);
  const [shareMessage, setShareMessage] = useState("");
  const productQuantity = product ? store.cart[product.id] ?? 0 : 0;
  const savings = product ? Math.max(0, product.mrp - product.price) : 0;

  async function copyProductLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareMessage("Link copied");
    } catch {
      setShareMessage("Copy the link from your address bar.");
    }
  }

  function scrollSimilar(direction: number) {
    const track = similarTrack.current;
    track?.scrollBy({ left: direction * track.clientWidth, behavior: "auto" });
  }
  const selectedCategory = categories.find((item) => item.id === category);
  const headerCategories = categories.filter((item) => item.headerVisible);
  const dealsCategory = categories.find((item) => item.id === "offers");
  const featuredCoupon = coupons?.[0];
  const appliedCoupon = coupons?.find(({ code }) => code === store.coupon);
  const unavailableCoupon = Boolean(store.coupon && !appliedCoupon);
  const compactLinks = [
    { href: "/", label: "Home", Icon: FiHome, current: page === "home" },
    { href: "/categories", label: "Categories", Icon: FiGrid, current: page === "categories" || page === "category" && category !== "offers" },
    dealsCategory
      ? { href: categoryHref(dealsCategory.id), label: "Deals", Icon: FiTag, current: category === "offers" }
      : { href: "/products", label: "Shop", Icon: FiShoppingBag, current: page === "products" || page === "product" },
    { href: "/coupon-offers", label: "Coupons", Icon: FiPercent, current: page === "coupon-offers" },
    { href: "/my-account", label: "Account", Icon: FiUser, current: page === "my-account" || page === "my-orders" || page === "wishlist" },
  ];
  const customerOrders = customer ? remoteOrders : [];
  const cart = Object.entries(store.cart).flatMap(([id, quantity]) => {
    const item = activeProducts.find((entry) => entry.id === id);
    return item && quantity > 0 ? [{ item, quantity }] : [];
  });
  const count = cart.reduce((total, row) => total + row.quantity, 0);
  const subtotalPaise = cart.reduce((total, row) => total + row.quantity * Math.round(row.item.price * 100), 0);
  const subtotal = subtotalPaise / 100;
  const shipping = count && subtotal < shop.freeShippingAt ? shop.shipping : 0;
  const discountPaise = appliedCoupon ? couponDiscount(subtotalPaise, appliedCoupon) : 0;
  const discount = discountPaise / 100;
  const totalPaise = subtotalPaise + shipping * 100 - discountPaise;
  const total = totalPaise / 100;
  const originalSubtotal = cart.reduce((sum, { item, quantity }) => sum + quantity * item.mrp, 0);
  const itemSavings = Math.max(0, originalSubtotal - subtotal);
  const info = page === "info" ? footerPages[slug as keyof typeof footerPages] : undefined;
  const containerClass = page === "home" ? "storefront-width" : "container";

  function checkout() {
    if (customer?.phone) router.push("/checkout");
    else openLogin(true);
  }

  function applyCoupon(code: string) {
    const coupon = coupons?.find((entry) => entry.code === code.trim().toUpperCase());
    if (!coupon) {
      setCouponMessage(coupons ? "Enter a valid coupon code." : "Coupons are temporarily unavailable.");
      return;
    }
    updateStore((current) => ({ ...current, coupon: coupon.code }));
    setOffersOpen(false);
    setCouponMessage("");
  }

  function removeCoupon() {
    updateStore((current) => ({ ...current, coupon: "" }));
    setPromo("");
    setCouponMessage("");
  }

  function quantityControl(item: Product, quantity: number) {
    return <div className="quantity-control" aria-label={item.name + " quantity"}>
      {quantity > 0 && <><button aria-label={`Remove one ${item.name}`} onClick={() => setCart(item.id, -1)}>−</button><span aria-live="polite">{quantity}</span></>}
      <button aria-label={`Add one ${item.name}`} disabled={quantity >= item.stock} onClick={() => setCart(item.id, 1, item)}>+</button>
    </div>;
  }

  function openLogin(checkout = false) {
    setContinueCheckout(checkout);
    setAuthError("");
    setOtp("login");
  }

  function toggleWish(product: Product) {
    updateStore((current) => ({
      ...current,
      products: current.products.some((item) => item.id === product.id) ? current.products : [...current.products, product],
      wishlist: current.wishlist.includes(product.id)
        ? current.wishlist.filter((id) => id !== product.id)
        : [...current.wishlist, product.id],
    }));
  }

  function closeLogin() {
    setOtp(null);
    if (showSignIn) router.replace(accountHome.customer);
  }

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!otp) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      const { account } = await apiRequest<{ account: Account }>("account/" + otp, "POST",
        otp === "login" ? { ...fields, portal: "all" } : fields);
      if (account.role !== "customer") {
        setOtp(null);
        router.replace(accountHome[account.role]);
        router.refresh();
        return;
      }
      setRemoteOrders([]);
      setLoadingOrders(true);
      setCustomer(account);
      setOtp(null);
      if (continueCheckout) router.push("/checkout");
      else if (showSignIn) router.replace(accountHome.customer);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Sign-in failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    setAuthError("");
    try {
      await apiRequest("account/logout", "POST");
      setCustomer(null);
      setRemoteOrders([]);
      setLoadingOrders(true);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Sign-out failed.");
    }
  }

  async function pay(options: CheckoutOptions, key: string, name: string, phone: string) {
    const Razorpay = await loadRazorpay();
    const result = await new Promise<PaymentResponse | null>((resolve) => {
      const checkout = new Razorpay({
        ...options,
        name: shop.name,
        prefill: { name, contact: "+91" + phone },
        handler: resolve,
        modal: { ondismiss: () => resolve(null) },
      });
      checkout.open();
    });
    if (!result) return null;
    return (await orderRequest<{ order: ServerOrder }>("/verify", { ...result, key })).order;
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inCheckout.current || !customer || !cart.length || unavailableCoupon) return;
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const input = {
      name: field("Name"), address: field("Address"), city: field("City"), state: field("State"),
      pin: field("Pincode"), payment: field("payment"), coupon: appliedCoupon?.code ?? "",
      items: cart.map(({ item, quantity }) => ({ id: item.id, quantity })),
      expectedAmount: totalPaise,
    };
    inCheckout.current = true;
    setOrdering(true);
    setNotice("");
    try {
      if (input.payment === "online" && input.expectedAmount > 0) await loadRazorpay();
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([customer.id, input])));
      const fingerprint = Array.from(new Uint8Array(digest)).join(".");
      const saved = sessionStorage.getItem("freshbasket-checkout");
      const previous = saved ? JSON.parse(saved) as { fingerprint: string; key: string } : null;
      const key = previous?.fingerprint === fingerprint ? previous.key : crypto.randomUUID();
      sessionStorage.setItem("freshbasket-checkout", JSON.stringify({ fingerprint, key }));

      const { order, checkout } = await orderRequest<{ order: ServerOrder; checkout: CheckoutOptions | null }>("", { ...input, key });
      updateStore((current) => {
        const remaining = { ...current.cart };
        for (const { id, quantity } of input.items) {
          const leftover = (remaining[id] ?? 0) - quantity;
          if (leftover > 0) remaining[id] = leftover;
          else delete remaining[id];
        }
        return { ...current, cart: remaining, coupon: Object.keys(remaining).length ? current.coupon : "" };
      });
      sessionStorage.removeItem("freshbasket-checkout");
      let finalOrder = checkout ? null : order;
      if (checkout) {
        try {
          finalOrder = await pay(checkout, key, input.name, customer.phone);
        } catch {
          // The order is saved. My orders can check or resume payment.
        }
      }
      router.push(finalOrder?.status === "Paid" || order.payment === "Cash on delivery" ? "/payment-success" : "/my-orders");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Checkout could not be completed.");
      if (error instanceof ApiRequestError && error.status === 409) router.refresh();
    } finally {
      inCheckout.current = false;
      setOrdering(false);
    }
  }

  async function refreshPayment(id: string, resume = false) {
    if (!customer || inCheckout.current) return;
    inCheckout.current = true;
    setOrdering(true);
    setOrderLookupError("");
    try {
      let { order } = await orderRequest<{ order: ServerOrder }>("/reconcile", { id });
      if (resume && order.paymentStatus === "Pending") {
        const { checkout, accessKey } = await orderRequest<{ checkout: CheckoutOptions; accessKey: string }>("/resume", { id });
        order = await pay(checkout, accessKey, customer.name, customer.phone) ?? order;
      }
      setRemoteOrders((current) => current.map((entry) => entry.id === id ? order : entry));
    } catch (error) {
      setOrderLookupError(error instanceof Error ? error.message : "Could not check payment status.");
    } finally {
      inCheckout.current = false;
      setOrdering(false);
    }
  }

  function card(item: Product) {
    const saved = store.wishlist.includes(item.id);
    const quantity = store.cart[item.id] ?? 0;
    const offer = item.mrp > item.price ? Math.round(100 * (item.mrp - item.price) / item.mrp) : 0;
    return <article className="product-card" key={item.id}>
      <div className="product-media">
        <Link href={"/product/" + item.id} className="product-art" aria-label={item.name} style={{ backgroundImage: `url(${JSON.stringify(item.imageUrl || art(item.image))})` }} />
        {offer > 0 && <span className="offer-badge">{offer}% off</span>}
        <button className="favorite" aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} aria-pressed={saved} onClick={() => toggleWish(item)}>{saved ? "♥" : "♡"}</button>
        <div className="media-quantity">{item.stock || quantity ? quantityControl(item, quantity) : <small>Out of stock</small>}</div>
      </div>
      <div className="product-copy">
        <span className="product-brand">{categories.find((entry) => entry.id === item.category)?.brand || shop.name}</span>
        <Link href={"/product/" + item.id}><strong>{item.name}</strong></Link><small>{item.size}</small>
        <div className="price"><strong>{money(item.price)}</strong>{offer > 0 && <del>{money(item.mrp)}</del>}</div>
      </div>
    </article>;
  }

  const summary = <section className="panel order-summary">
    <h2>Bill summary</h2>
    <p><span>Subtotal ({count} {count === 1 ? "item" : "items"})</span><b>{itemSavings > 0 && <del>{money(originalSubtotal)}</del>} {money(subtotal)}</b></p>
    <p><span>Delivery</span><b>{shipping ? money(shipping) : "Free"}</b></p>
    {discount > 0 && <p><span>Coupon discount</span><b>−{money(discount)}</b></p>}
    <p className="total"><strong>Total to pay <small>incl. taxes</small></strong><b>{money(total)}</b></p>
  </section>;

  return <>
    <header className="shop-header"><div className="storefront-width header-inner">
      <Link href="/" className="brand" aria-label="FreshBasket home">{logo ? <WebsiteLogoImage image={logo} alt="" /> : <><span className="brand-icon">✿</span> Fresh<span>Basket</span></>}</Link>
      <Link href="/products" className="compact-shop-link"><FiShoppingBag aria-hidden="true" /> Shop all</Link>
      <ProductSearch key={query} initialQuery={query} />
      <button type="button" className="delivery" aria-haspopup="dialog" title={store.deliveryLocation?.address || deliveryLabel || undefined} onClick={() => setLocationOpen(true)}>
        <small>Delivering to</small><strong><FiMapPin className="compact-delivery-pin" aria-hidden="true" /><span className="delivery-name">{deliveryLabel || "Select location"}</span><span aria-hidden="true" className="delivery-chevron" /></strong>
      </button>
      <div className="header-actions">
        {customer?.phone
          ? <details className="customer-profile"
            onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.currentTarget.querySelector("summary")?.focus();
                event.currentTarget.open = false;
              }
            }}>
            <summary className="header-icon" aria-label="Profile options">{profileIcon}</summary>
            <div className="customer-profile-options">
              <Link href="/my-account" onClick={(event) => {
                const profile = event.currentTarget.closest("details");
                if (profile) profile.open = false;
              }}>My profile</Link>
              <button type="button" onClick={() => void signOut()}>Logout</button>
              {authError && <p role="alert">{authError}</p>}
            </div>
          </details>
          : <button type="button" className="header-icon" aria-label="Sign in" aria-haspopup="dialog" onClick={() => openLogin()}>{profileIcon}</button>}
        <Link href="/cart" className="header-icon cart-link" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}>
          <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 5h4l3.5 15h15L29 9H8M14 13v3m6-3v3" />
            <circle cx="12" cy="25" r="1.4" /><circle cx="24" cy="25" r="1.4" />
          </svg>
          {count > 0 && <span aria-hidden="true">{count}</span>}
        </Link>
      </div>
    </div></header>
    <div className="nav-shell"><nav className="storefront-width nav" aria-label="Shop departments">
      <button className="department" aria-expanded={menu} onClick={() => setMenu(!menu)}>☰ &nbsp; All Categories</button>
      <div className="nav-category-links">
        {headerCategories.map((item) => <Link key={item.id} href={categoryHref(item.id)}>{item.name}</Link>)}
      </div>
      <Link href="/coupon-offers" className="coupon coupon-ticket" prefetch={false}
        aria-current={page === "coupon-offers" ? "page" : undefined}
        aria-label={featuredCoupon ? `Coupon offers, ${featuredCoupon.discountPercent}% off with code ${featuredCoupon.code}` : undefined}>
        {featuredCoupon ? <CouponTicket coupon={featuredCoupon} />
          : <span className="coupon-ticket-placeholder"><FiPercent aria-hidden="true" /> Coupon offers</span>}
      </Link>
      {menu && <div className="department-menu"><Link href="/categories" onClick={() => setMenu(false)}>View all categories</Link>{categories.map((item) => <Link key={item.id} href={categoryHref(item.id)} onClick={() => setMenu(false)}>{item.name}</Link>)}</div>}
    </nav></div>
    <main className={page === "product" ? "mx-auto min-h-[63vh] w-full max-w-[96rem] px-[clamp(1rem,2.5vw,3rem)] pt-[clamp(1rem,2vw,1.75rem)] pb-[clamp(2.5rem,5vw,5rem)]" : `${containerClass} main`}>
      {page === "home" && <>
        {homeBanners}
        {homeCategories}
        {catalogProducts.length > 0 && <section className="section"><div className="section-head"><h2>Popular picks</h2><Link href="/products">Shop all</Link></div><div className="products">{catalogProducts.map(card)}</div></section>}
        {dealsCategory && homeDeals && homeDeals.products.length > 0 && <DailyDeals loadedAt={homeDeals.loadedAt}>
          {homeDeals.products.map(card)}
        </DailyDeals>}
      </>}
      {page === "top-deals" && <section className="section top-deals-page">
        <nav className="category-crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-current="page">{homepageSectionLabels["top-deals"]}</span>
        </nav>
        <header className="top-deals-heading">
          <h1>{homepageSectionLabels["top-deals"]}</h1>
          {catalogProducts.length > 0 && <p>{catalogProducts.length} {catalogProducts.length === 1 ? "deal" : "deals"}</p>}
        </header>
        {catalogProducts.length > 0 ? <div className="products deal-product-cards">{catalogProducts.map(card)}</div>
          : <div className="panel stack"><p>There are no top deals right now.</p><div><Link className="outline" href="/products">Browse products</Link></div></div>}
      </section>}
      {page === "coupon-offers" && <CouponOffers coupons={coupons} />}
      {page === "categories" && <section className="section category-directory">
        <nav className="category-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-current="page">Categories</span></nav>
        <h1>All categories</h1>
        {categories.length ? <CategoryTiles categories={categories} /> : <p>No categories are available.</p>}
      </section>}
      {page === "category" && selectedCategory && <section className={`category-hero${selectedCategory.bannerUrl ? " category-hero-wide" : ""}`}>
        <div className="category-hero-copy">
          <nav className="category-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><Link href="/categories">Categories</Link><span aria-current="page">{selectedCategory.name}</span></nav>
          <h1>{selectedCategory.name}</h1>
          {selectedCategory.description && <p>{selectedCategory.description}</p>}
        </div>
        {(selectedCategory.bannerUrl || selectedCategory.imageUrl) && <div className="category-hero-image" aria-hidden="true"
          style={{ backgroundImage: `url(${JSON.stringify(selectedCategory.bannerUrl || selectedCategory.imageUrl)})` }} />}
      </section>}
      {(page === "products" || page === "category") && <CatalogListing products={catalogProducts} categories={categories} query={query} category={category} renderCard={card} />}
      {info && <article className="section info-page"><h1>{info.title}</h1><p>{info.body}</p></article>}
      {page === "product" && product && <div>
        <nav className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-(--dark-green)" aria-label="Breadcrumb">
          <Link className="hover:underline" href="/">Home</Link><span aria-hidden="true">›</span>
          <Link className="hover:underline" href="/products">Products</Link>
          {productCategory && <><span aria-hidden="true">›</span><Link className="hover:underline" href={categoryHref(productCategory.id)}>{productCategory.name}</Link></>}
        </nav>
        <div className="mb-[clamp(2rem,4vw,4rem)] grid items-start gap-[clamp(1rem,2.25vw,2.25rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.26fr)_minmax(13rem,.73fr)]">
          <ProductGallery name={product.name} images={[product.imageUrl || art(product.image), ...productGallery]} />
          <div className="grid min-w-0 content-start gap-4 lg:gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link className="rounded-md bg-[#e5efe3] px-2.5 py-1 text-sm font-bold text-(--dark-green) hover:underline" href={categoryHref(product.category)}>
                {productCategory?.name ?? "Browse category"}
              </Link>
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                <button type="button" className="grid size-10 place-items-center rounded-full border border-(--line) bg-white text-xl text-(--dark-green) aria-pressed:bg-[#e5efe3]"
                  aria-label={store.wishlist.includes(product.id) ? "Remove from wishlist" : "Save to wishlist"}
                  aria-pressed={store.wishlist.includes(product.id)} onClick={() => toggleWish(product)}>
                  <span aria-hidden="true">{store.wishlist.includes(product.id) ? "♥" : "♡"}</span>
                </button>
                <button type="button" className="grid size-10 place-items-center rounded-full border border-(--line) bg-white text-xl text-(--dark-green)" aria-label="Copy product link" title="Copy link" onClick={copyProductLink}>
                  <span aria-hidden="true">⧉</span>
                </button>
              </div>
            </div>
            <span role="status" className="text-sm text-(--muted) empty:hidden">{shareMessage}</span>
            <h1 className="text-[clamp(1.65rem,2.35vw,2.55rem)] leading-[1.14] font-extrabold tracking-tight wrap-anywhere">{product.name}</h1>
            <div className="rounded-[1.15rem] border border-[#d5e6d4] bg-[#e5f4e5] p-4 sm:p-5 lg:p-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <strong className="text-[clamp(1.65rem,2.35vw,2.4rem)] leading-tight">{money(product.price)}</strong>
                {savings > 0 && <>
                  <del aria-label={`Original price ${money(product.mrp)}`} className="font-semibold">{money(product.mrp)}</del>
                  <span className="rounded-md bg-(--dark-green) px-2 py-1 text-xs font-bold text-white">
                    {savings / product.mrp >= 0.01 ? `${Math.round(100 * savings / product.mrp)}% off` : "<1% off"}
                  </span>
                </>}
                <small className="text-sm">Inclusive of taxes</small>
              </div>
              <div className="mt-3 flex items-center gap-2 border-t border-[#c9dfca] pt-3 text-sm font-semibold">
                <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-[#cde6d0] text-(--dark-green)">✓</span>
                {savings > 0 ? `You save ${money(savings)} on this product` : `Free delivery on orders of ${money(shop.freeShippingAt)} or more`}
              </div>
            </div>
          </div>
          <aside aria-label="Purchase" className="grid min-w-0 gap-4">
            <div className="rounded-[1.15rem] border border-(--line) bg-white p-4 shadow-sm sm:p-5 lg:p-6">
              <p className={`flex items-center gap-2 text-base font-bold ${product.stock > 0 ? "text-(--green)" : "text-(--muted)"}`}>
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" />
                {product.stock > 0 ? "In stock" : "Out of stock"}
              </p>
              <p className="mt-1 text-sm text-(--muted)">{product.size}</p>
            </div>
            <div className="border-t border-(--line) pt-4">
              {productQuantity > 0 ? <>
                <div className="[&_.quantity-control]:justify-between">{quantityControl(product, productQuantity)}</div>
                <Link className="mt-3 inline-block text-sm font-bold text-(--green) hover:underline" href="/cart">View cart →</Link>
              </> : <button type="button" className="min-h-13 w-full rounded-xl bg-black px-4 py-2.5 text-sm font-bold tracking-wide text-white uppercase"
                disabled={product.stock <= 0} onClick={() => setCart(product.id, 1, product)}>Add to cart</button>}
              <Link className="outline mt-3 min-h-12 w-full items-center text-center"
                href={"/bulk-enquiry?product=" + encodeURIComponent(product.id)}>
                Bulk order enquiry
              </Link>
            </div>
          </aside>
        </div>
        <ProductFacts
          highlights={/\biphone 17 pro max\b/i.test(product.name) ? [
            "6.9 inches OLED offers an ultra-clear, immersive display for all your needs",
            "Apple A19 Pro (3 nm) enhances AI-driven features and faster processing speeds",
            "Rear: 48MP+48MP+48MP, Front: 18MP enhances image sharpness and color precision beautifully",
            "5G keeps you connected to what matters most, anytime, anywhere",
          ] : [
            `Pack size: ${product.size}`,
            ...(productCategory ? [`Category: ${productCategory.name}`] : []),
          ]}
          specifications={[
            { label: "Pack size", value: product.size },
            ...(productCategory ? [{ label: "Category", value: <Link href={categoryHref(productCategory.id)}>{productCategory.name}</Link> }] : []),
            ...(product.mrp > 0 ? [{ label: "MRP", value: money(product.mrp) }] : []),
          ]}
        />
        {catalogProducts.length > 0 && <section className="product-similar" aria-labelledby="similar-title">
          <div className="section-head">
            <h2 id="similar-title">Similar products</h2>
            {catalogProducts.length > 1 && <div className="inline">
              <button className="outline" aria-label="Previous products" onClick={() => scrollSimilar(-1)}>←</button>
              <button className="outline" aria-label="Next products" onClick={() => scrollSimilar(1)}>→</button>
            </div>}
          </div>
          <div className="product-similar-track" ref={similarTrack} tabIndex={0} aria-label="Similar products list">
            {catalogProducts.map(card)}
          </div>
        </section>}
      </div>}
      {page === "my-account" && <section className="section account-page">
        <div className="account-heading">
          <h1>My account</h1>
          {customer && <button className="outline account-sign-out" onClick={() => void signOut()}>Sign out</button>}
        </div>
        {authError && <p role="alert">{authError}</p>}
        {customer === undefined ? <p role="status">Loading account…</p> : customer ? <div className="panel account-profile">
          <div className="account-identity"><strong>{customer.name}</strong><p>{customer.email}</p></div>
        </div> : <button className="primary" onClick={() => openLogin()}>Sign in</button>}
        <nav className="account-links" aria-label="Account shortcuts">
          <Link href="/my-account" scroll={false} aria-current={accountTab === "my-orders" ? "page" : undefined}>My orders</Link>
          <Link href="/my-account?tab=wishlist" scroll={false} aria-current={accountTab === "wishlist" ? "page" : undefined}>Wishlist</Link>
          <Link href="/my-account?tab=bulk-enquiry" scroll={false} aria-current={accountTab === "bulk-enquiry" ? "page" : undefined}>Bulk order enquiry</Link>
        </nav>
      </section>}
      {contentPage === "wishlist" && <section className="section"><AccountSectionHeading>Wishlist</AccountSectionHeading>{activeProducts.some((item) => store.wishlist.includes(item.id)) ? <div className="products">{activeProducts.filter((item) => store.wishlist.includes(item.id)).map(card)}</div> : <p>Your wishlist is empty. <Link href="/products">Browse products</Link></p>}</section>}
      {(page === "cart" || page === "checkout") && <section className="section cart-section">
        <h1>{page === "cart" ? "Shopping cart" : "Checkout"}</h1>
        {!cart.length ? <div className="panel empty-cart"><h2>Your cart is empty</h2><Link className="primary" href="/products">Start shopping</Link></div> : <div className="commerce-grid cart-layout">
          <div>
            {page === "cart" ? <>
              <section className="panel delivery-address"><span className="cart-symbol" aria-hidden="true">⌂</span><div><h2>Delivery address</h2><p>{store.deliveryLocation?.address ?? customerOrders[0]?.address ?? "Add an address at checkout."}</p></div><button onClick={checkout}>{customerOrders.length ? "Change address" : "Add address"}</button></section>
              <h2 className="cart-caption">Delivery items</h2>
              <section className="panel delivery-items">
                <div className="delivery-items-heading"><span className="cart-symbol" aria-hidden="true">◷</span><div><h2>Standard delivery</h2><p>{count} {count === 1 ? "item" : "items"} in your cart</p></div></div>
                {cart.map(({ item, quantity }) => <div className="cart-row" key={item.id}>
                  <Link className="cart-product" href={"/product/" + item.id}>
                    <span className="cart-thumbnail" style={{ backgroundImage: `url(${JSON.stringify(item.imageUrl || art(item.image))})` }} />
                    <div><strong>{item.name}</strong><small>{item.size}</small><div className="price"><b>{money(item.price)}</b>{item.mrp > item.price && <del>{money(item.mrp)}</del>}</div></div>
                  </Link>
                  <div className="cart-actions">{quantityControl(item, quantity)}<button className="remove-product" aria-label={`Remove ${item.name} from cart`} onClick={() => setCart(item.id, -quantity)}>×</button></div>
                </div>)}
              </section>
            </> : <div className="panel">{customer?.phone ? <form className="stack" onSubmit={placeOrder}><h2>Delivery address</h2>
              <label>Name<input name="Name" autoComplete="name" required /></label>
              <DeliveryAddressInput key={store.deliveryLocation?.address} current={store.deliveryLocation}
                autoLocate={hydrated && !store.deliveryLocation} onResolve={fillCheckoutFields} />
              {[
                { name: "City", autocomplete: "address-level2", initial: store.deliveryLocation?.city },
                { name: "State", autocomplete: "address-level1", initial: store.deliveryLocation?.state },
                { name: "Pincode", autocomplete: "postal-code", initial: store.deliveryLocation?.pin },
              ].map(({ name, autocomplete, initial }) => <label key={name}>{name}<input name={name} required
                autoComplete={autocomplete} inputMode={name === "Pincode" ? "numeric" : undefined}
                pattern={name === "Pincode" ? "[1-9][0-9]{5}" : undefined}
                value={checkoutFields[name] ?? initial ?? ""}
                onChange={(event) => setCheckoutFields({ ...checkoutFields, [name]: event.target.value })} /></label>)}
              <label>Mobile number<input value={customer?.phone} readOnly /></label>
              <label>Payment method<select name="payment" defaultValue="online"><option value="cod">Cash on delivery</option><option value="online">Online payment with Razorpay</option></select></label>
              {notice && <p role="status">{notice}</p>}<button className="primary" disabled={ordering || unavailableCoupon}>{ordering ? "Processing…" : "Place order"}</button>
            </form> : <button className="primary" onClick={() => openLogin(true)}>Continue with mobile number</button>}</div>}
          </div>
          <aside aria-label="Savings and payment summary">
            <h2 className="cart-caption">Savings corner</h2>
            <button className="panel coupon-trigger" type="button" aria-haspopup="dialog" disabled={ordering}
              onClick={() => { setCouponMessage(""); setOffersOpen(true); }}>
              <span className="cart-symbol" aria-hidden="true">%</span>
              <span><strong>{appliedCoupon ? `${appliedCoupon.code} applied` : unavailableCoupon ? "Review coupon" : "Apply coupon"}</strong>
                <small>{store.coupon ? "Manage your coupon" : "Save with a promo code"}</small></span>
            </button>
            {unavailableCoupon && <p className="coupon-error coupon-unavailable" role="alert">
              {coupons ? "Your coupon is no longer available. Choose another code or remove it."
                : "Your coupon could not be checked. Remove it or try again shortly."}
            </p>}
            <h2 className="cart-caption">Price breakdown</h2>
            {summary}
            <section className="panel savings-panel order-summary"><h2>Your savings</h2><p><span>Item discounts</span><b>{money(itemSavings)}</b></p>{discount > 0 && <p><span>Coupon savings</span><b>{money(discount)}</b></p>}<p className="total"><strong>Amount saved</strong><b>{money(itemSavings + discount)}</b></p></section>
            {page === "cart" && <button className="primary checkout-button" onClick={checkout}>Proceed to checkout</button>}
          </aside>
        </div>}
      </section>}
      {contentPage === "bulk-enquiry" && <BulkEnquiry key={customerId} products={catalogProducts} suggested={query} customer={customer ?? null} embedded={page === "my-account"} />}
      {contentPage === "my-orders" && <section className="section">
        <AccountSectionHeading>My orders</AccountSectionHeading>
        {orderLookupError && <p role="alert">{orderLookupError}</p>}
        {customer === undefined ? <p>Loading account…</p> : !customer ? <button className="primary" onClick={() => openLogin()}>Sign in to see your orders</button>
          : loadingOrders ? <p>Loading orders…</p>
          : !customerOrders.length ? <p>You have no orders yet.</p>
          : customerOrders.map((order) => <article key={order.id} className="panel stack">
            <h2>Order {order.id}</h2>
            <p>{order.status} · {order.payment} · {money(order.total)}</p>
            <p>Payment {order.paymentStatus}{order.gatewayPaymentId ? " · " + order.gatewayPaymentId : ""}</p>
            {order.status === "Pending" && order.gatewayOrderId && <div className="inline">
              <button className="primary" disabled={ordering} onClick={() => void refreshPayment(order.id, true)}>Pay now</button>
              <button className="outline" disabled={ordering} onClick={() => void refreshPayment(order.id)}>Check payment status</button>
            </div>}
            <ul>{order.items.map((item) => <li key={item.id}>{item.name} × {item.quantity}</li>)}</ul>
          </article>)}
      </section>}
      {page === "payment-success" && <section className="section"><h1>Order placed</h1><Link className="primary" href="/my-orders">View my orders</Link></section>}
      {page === "payment-failed" && <section className="section"><h1>Payment failed</h1><p>Your cart is ready for another attempt.</p><Link className="primary" href="/checkout">Retry checkout</Link></section>}
    </main>
    <ShopFooter logo={logo} />
    <nav className="compact-shop-nav" aria-label="Storefront shortcuts">
      {compactLinks.map(({ href, label, Icon, current }) => <Link key={href} href={href} prefetch={href === "/coupon-offers" ? false : undefined} aria-current={current ? "page" : undefined}>
        <Icon aria-hidden="true" />
        <span>{label}</span>
      </Link>)}
    </nav>
    {!otp && (locationOpen || promptForLocation) && <LocationDrawer current={store.deliveryLocation} onDismiss={() => {
      if (promptForLocation) updateStore((current) => ({ ...current, locationPromptDismissed: true }));
      setLocationOpen(false);
    }} onSave={(deliveryLocation) => {
      updateStore((current) => ({ ...current, deliveryArea: deliveryLocation.label, deliveryLocation }));
      fillCheckoutFields(deliveryLocation);
      setLocationOpen(false);
    }} />}
    {offersOpen && cart.length > 0 && <ShopDialog className="offers-drawer" titleId="offers-title" onDismiss={() => setOffersOpen(false)}>
      <header><h2 id="offers-title">Apply offers</h2><span>Cart value <strong>{money(subtotal)}</strong></span><button className="dialog-close" aria-label="Close offers" onClick={() => setOffersOpen(false)}>×</button></header>
      <div className="drawer-body">
        <form className="coupon-form" onSubmit={(event) => { event.preventDefault(); applyCoupon(promo); }}><input autoFocus aria-label="Coupon code" autoComplete="off" placeholder="Enter coupon code" value={promo} onChange={(event) => { setPromo(event.target.value); setCouponMessage(""); }} /><button className="primary">Apply</button></form>
        {couponMessage && <p role="status" className="coupon-error">{couponMessage}</p>}
        <h3>Coupons</h3>
        <div className="coupon-options">
          {unavailableCoupon && <div className="coupon-option"><strong>{store.coupon}</strong>
            <button type="button" className="outline" onClick={removeCoupon}>Remove</button>
          </div>}
          {coupons?.map((coupon) => <div className="coupon-option" key={coupon.id}>
            <div><strong>{coupon.code}</strong><p>{coupon.discountPercent}% off</p></div>
            {coupon.code === appliedCoupon?.code ? <button type="button" className="outline" onClick={removeCoupon}>Remove</button>
              : <button type="button" className="outline" aria-label={`Apply ${coupon.code}`} onClick={() => applyCoupon(coupon.code)}>Apply</button>}
          </div>)}
          {!coupons?.length && <p>{coupons ? "There are no coupon offers right now." : "Coupon offers are temporarily unavailable."}</p>}
        </div>
      </div>
    </ShopDialog>}
    {otp && <ShopDialog className="login-dialog" titleId="otp-title" onDismiss={closeLogin}>
      <div className="login-hero" aria-hidden="true">
        <video src="/store/auth-hero-mobile.mp4" autoPlay muted loop playsInline />
      </div>
      <button type="button" className="dialog-close" aria-label="Close sign-in" onClick={closeLogin}>×</button>
      <div className="login-products" aria-hidden="true">
        {[4, 10, 2, 7, 8].map((image) => <span key={image} style={{ backgroundImage: `url(${art(image)})` }} />)}
      </div>
      <div className="login-content"><h2 id="otp-title">{otp === "register" ? "Create your account" : "Welcome to FreshBasket"}</h2>
        <form key={otp} className="stack" onSubmit={authenticate}>
          {otp === "register" && <>
            <label>Name<input name="name" autoComplete="name" required maxLength={100} /></label>
            <label>Mobile number (+91)<input name="phone" type="tel" autoComplete="tel-national" pattern="[6-9][0-9]{9}" required /></label>
          </>}
          <label>Email<input name="email" autoFocus type="email" autoComplete="email" required /></label>
          <PasswordField registering={otp === "register"} />
          {authError && <p role="alert">{authError}</p>}
          <button className="primary" disabled={authBusy}>{otp === "register" ? "Create account" : "Sign in"}</button>
          <button type="button" className="outline" disabled={authBusy} onClick={() => { setAuthError(""); setOtp(otp === "register" ? "login" : "register"); }}>
            {otp === "register" ? "Already registered? Sign in" : "Create an account"}
          </button>
        </form>
        <p className="login-terms"><Link href="/info/terms" onClick={() => setOtp(null)}>Terms & conditions</Link> · <Link href="/info/privacy" onClick={() => setOtp(null)}>Privacy policy</Link></p>
      </div>
    </ShopDialog>}
  </>;
}
