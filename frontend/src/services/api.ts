import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

export interface CatalogueImportReport {
  created: number;
  updated: number;
  skipped: number;
  errors: { row: number; sku: string | null; reason: string }[];
}

interface ImportProductsResponse {
  report: CatalogueImportReport;
}

export const importProducts = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post<ImportProductsResponse>("/products/import", formData);

  return response.data;
};

export default api;
