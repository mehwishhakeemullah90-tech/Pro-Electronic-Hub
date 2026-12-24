import { Link } from "react-router-dom";

// One place for every button style on the site.
const VARIANTS = {
  primary: "border-2 border-transparent bg-grad text-white shadow-btn hover:text-white hover:shadow-[0_12px_26px_rgb(7_85_201/0.35)]",
  white: "border-2 border-transparent bg-white text-brand-600 hover:text-brand-700",
  ghost: "border-2 border-white text-white hover:bg-white/12 hover:text-white",
  whatsapp: "border-2 border-transparent bg-[#0F7A3E] text-white shadow-soft hover:bg-[#0B6331]",
  outline: "border-[1.5px] border-brand-600 bg-white text-brand-600 hover:bg-brand-600 hover:text-white",
};
const SIZES = {
  md: "px-[22px] py-3 text-[15px]",
  sm: "px-4 py-2 text-[13px]",
};

export function buttonClass(variant = "primary", size = "md", extra = "") {
  return [
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold",
    "cursor-pointer transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-400/30",
    VARIANTS[variant],
    SIZES[size],
    extra,
  ].join(" ");
}

export function ButtonLink({ to, variant, size, className = "", children, ...rest }) {
  return (
    <Link to={to} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}

export default function Button({ variant, size, className = "", type = "button", children, ...rest }) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}
