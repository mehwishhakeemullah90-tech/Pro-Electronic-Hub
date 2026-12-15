import { Link } from "react-router-dom";

export default function Logo({ light = false }) {
  return (
    <Link to="/" aria-label="Pro Electronic Hub home" className={`flex items-center gap-2.5 font-extrabold leading-none ${light ? "text-white hover:text-white" : "text-brand-900 hover:text-brand-900"}`}>
      <span className={`grid size-[38px] place-items-center rounded-[11px] text-xl font-extrabold ${light ? "bg-white text-brand-600" : "bg-grad text-white"}`}>P</span>
      <span>
        <span className="block text-lg tracking-wide">PRO</span>
        <small className={`mt-[3px] block text-[9px] font-bold tracking-[0.22em] ${light ? "text-[#9CC3FF]" : "text-brand-600"}`}>ELECTRONIC HUB</small>
      </span>
    </Link>
  );
}
