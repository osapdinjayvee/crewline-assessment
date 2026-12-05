import fs from "node:fs";
import path from "node:path";
import csv from "csv-parser";
import ExcelJS from "exceljs";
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

interface ParsedCatalogueRow {
  lineNumber: number;
  row: CatalogueRow;
}

const CATALOGUE_COLUMNS: ReadonlySet<keyof CatalogueRow> = new Set([
  "supplier_sku",
  "name",
  "category",
  "brand",
  "uom",
  "price_ex_gst",
  "stock",
]);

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

function isXlsxFile(filePath: string, originalName?: string): boolean {
  return path.extname(originalName ?? filePath).toLowerCase() === ".xlsx";
}

function cellValueToString(
  value: ExcelJS.CellValue,
  fallbackText = ""
): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (value instanceof Date) return value.toISOString();

  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("");
    }
    if ("result" in value) {
      return cellValueToString(value.result as ExcelJS.CellValue, fallbackText);
    }
    if ("text" in value) {
      return String(value.text ?? "");
    }
  }

  return fallbackText;
}

function cellToString(cell: ExcelJS.Cell): string {
  return cellValueToString(cell.value, cell.text ?? "");
}

async function readXlsxRows(filePath: string): Promise<ParsedCatalogueRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error("No worksheet found in XLSX file.");
  }

  const headerMap = new Map<number, keyof CatalogueRow>();
  const headerRow = worksheet.getRow(1);
  headerRow.eachCell((cell, colNumber) => {
    const header = cellToString(cell).trim() as keyof CatalogueRow;
    if (CATALOGUE_COLUMNS.has(header)) {
      headerMap.set(colNumber, header);
    }
  });

  const rows: ParsedCatalogueRow[] = [];

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
    const excelRow = worksheet.getRow(rowNumber);
    const row: CatalogueRow = {};
    let hasValue = false;

    for (const [colNumber, field] of headerMap.entries()) {
      const value = cellToString(excelRow.getCell(colNumber));
      if (value.trim() !== "") {
        hasValue = true;
      }
      row[field] = value;
    }

    if (hasValue) {
      rows.push({ lineNumber: rowNumber, row });
    }
  }

  return rows;
}

async function readCsvRows(filePath: string): Promise<ParsedCatalogueRow[]> {
  const rawRows: CatalogueRow[] = [];

  await new Promise<void>((resolve, reject) => {
    fs.createReadStream(filePath)
      .on("error", reject)
      .pipe(csv())
      .on("data", (row: CatalogueRow) => rawRows.push(row))
      .on("end", resolve)
      .on("error", reject);
  });

  return rawRows.map((row, index) => ({
    lineNumber: index + 2,
    row,
  }));
}

export async function importCatalogue(
  filePath: string,
  originalName?: string
): Promise<ImportReport> {
  const report: ImportReport = {
    created: 0,
    updated: 0,
    skipped: 0,
    reasons: [],
    errors: [],
  };

  const rows = isXlsxFile(filePath, originalName)
    ? await readXlsxRows(filePath)
    : await readCsvRows(filePath);

  for (const { lineNumber, row } of rows) {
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
