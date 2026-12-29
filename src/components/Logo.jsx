import { Link } from "react-router-dom";

export default function Logo({ light = false }) {
  return (
    <Link to="/" aria-label="Electronic Hub home" className={`flex shrink-0 items-center gap-2.5 font-extrabold leading-none ${light ? "text-white hover:text-white" : "text-brand-900 hover:text-brand-900"}`}>
      <span className={`grid size-[38px] place-items-center rounded-[11px] text-xl font-extrabold ${light ? "bg-white text-brand-600" : "bg-grad text-white"}`}>E</span>
      <span className="whitespace-nowrap text-lg tracking-wide">
        ELECTRONIC <span className={light ? "text-[#9CC3FF]" : "text-brand-600"}>HUB</span>
      </span>
    </Link>
  );
}
