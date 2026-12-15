import { Link } from "react-router-dom";
import { getProduct, imageUrl, productsIn } from "../lib/catalog";
import { ArrowIcon } from "./Icons";
import ProductImage from "./ProductImage";
import Reveal from "./Reveal";

export default function CategoryCard({ category: c }) {
  const hero = getProduct(c.heroProduct);
  return (
    <Reveal>
      <Link
        to={`/category/${c.slug}`}
        className="group flex h-full flex-col gap-3 rounded-[18px] border border-line bg-white p-[18px] text-ink transition duration-300 hover:-translate-y-1.5 hover:border-brand-400 hover:text-ink hover:shadow-lift"
      >
        <div className="grid aspect-square place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_40%,#fff_0%,#EEF6FF_70%)] p-[16%]">
          <ProductImage src={imageUrl(hero)} alt={c.name} className="transition duration-300 group-hover:scale-105" />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base">{c.name}</h3>
            <small className="text-[13px] text-muted">{productsIn(c.slug).length} models</small>
          </div>
          <span className="grid size-8 flex-none place-items-center rounded-full bg-brand-100 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
            <ArrowIcon className="size-4" />
          </span>
        </div>
      </Link>
    </Reveal>
  );
}
