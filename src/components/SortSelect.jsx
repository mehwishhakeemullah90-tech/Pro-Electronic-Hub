import { SORTS } from "../lib/catalog";

// "Sort by" dropdown for product grids. The choice lives in the URL as ?sort=…
export default function SortSelect({ value, onChange }) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-brand-900">
      Sort by
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer rounded-xl border border-line bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-400/15"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
    </label>
  );
}
