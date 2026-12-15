import Reveal from "./Reveal";

export default function InfoCard({ icon: Icon, title, children, className = "" }) {
  return (
    <Reveal className={`rounded-[18px] border border-line bg-white p-[26px] transition duration-300 hover:-translate-y-1 hover:shadow-soft ${className}`}>
      <span className="grid size-[46px] place-items-center rounded-[14px] bg-grad text-white shadow-btn">
        <Icon className="size-[22px]" />
      </span>
      <h3 className="mb-1.5 mt-3.5 text-[17px]">{title}</h3>
      <div className="text-sm text-muted">{children}</div>
    </Reveal>
  );
}
