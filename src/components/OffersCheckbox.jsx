// Permission to send promotions. Leave it unticked by default: the customer has to choose it.
export default function OffersCheckbox() {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink">
      <input type="checkbox" name="offers" className="mt-0.5 size-[18px] flex-none accent-brand-600" />
      <span>Yes, send me discounts and offers on WhatsApp. I can reply STOP at any time.</span>
    </label>
  );
}
