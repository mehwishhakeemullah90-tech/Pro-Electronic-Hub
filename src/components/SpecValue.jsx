import { PENDING } from "../lib/catalog";

const Pending = ({ children }) => <span className="rounded-md bg-[#FFF4E0] px-2 py-0.5 text-[13px] font-medium text-[#A15C00]">{children}</span>;

// Highlights values that Haier still has to confirm.
export default function SpecValue({ value }) {
  if (value === PENDING) return <Pending>{PENDING}</Pending>;
  const m = /pending Haier confirmation/i.exec(value);
  if (!m) return value;
  return (
    <>
      {value.slice(0, m.index)}
      <Pending>{m[0]}</Pending>
      {value.slice(m.index + m[0].length)}
    </>
  );
}
