export function Eyebrow({ children, className = "" }) {
  return (
    <span className={`mb-2.5 inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.12em] text-brand-600 before:h-0.5 before:w-6 before:rounded-full before:bg-current ${className}`}>
      {children}
    </span>
  );
}

export function SectionTitle({ children, className = "" }) {
  return <h2 className={`max-w-[620px] text-[clamp(1.8rem,3vw,2.5rem)] font-extrabold ${className}`}>{children}</h2>;
}

export default function SectionHead({ eyebrow, title, action, center = false }) {
  if (center)
    return (
      <div className="mb-7 flex flex-col items-center text-center">
        <Eyebrow>{eyebrow}</Eyebrow>
        <SectionTitle className="mx-auto">{title}</SectionTitle>
      </div>
    );
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <SectionTitle>{title}</SectionTitle>
      </div>
      {action}
    </div>
  );
}
