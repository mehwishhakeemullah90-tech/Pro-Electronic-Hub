import Button from "../components/Button";

// The site's Button plus a clear disabled look (the public site never disables buttons).
export default function AdminButton({ className = "", ...props }) {
  return <Button className={`disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 disabled:hover:shadow-none ${className}`} {...props} />;
}
