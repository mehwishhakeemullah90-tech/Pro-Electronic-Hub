import { useState } from "react";
import { ImageIcon } from "./Icons";

export function Placeholder({ text = "Photo coming soon", className = "" }) {
  return (
    <div className={`grid size-full place-items-center bg-[linear-gradient(160deg,#F7FBFF_0%,#DCEFFF_100%)] p-3 text-center text-[13px] font-semibold text-brand-600 ${className}`}>
      <div>
        <ImageIcon className="mx-auto mb-1.5 size-[34px] opacity-70" />
        {text}
      </div>
    </div>
  );
}

// Shows the local product photo; if the file is missing it shows "Photo coming soon".
export default function ProductImage({ src, alt, className = "", eager = false }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <Placeholder />;
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`size-full object-contain ${className}`}
    />
  );
}
