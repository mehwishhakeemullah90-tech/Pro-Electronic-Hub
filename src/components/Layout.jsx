import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useCatalog, useLoadCatalog } from "../context/CatalogContext";
import { WhatsAppProvider } from "../context/WhatsAppContext";
import CompareTray from "./CompareTray";
import Footer from "./Footer";
import Header from "./Header";
import PageSkeleton from "./PageSkeleton";
import WhatsAppButton from "./WhatsAppButton";

export default function Layout() {
  const { pathname } = useLocation();
  const { status } = useCatalog();
  useLoadCatalog();
  // Start every new page at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <WhatsAppProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Header />
      <main id="main">
        {status === "ready" ? <Outlet /> : <PageSkeleton error={status === "error"} />}
      </main>
      <Footer />
      <CompareTray />
      <WhatsAppButton />
    </WhatsAppProvider>
  );
}
