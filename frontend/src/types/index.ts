export interface Product {
  _id: string;
  sku: string;
  name: string;
  category: string;
  brand: string;
  unit: string;
  price: number;
  stock: number;
}

export interface OrderItem {
  sku: string;
  name: string;
  qty: number;
}

export interface Order {
  _id: string;
  idempotencyKey: string;
  items: OrderItem[];
  status: string;
  attempts: number;
  supplierOrderId?: string;
  failureReason?: string;
  createdAt: string;
}
