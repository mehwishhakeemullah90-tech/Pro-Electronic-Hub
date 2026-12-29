import { useEffect } from "react";

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} – Electronic Hub` : "Electronic Hub – Haier Home Appliances";
  }, [title]);
}
