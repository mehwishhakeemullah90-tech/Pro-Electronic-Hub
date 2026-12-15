import { useCompare } from "../context/CompareContext";
import { CompareIcon } from "./Icons";

export default function CompareButton({ id, className = "" }) {
  const { has, toggle } = useCompare();
  const on = has(id);
  return (
    <button
      type="button"
      onClick={() => toggle(id)}
      aria-pressed={on}
      className={`inline-flex cursor-pointer items-center gap-1.5 px-1.5 py-2 text-[13px] font-semibold transition-colors hover:text-brand-600 ${on ? "text-brand-600" : "text-muted"} ${className}`}
    >
      <CompareIcon className="size-3.5" />
      {on ? "Added" : "Compare"}
    </button>
  );
}
