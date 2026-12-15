import { Fragment } from "react";
import { Link } from "react-router-dom";

// crumbs: [{ label, to? }] – the last item is plain text.
export default function PageHero({ title, subtitle, crumbs = [] }) {
  return (
    <section className="bg-grad py-[clamp(44px,6vw,72px)] text-white">
      <div className="wrap">
        {crumbs.length > 0 && (
          <p className="mb-3.5 text-[13.5px] text-sky-soft">
            {crumbs.map((c, i) => (
              <Fragment key={i}>
                {i > 0 && " / "}
                {c.to ? (
                  <Link to={c.to} className="text-white hover:text-white hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  c.label
                )}
              </Fragment>
            ))}
          </p>
        )}
        <h1 className="mb-2 text-[clamp(2rem,4.5vw,3rem)] font-extrabold text-white">{title}</h1>
        {subtitle && <p className="max-w-[620px] text-[#EAF5FF]">{subtitle}</p>}
      </div>
    </section>
  );
}
