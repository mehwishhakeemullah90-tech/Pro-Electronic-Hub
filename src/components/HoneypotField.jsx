// Spam trap: a field people never see or reach with the keyboard, so only bots fill it in.
// The server quietly ignores any form where it has a value.
export default function HoneypotField() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] top-0 h-px w-px overflow-hidden opacity-0">
      <label>
        Leave this field empty
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}
