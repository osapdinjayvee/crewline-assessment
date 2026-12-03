interface Props {
  stock: number;
}

export default function StockBadge({ stock }: Props) {
  if (stock === 0) {
    return (
      <span className="whitespace-nowrap rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
        Out of Stock
      </span>
    );
  }

  if (stock < 10) {
    return (
      <span className="whitespace-nowrap rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
        Low Stock
      </span>
    );
  }

  return (
    <span className="whitespace-nowrap rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
      In Stock
    </span>
  );
}
