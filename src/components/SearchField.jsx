import { SearchIcon } from "./Icons";

export default function SearchField({ value, onChange, autoFocus = false, name = "q", inputRef }) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-brand-50 py-1 pl-[18px] pr-1 focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-400/15">
      <SearchIcon className="size-[18px] flex-none text-muted" />
      <span className="sr-only">Search products</span>
      <input
        ref={inputRef}
        type="search"
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus={autoFocus}
        placeholder="Search by product name or model number…"
        className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] text-ink outline-none placeholder:text-muted/80"
      />
    </label>
  );
}
