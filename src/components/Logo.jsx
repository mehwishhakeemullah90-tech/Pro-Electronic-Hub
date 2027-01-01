import { Link } from "react-router-dom";

// The official logo image. The file is 1107×132 (3× the shown size, so it stays sharp on
// high-resolution screens); CSS sets the height and the width follows the aspect ratio.
// `light` uses the white-text version for dark backgrounds (the footer).
// On phones the height is as large as fits beside the header's three round buttons
// (screen width − 224px of padding, gap and four buttons, ÷ 8.4 for the logo's shape), never above 30px.
const PHONE_FIT = "h-[min(30px,calc((100vw_-_224px)/8.4))] sm:h-10";

export default function Logo({ light = false, size = PHONE_FIT }) {
  return (
    <Link to="/" aria-label="Electronic Hub home" className="flex shrink-0 items-center">
      <img
        src={light ? "/images/brand/electronic-hub-logo-white.png" : "/images/brand/electronic-hub-logo-web.png"}
        alt="Electronic Hub"
        width={1107}
        height={132}
        className={`${size} w-auto max-w-none select-none`}
        draggable="false"
      />
    </Link>
  );
}
