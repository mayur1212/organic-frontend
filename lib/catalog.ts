export const shop = {
  name: "FreshBasket",
  location: "Pune",
  shipping: 49,
  freeShippingAt: 499,
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export const money = (value: number) => currency.format(value);

export type Category = {
  id: string;
  name: string;
  image: number;
  imageUrl: string;
  bannerUrl: string;
  description: string;
  brand: string;
  position: number;
  showOnHome: boolean;
  showInHeader: boolean;
  headerVisible?: boolean;
  active: boolean;
};

export const categoryHref = (slug: string) => `/categories/${slug}`;
export const isCategorySlug = (slug: string) => slug.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

export type Product = { id: string; name: string; category: string; price: number; mrp: number; size: string; stock: number; image: number; imageUrl?: string; active: boolean };

export type ProductDetail = Product & { galleryImages?: string[] };
export type AdminProduct = ProductDetail & { popular: boolean; position: number };
export const maxGalleryImages = 11;

export const products: Product[] = [
  { id: "farm-vegetables", name: "Farm Fresh Vegetable Basket", category: "produce", price: 199, mrp: 249, size: "1 kg", stock: 30, image: 4, active: true },
  { id: "farm-dairy", name: "Fresh Milk & Eggs Combo", category: "dairy", price: 149, mrp: 179, size: "1 L + 6 eggs", stock: 18, image: 5, active: true },
  { id: "seafood-combo", name: "Chicken & Seafood Combo", category: "meat", price: 349, mrp: 399, size: "750 g", stock: 10, image: 6, active: true },
  { id: "pantry-staples", name: "Everyday Pantry Staples", category: "pantry", price: 399, mrp: 499, size: "3-pack", stock: 24, image: 7, active: true },
  { id: "breakfast-bundle", name: "Oats, Honey & Berries Bundle", category: "breakfast", price: 299, mrp: 349, size: "3-pack", stock: 20, image: 8, active: true },
  { id: "wireless-headphones", name: "Wireless Headphones", category: "electronics", price: 1099, mrp: 1499, size: "1 unit", stock: 12, image: 9, active: true },
  { id: "artisan-bread", name: "Artisan Bread & Olives", category: "bakery", price: 229, mrp: 279, size: "500 g", stock: 14, image: 10, active: true },
  { id: "citrus-drinks", name: "Citrus Refreshment Pack", category: "drinks", price: 129, mrp: 149, size: "4 bottles", stock: 32, image: 11, active: true },
  { id: "pantry-value-pack", name: "Family Pantry Value Pack", category: "value-packs", price: 599, mrp: 699, size: "Family pack", stock: 16, image: 3, active: true },
];
