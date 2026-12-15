export default function EmptyState({ children, className = "" }) {
  return <div className={`rounded-[18px] border-[1.5px] border-dashed border-[#BCD6F7] bg-brand-50 px-6 py-9 text-center text-muted ${className}`}>{children}</div>;
}
