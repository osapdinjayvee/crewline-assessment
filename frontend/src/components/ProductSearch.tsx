interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function ProductSearch({ value, onChange }: Props) {
  return (
    <input
      type="search"
      aria-label="Search by SKU or product name"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="Search by SKU or product name..."
      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
    />
  );
}
