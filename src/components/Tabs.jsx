// Pill-shaped filter tabs. items: [{ value, label }]
export default function Tabs({ items, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="no-scrollbar mb-[26px] flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
      {items.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={`cursor-pointer whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition duration-200 ${
              active ? "border-transparent bg-grad text-white" : "border-line bg-white text-brand-900 hover:border-brand-400 hover:text-brand-600"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
