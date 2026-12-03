import type { Order } from "../types";

interface Props {
  orders: Order[];
}

export default function OrderTable({ orders }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            {["Order", "Items", "Attempts", "Status", "Date"].map((column) => (
              <th key={column} scope="col" className="px-5 py-4">{column}</th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {orders.map((order) => (
            <tr key={order._id} className={order.status === "failed" ? "bg-red-50" : "hover:bg-slate-50"}>
              <td className="px-5 py-4">
                <p className="font-semibold text-slate-800">
                  {order.supplierOrderId || order._id.slice(-8)}
                </p>
                <p className="text-xs text-slate-500">{order.idempotencyKey}</p>
              </td>
              <td className="px-5 py-4 text-slate-600">
                {order.items.map((item, index) => (
                  <div key={`${item.sku}-${index}`}>{item.name} × {item.qty}</div>
                ))}
              </td>
              <td className="px-5 py-4 text-slate-600">{order.attempts}</td>
              <td className="px-5 py-4">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  order.status === "failed"
                    ? "bg-red-100 text-red-700"
                    : order.status === "delivered"
                      ? "bg-green-100 text-green-700"
                      : "bg-blue-100 text-blue-700"
                }`}>
                  {order.status.toUpperCase()}
                </span>
                {order.failureReason && (
                  <p className="mt-1 text-xs text-red-600">{order.failureReason}</p>
                )}
              </td>
              <td className="px-5 py-4 text-slate-500">
                {new Date(order.createdAt).toLocaleString()}
              </td>
            </tr>
          ))}

          {orders.length === 0 && (
            <tr>
              <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                No orders yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
