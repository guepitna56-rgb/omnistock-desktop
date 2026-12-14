import { OrderStatusType } from '@/types/status';

export interface SalesOrderItem {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  sku: string;
  quantityRequested: number;
  quantitySeparated: number;
  quantityChecked: number;
  unitPrice: number;
  discount: number;
  totalPrice: number;
  location?: string;
}

export interface SalesOrder {
  id: string;
  organizationId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  sellerId?: string;
  sellerName?: string;
  status: OrderStatusType;
  items: SalesOrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}
