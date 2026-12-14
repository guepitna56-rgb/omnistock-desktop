/**
 * STATUS CENTRALIZADOS — SAD SEÇÃO 7
 * Nunca utilizar strings arbitrárias espalhadas pelo código.
 */

export const OrderStatus = {
  DRAFT: 'DRAFT',
  CONFIRMED: 'CONFIRMED',
  PICKING: 'PICKING',
  PICKED: 'PICKED',
  CHECKING: 'CHECKING',
  CHECKED: 'CHECKED',
  READY_TO_SHIP: 'READY_TO_SHIP',
  SHIPPED: 'SHIPPED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type OrderStatusType = typeof OrderStatus[keyof typeof OrderStatus];

export const PurchaseStatus = {
  DRAFT: 'DRAFT',
  REQUESTED: 'REQUESTED',
  APPROVED: 'APPROVED',
  ORDERED: 'ORDERED',
  RECEIVED: 'RECEIVED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type PurchaseStatusType = typeof PurchaseStatus[keyof typeof PurchaseStatus];

export const StockMovementType = {
  PURCHASE_ENTRY: 'ENTRADA_COMPRA',
  ADJUSTMENT_ENTRY: 'ENTRADA_AJUSTE',
  ORDER_OUT: 'SAIDA_PEDIDO',
  ADJUSTMENT_OUT: 'SAIDA_AJUSTE',
  TRANSFER: 'TRANSFERENCIA',
  INVENTORY: 'INVENTARIO',
} as const;

export type StockMovementTypeValue = typeof StockMovementType[keyof typeof StockMovementType];

export const PickingStatus = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  WITH_DIVERGENCE: 'WITH_DIVERGENCE',
} as const;

export type PickingStatusType = typeof PickingStatus[keyof typeof PickingStatus];

export const CheckingStatus = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  APPROVED: 'APPROVED',
  WITH_DIVERGENCE: 'WITH_DIVERGENCE',
} as const;

export type CheckingStatusType = typeof CheckingStatus[keyof typeof CheckingStatus];

export const InventorySessionStatus = {
  OPEN: 'OPEN',
  COUNTING: 'COUNTING',
  AWAITING_APPROVAL: 'AWAITING_APPROVAL',
  ADJUSTED: 'ADJUSTED',
  CANCELLED: 'CANCELLED',
} as const;

export type InventorySessionStatusType = typeof InventorySessionStatus[keyof typeof InventorySessionStatus];
