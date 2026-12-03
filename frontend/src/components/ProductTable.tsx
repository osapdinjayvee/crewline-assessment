import type { Product } from "../types";
import StockBadge from "./StockBadge";

interface Props {
  products: Product[];
}

export default function ProductTable({ products }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            {["SKU", "Product", "Category", "Brand", "Price", "Stock", "Status"].map((column) => (
              <th key={column} scope="col" className="px-5 py-4">{column}</th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {products.map((product) => (
            <tr key={product._id} className="hover:bg-slate-50">
              <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">{product.sku}</td>
              <td className="px-5 py-4 font-medium text-slate-900">{product.name}</td>
              <td className="px-5 py-4 text-slate-600">{product.category}</td>
              <td className="px-5 py-4 text-slate-600">{product.brand}</td>
              <td className="px-5 py-4 text-slate-600">
                {product.price.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>
              <td className="px-5 py-4 font-semibold text-slate-700">{product.stock}</td>
              <td className="px-5 py-4"><StockBadge stock={product.stock} /></td>
            </tr>
          ))}

          {products.length === 0 && (
            <tr>
              <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                No products found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
