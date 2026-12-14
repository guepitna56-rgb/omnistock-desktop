import { PurchaseStatusType } from '@/types/status';

export interface PurchaseOrderItem {
  id: string;
  purchaseOrderId: string;
  productId: string;
  productName: string;
  sku: string;
  quantityRequested: number;
  quantityReceived: number;
  unitCost: number;
  totalCost: number;
}

export interface PurchaseOrder {
  id: string;
  organizationId: string;
  purchaseNumber: string;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  status: PurchaseStatusType;
  items: PurchaseOrderItem[];
  totalCost: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  receivedAt?: string;
  receivedByUserId?: string;
}
