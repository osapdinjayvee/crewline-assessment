import { randomInt } from "node:crypto";

interface SupplierOrderResult {
  success: boolean;
  supplierOrderId?: string;
  message?: string;
}

export async function placeSupplierOrder(): Promise<SupplierOrderResult> {
  // Simulate a supplier API request.
  await new Promise((resolve) => setTimeout(resolve, 300));

  // Approximately 30% chance of failure.
  const failed = randomInt(100) < 30;

  if (failed) {
    return {
      success: false,
      message: "Mock supplier temporarily unavailable",
    };
  }

  return {
    success: true,
    supplierOrderId: `SUP-${Date.now()}-${randomInt(1000, 9999)}`,
  };
}
