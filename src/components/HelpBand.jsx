import { ButtonLink } from "./Button";
import { HeadsetIcon } from "./Icons";

export default function HelpBand() {
  return (
    <section className="bg-grad py-8 text-white">
      <div className="wrap flex flex-col items-start justify-between gap-5 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex items-center gap-4">
          <span className="grid size-[52px] flex-none place-items-center rounded-full bg-white/18">
            <HeadsetIcon className="size-6" />
          </span>
          <div>
            <h3 className="mb-1 text-xl text-white">Need help choosing or servicing a product?</h3>
            <p className="text-[15px] text-[#EAF5FF]">Talk to our team or visit an authorised dealer near you.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink to="/contact" variant="white">Contact us</ButtonLink>
          <ButtonLink to="/dealers" variant="ghost">Find a dealer</ButtonLink>
        </div>
      </div>
    </section>
  );
}
