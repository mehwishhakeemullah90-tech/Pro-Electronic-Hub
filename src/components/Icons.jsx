// Small inline SVG icon set (no icon library needed).
const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
const make = (paths, extra = {}) =>
  function Icon({ className = "size-5", ...rest }) {
    return (
      <svg {...base} {...extra} className={className} {...rest}>
        {paths}
      </svg>
    );
  };

export const SearchIcon = make(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const CompareIcon = make(<><path d="M7 4 3 8l4 4" /><path d="M3 8h13" /><path d="m17 20 4-4-4-4" /><path d="M21 16H8" /></>);
export const MenuIcon = make(<path d="M4 7h16M4 12h16M4 17h16" />);
export const CloseIcon = make(<path d="M6 6l12 12M18 6 6 18" />);
export const ArrowIcon = make(<><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>, { strokeWidth: 2.2 });
export const PinIcon = make(<><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>);
export const ChatIcon = make(<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />);
export const WhatsAppIcon = make(<><path d="M3 21l1.7-5A9 9 0 1 1 8 19.3z" /><path d="M9 8.5c0 3.6 2.9 6.5 6.5 6.5l1-1.8-2.3-1.1-1 1a5 5 0 0 1-2.3-2.3l1-1L10.8 7.5z" /></>, { strokeWidth: 1.8 });
export const ToolIcon = make(<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z" />);
export const ShieldIcon = make(<><path d="M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></>);
export const LeafIcon = make(<><path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z" /><path d="M5 19 13 11" /></>);
export const StoreIcon = make(<><path d="M4 9h16l-1-5H5z" /><path d="M5 9v11h14V9" /><path d="M10 20v-5h4v5" /></>);
export const HeadsetIcon = make(<><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></>);
export const ChevronLeftIcon = make(<path d="m15 5-7 7 7 7" />, { strokeWidth: 2.2 });
export const ChevronRightIcon = make(<path d="m9 5 7 7-7 7" />, { strokeWidth: 2.2 });
export const ImageIcon = make(<><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>, { strokeWidth: 1.8 });
