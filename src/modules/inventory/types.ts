import { StockMovementTypeValue } from '@/types/status';

export interface StockBalance {
  id: string;
  organizationId: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  reservedQuantity: number;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  organizationId: string;
  productId: string;
  warehouseId: string;
  type: StockMovementTypeValue;
  quantity: number;
  referenceType?: 'PURCHASE' | 'ORDER' | 'ADJUSTMENT' | 'TRANSFER' | 'INVENTORY';
  referenceId?: string;
  userId: string;
  userName: string;
  notes?: string;
  createdAt: string;
}
