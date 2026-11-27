import Link from "next/link";
import { categoryHref, type Category } from "@/lib/catalog";

export function CategoryTiles({ categories }: { categories: Category[] }) {
  return <div className="categories">{categories.map((item) => <Link href={categoryHref(item.id)} key={item.id}>
    <span className="category-art" style={item.imageUrl ? { backgroundImage: `url(${JSON.stringify(item.imageUrl)})` } : undefined} />
    <strong>{item.name}</strong>
  </Link>)}</div>;
}
