import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../../lib/catalog";
import { adminApi } from "../api";
import { Alert, Card, Loading, PageTitle, formatDateTime, useAdminTitle } from "../ui";

export default function Dashboard() {
  useAdminTitle("Dashboard");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    adminApi("/dashboard").then(setData, (e) => setError(e.message));
  }, []);

  if (error) return <Alert type="error">{error}</Alert>;
  if (!data) return <Loading />;
  return (
    <>
      <PageTitle title="Dashboard" subtitle={`${data.total} products in the catalogue.`} />
      {data.new_leads !== null && data.new_leads !== undefined && (
        <Link to="/admin/leads?status=new"
          className="mb-4 flex items-center justify-between gap-4 rounded-[18px] border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-brand-400 sm:p-5">
          <span>
            <span className="block text-[13px] font-semibold text-muted">New leads</span>
            <span className="mt-1 block text-3xl font-extrabold text-brand-900">{data.new_leads}</span>
          </span>
          <span className="text-sm font-semibold text-brand-600">View leads →</span>
        </Link>
      )}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
        {data.categories.map((c) => (
          <Link key={c.slug} to={`/admin/products?category=${c.slug}`}
            className="rounded-[18px] border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-brand-400 sm:p-5">
            <span className="block text-[13px] font-semibold text-muted">{c.name}</span>
            <span className="mt-1 block text-3xl font-extrabold text-brand-900">{c.count}</span>
          </Link>
        ))}
      </div>
      <Card title="Last 10 price changes" action={<Link to="/admin/products?sort=updated_desc" className="text-sm font-semibold">All products →</Link>}>
        {data.recent_price_changes.length === 0 ? (
          <p className="text-muted">No prices have been changed in the admin panel yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-muted">
                  <th className="py-2 pr-3 font-semibold">When</th>
                  <th className="py-2 pr-3 font-semibold">Model</th>
                  <th className="py-2 pr-3 font-semibold">Old MRP</th>
                  <th className="py-2 pr-3 font-semibold">New MRP</th>
                  <th className="py-2 font-semibold">How</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_price_changes.map((h) => (
                  <tr key={h.id} className="border-b border-line last:border-0">
                    <td className="whitespace-nowrap py-2.5 pr-3">{formatDateTime(h.changed_at)}</td>
                    <td className="py-2.5 pr-3 font-semibold"><Link to={`/admin/products/${h.product_id}`}>{h.model ?? h.product_id}</Link></td>
                    <td className="whitespace-nowrap py-2.5 pr-3 text-muted">{formatPrice(h.old_mrp) ?? "—"}</td>
                    <td className="whitespace-nowrap py-2.5 pr-3 font-semibold text-brand-600">{formatPrice(h.new_mrp)}</td>
                    <td className="py-2.5">{h.source === "import" ? "CSV import" : "Edited"}{h.note ? ` · ${h.note}` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
