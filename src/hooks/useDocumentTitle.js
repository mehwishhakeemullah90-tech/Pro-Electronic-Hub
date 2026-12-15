import { useEffect } from "react";

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} – Pro Electronic Hub` : "Pro Electronic Hub – Haier Home Appliances";
  }, [title]);
}
