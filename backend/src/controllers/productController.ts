import { Request, Response } from "express";
import fs from "node:fs/promises";
import { importCatalogue } from "../services/catalogueService.js";
import Product from "../models/Product.js";

export async function uploadCatalogue(req: Request, res: Response) {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please upload an XLSX or CSV file using the 'file' field.",
    });
  }

  try {
    const report = await importCatalogue(req.file.path, req.file.originalname);

    return res.json({
      success: true,
      message: "Catalogue import completed.",
      report,
    });
  } catch (error) {
    console.error("Catalogue import failed:", error);

    return res.status(500).json({
      success: false,
      message: "Catalogue import failed.",
    });
  } finally {
    await fs.unlink(req.file.path).catch(() => undefined);
  }
}

export async function getProducts(_req: Request, res: Response) {
  try {
    const products = await Product.find().sort({ sku: 1 });

    return res.json({
      success: true,
      data: products,
    });
  } catch (error) {
    console.error("Failed to retrieve products:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve products.",
    });
  }
}
