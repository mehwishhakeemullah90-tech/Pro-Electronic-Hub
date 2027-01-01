import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import { AuthProvider, useAuth } from "./AuthContext";
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import Login from "./pages/Login";
import PriceImport from "./pages/PriceImport";
import ProductEdit from "./pages/ProductEdit";
import ProductList from "./pages/ProductList";
import { UnsavedProvider } from "./unsaved";

// Search engines must not list admin pages (robots.txt and the X-Robots-Tag header say the same).
function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}

function RequireAuth({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === "checking") return <div className="grid min-h-screen place-items-center bg-brand-50 text-muted">Checking sign-in…</div>;
  if (status !== "signed-in") return <Navigate to={`/admin/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return children;
}

export default function AdminApp() {
  useNoIndex();
  return (
    <AuthProvider>
      <UnsavedProvider>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route element={<RequireAuth><AdminLayout /></RequireAuth>}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<ProductList />} />
            <Route path="products/:id" element={<ProductEdit />} />
            <Route path="prices/import" element={<PriceImport />} />
            <Route path="leads" element={<Leads />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Routes>
      </UnsavedProvider>
    </AuthProvider>
  );
}
