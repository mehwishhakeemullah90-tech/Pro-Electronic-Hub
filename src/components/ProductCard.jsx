import { useState } from "react";
import { Link } from "react-router-dom";
import { useCanHover } from "../hooks/useMediaQuery";
import { formatPrice, getCategory, hoverPhotoUrl, imageUrl, keyFeatures, photoCount } from "../lib/catalog";
import { buttonClass } from "./Button";
import CompareButton from "./CompareButton";
import ProductImage from "./ProductImage";
import Reveal from "./Reveal";

// Card photo. With a mouse: hovering cross-fades to the second official photo and slides up
// a panel of feature chips taken from the product's specs. On touch screens: a photo-count badge.
function CardPhotos({ product: p }) {
  const canHover = useCanHover();
  const main = imageUrl(p);
  const second = hoverPhotoUrl(p);
  const count = photoCount(p);
  const chips = keyFeatures(p);
  const [secondReady, setSecondReady] = useState(false);
  const fades = canHover && second && secondReady;
  const zoom = "transition-[opacity,transform] duration-400 ease-out group-hover:scale-105 group-focus-within:scale-105 fade-only";

  return (
    <>
      <div className={`absolute inset-0 ${zoom} ${fades ? "group-hover:opacity-0 group-focus-within:opacity-0" : ""}`}>
        <ProductImage src={main} alt={p.name} className="p-[8%]" />
      </div>

      {canHover && second && (
        // Rendered (hidden) from the start so the photo is already loaded when the card is hovered.
        <img
          src={second}
          alt=""
          aria-hidden="true"
          decoding="async"
          onLoad={() => setSecondReady(true)}
          onError={() => setSecondReady(false)}
          className={`absolute inset-0 size-full object-contain p-[8%] opacity-0 ${zoom} ${secondReady ? "group-hover:opacity-100 group-focus-within:opacity-100" : ""}`}
        />
      )}

      {canHover && main && chips.length > 0 && (
        <div
          aria-hidden="true"
          className="fade-only absolute inset-x-1.5 bottom-1.5 translate-y-[115%] rounded-xl border border-white/70 bg-white/70 p-2 opacity-0 shadow-soft backdrop-blur-md transition-[opacity,transform] duration-400 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
        >
          <ul className="flex flex-wrap gap-1">
            {chips.map((c) => (
              <li key={c} className="max-w-full truncate rounded-full border border-line bg-brand-50/90 px-2 py-0.5 text-[11px] font-semibold leading-snug text-brand-900">
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!canHover && count > 1 && (
        <span className="absolute bottom-2 right-2 rounded-full border border-line bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-brand-900 backdrop-blur-sm">
          {count} photos
        </span>
      )}
    </>
  );
}

export default function ProductCard({ product: p, title, points = [] }) {
  const url = `/product/${p.id}`;
  const price = formatPrice(p.price?.mrp);
  return (
    <Reveal
      as="article"
      className="group flex flex-col gap-2 rounded-[14px] border border-line bg-white p-2.5 transition duration-300 hover:-translate-y-1.5 hover:border-brand-400 hover:shadow-lift sm:rounded-[18px] sm:p-4"
    >
      <Link to={url} aria-label={`View ${p.name}`} className="relative mb-1.5 block aspect-square overflow-hidden rounded-[14px] bg-card-media">
        <CardPhotos product={p} />
      </Link>
      <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-brand-600">{getCategory(p.category)?.name}</span>
      <h3 className="text-sm sm:text-[15.5px]">
        <Link to={url} className="text-brand-900 hover:text-brand-600">
          {title || p.series}
        </Link>
      </h3>
      <p className="break-words text-[13px] text-muted">
        Model: <strong className="text-ink">{p.model}</strong>
      </p>
      {price && (
        <p className="text-[15px] font-bold text-brand-600 sm:text-[17px]">
          <span className="sr-only">MRP </span>
          {price}
        </p>
      )}
      {points.length > 0 && (
        <ul className="mb-1.5 mt-0.5 hidden list-disc pl-[18px] text-[13px] text-muted sm:block">
          {points.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-1.5">
        <Link to={url} className={buttonClass("outline", "sm", "w-full sm:w-auto")}>
          View details
        </Link>
        <CompareButton id={p.id} />
      </div>
    </Reveal>
  );
}
