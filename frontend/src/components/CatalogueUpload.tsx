import { useRef, useState } from "react";
import { isAxiosError } from "axios";
import { importProducts, type CatalogueImportReport } from "../services/api";

interface Props {
  onImported: () => void | Promise<void>;
}

export default function CatalogueUpload({ onImported }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [report, setReport] = useState<CatalogueImportReport | null>(null);

  const handleUpload = async () => {
    if (!file) {
      setMessage("Please select an XLSX or CSV file.");
      return;
    }

    try {
      setLoading(true);
      setReport(null);
      setMessage("");

      const { report } = await importProducts(file);

      setReport(report);

      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      await onImported();
    } catch (error) {
      const detail = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      setMessage(typeof detail === "string" && detail ? detail : "Failed to import catalogue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="mb-2 text-lg font-semibold">Import Supplier Catalogue</h3>

      <p className="mb-4 text-sm text-slate-500">
        Upload an XLSX or CSV file to create or update supplier products.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          aria-label="Supplier catalogue file"
          disabled={loading}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setMessage("");
          }}
          className="block max-w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-medium file:text-slate-800"
        />

        <button
          type="button"
          onClick={() => void handleUpload()}
          disabled={!file || loading}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Importing..." : "Upload Catalogue"}
        </button>
      </div>

      {message && (
        <p className="mt-4 text-sm text-red-700" role="alert">{message}</p>
      )}

      {report && (
        <section aria-labelledby="catalogue-import-result" className="mt-5 border-t border-slate-200 pt-5">
          <h4 id="catalogue-import-result" className="font-semibold text-slate-900">
            Catalogue import result
          </h4>
          <p
            role="status"
            className={report.skipped > 0 ? "mt-1 text-sm text-amber-800" : "mt-1 text-sm text-green-700"}
          >
            {report.skipped > 0 ? "Completed with skipped rows." : "Completed successfully."}
          </p>

          <dl className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {([
              ["Created", report.created],
              ["Updated", report.updated],
              ["Skipped", report.skipped],
            ] as const).map(([label, count]) => (
              <div key={label} className="rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-sm text-slate-600">{label}</dt>
                <dd className="text-xl font-semibold text-slate-900">{count}</dd>
              </div>
            ))}
          </dl>

          {report.errors.length > 0 && (
            <div className="mt-5">
              <h5 className="font-semibold text-slate-900">Skipped rows</h5>
              <ul className="mt-2 divide-y divide-amber-200 rounded-lg bg-amber-50 px-4">
                {report.errors.map(({ row, sku, reason }) => (
                  <li key={row} className="py-3">
                    <p className="text-sm font-medium text-slate-900">
                      Row {row}{sku && <> · {sku}</>}
                    </p>
                    <p className="text-sm text-amber-900">{reason}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
