import { useEffect, useMemo, useState } from "react";
import api from "./services/api";
import type { Product, Order } from "./types";
import ProductSearch from "./components/ProductSearch";
import ProductTable from "./components/ProductTable";
import CatalogueUpload from "./components/CatalogueUpload";
import OrderTable from "./components/OrderTable";

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  function loadDashboard(signal?: AbortSignal) {
    return Promise.all([
      api.get<{ data: Product[] }>("/products", { signal }),
      api.get<{ data: Order[] }>("/orders", { signal }),
    ])
      .then(([productResponse, orderResponse]) => {
        if (signal?.aborted) return;
        setProducts(productResponse.data.data);
        setOrders(orderResponse.data.data);
        setError("");
      })
      .catch((error: unknown) => {
        if (signal?.aborted) return;
        console.error(error);
        setError("Unable to load dashboard data. Check that the backend is running.");
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });
  }

  useEffect(() => {
    const controller = new AbortController();
    void loadDashboard(controller.signal);
    return () => controller.abort();
  }, []);

  async function refreshDashboard() {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  }

  const filteredProducts = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return products;

    return products.filter(
      (product) =>
        product.sku.toLowerCase().includes(query) ||
        product.name.toLowerCase().includes(query)
    );
  }, [products, search]);

  const failedOrders = orders.filter((order) => order.status === "failed").length;
  const lowStockProducts = products.filter(
    (product) => product.stock > 0 && product.stock < 10
  ).length;

  if (loading) {
    return (
      <div role="status" className="flex min-h-screen items-center justify-center text-slate-500">
        Loading dashboard...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">CrewLine Supplier Sync</h1>
            <p className="text-sm text-slate-500">Supplier catalogue and order management</p>
          </div>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void refreshDashboard()}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard label="Total Products" value={products.length} />
          <SummaryCard label="Total Orders" value={orders.length} />
          <SummaryCard label="Low Stock Products" value={lowStockProducts} />
          <SummaryCard label="Failed Orders" value={failedOrders} danger />
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Supplier Catalogue</h2>
            <p className="text-sm text-slate-500">Search and monitor supplier product availability.</p>
          </div>
          <ProductSearch value={search} onChange={setSearch} />
          <CatalogueUpload onImported={loadDashboard} />
          <ProductTable products={filteredProducts} />
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent Orders</h2>
            <p className="text-sm text-slate-500">Track supplier order processing and status updates.</p>
          </div>
          <OrderTable orders={orders} />
        </section>

        <footer className="border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
          CrewLine Technical Assessment · Supplier Integration Demo
        </footer>
      </div>
    </main>
  );
}

function SummaryCard({
  label,
  value,
  danger = false,
}: {
  label: string;
  value: number;
  danger?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${danger ? "text-red-600" : "text-slate-900"}`}>
        {value}
      </p>
    </div>
  );
}
