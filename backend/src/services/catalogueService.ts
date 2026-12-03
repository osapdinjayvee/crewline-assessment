import fs from "node:fs";
import csv from "csv-parser";
import Product from "../models/Product.js";

interface CatalogueRow {
  supplier_sku?: string;
  name?: string;
  category?: string;
  brand?: string;
  uom?: string;
  price_ex_gst?: string;
  stock?: string;
}

interface SkippedRow {
  row: number;
  sku: string | null;
  reason: string;
}

interface ImportReport {
  created: number;
  updated: number;
  skipped: number;
  reasons: string[];
  errors: SkippedRow[];
}

function parseNumber(value?: string): number {
  if (!value?.trim()) return NaN;

  // Handles prices such as "1,249.00"
  return Number(value.replace(/,/g, "").trim());
}

function validateRow(row: CatalogueRow): string | null {
  if (!row.supplier_sku?.trim()) return "Missing SKU";
  if (!row.name?.trim()) return "Missing product name";
  if (!row.category?.trim()) return "Missing category";
  if (!row.brand?.trim()) return "Missing brand";
  if (!row.uom?.trim()) return "Missing unit";

  const price = parseNumber(row.price_ex_gst);
  const stock = parseNumber(row.stock);

  if (!Number.isFinite(price) || price < 0) {
    return "Invalid price";
  }

  if (!row.stock?.trim()) return "Missing stock";

  if (!Number.isInteger(stock) || stock < 0) {
    return "Invalid stock";
  }

  return null;
}

export async function importCatalogue(
  filePath: string
): Promise<ImportReport> {
  const report: ImportReport = {
    created: 0,
    updated: 0,
    skipped: 0,
    reasons: [],
    errors: [],
  };

  const rows: CatalogueRow[] = [];

  await new Promise<void>((resolve, reject) => {
    fs.createReadStream(filePath)
      .on("error", reject)
      .pipe(csv())
      .on("data", (row: CatalogueRow) => rows.push(row))
      .on("end", resolve)
      .on("error", reject);
  });

  for (const [index, row] of rows.entries()) {
    const lineNumber = index + 2;
    const error = validateRow(row);

    if (error) {
      report.skipped++;
      report.reasons.push(`Row ${lineNumber}: ${error}`);
      report.errors.push({
        row: lineNumber,
        sku: row.supplier_sku?.trim() || null,
        reason: error,
      });
      continue;
    }

    const sku = row.supplier_sku!.trim().toUpperCase();

    const productData = {
      sku,
      name: row.name!.trim().replace(/\s+/g, " "),
      category: row.category!.trim(),
      brand: row.brand!.trim(),
      unit: row.uom!.trim(),
      price: parseNumber(row.price_ex_gst),
      stock: parseNumber(row.stock),
    };

    const result = await Product.updateOne(
      { sku },
      { $set: productData },
      { upsert: true }
    );

    if (result.upsertedCount > 0) {
      report.created++;
    } else {
      report.updated++;
    }
  }

  return report;
}
