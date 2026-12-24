import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { WhatsAppProvider } from "../context/WhatsAppContext";
import CompareTray from "./CompareTray";
import Footer from "./Footer";
import Header from "./Header";
import WhatsAppButton from "./WhatsAppButton";

export default function Layout() {
  const { pathname } = useLocation();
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
        <Outlet />
      </main>
      <Footer />
      <CompareTray />
      <WhatsAppButton />
    </WhatsAppProvider>
  );
}
