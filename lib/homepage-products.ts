import type { Product } from "./catalog";

export const topDealsPath = "/top-deals";

export const homepageSectionLabels = {
  "popular-picks": "Popular picks",
  "top-deals": "Today’s top deals",
} as const;

export type HomepageSectionId = keyof typeof homepageSectionLabels;
export type HomepageProducts = Record<HomepageSectionId, Product[]>;

export type HomepageProductSelection = {
  mode: "automatic" | "manual";
  revision: number;
  productIds: string[];
};

export type HomepageCatalogProduct = Pick<Product, "id" | "name" | "size" | "category" | "price" | "mrp" | "stock">
  & { published: boolean };

export type HomepageProductEditor = {
  sections: Record<HomepageSectionId, HomepageProductSelection>;
  products: HomepageCatalogProduct[];
  automaticIds: Record<HomepageSectionId, string[]>;
  dealsCategoryActive: boolean;
};
