export type TenantScale = 'small' | 'medium' | 'large';

export type TenantStatus = 'active' | 'suspended' | 'trial' | 'pending';

export type TenantRole = 
  | 'ADMINISTRADOR'
  | 'ESTOQUISTA'
  | 'SEPARADOR'
  | 'CONFERENTE'
  | 'EXPEDICAO'
  | 'VENDEDOR'
  | 'tenant_admin'
  | 'stock_manager'
  | 'operator'
  | 'salesperson';

export interface TenantSettings {
  multiWarehouse: boolean; // Pequeno: false (1 galpão), Grande: true (múltiplos depósitos)
  batchTracking: boolean;  // Controle de lotes e datas de validade
  locationsEnabled: boolean; // Endereçamento físico: Rua / Prateleira / Nível
  blindReceipt: boolean;    // Conferência cega na entrada de mercadoria
  minStockAlert: boolean;
  maxProducts: number;
  maxUsers: number;
  maxWarehouses: number;
}

export interface Tenant {
  id: string;
  name: string;             // Razão Social
  tradeName: string;        // Nome Fantasia
  cnpjOrCpf: string;
  slug: string;             // Identificador único de acesso
  status: TenantStatus;
  planId: 'starter' | 'pro' | 'enterprise';
  scale: TenantScale;       // Pequeno ou Grande estoque
  settings: TenantSettings;
  ownerEmail: string;
  ownerName: string;
  contactPhone?: string;
  city?: string;
  state?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Plan {
  id: string;
  name: string;
  tier: 'starter' | 'pro' | 'enterprise';
  description: string;
  priceMonthly: number;
  maxProducts: number;
  maxUsers: number;
  maxWarehouses: number;
  features: string[];
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;    // Se true, gerencia o SaaS globalmente
  tenantId?: string;        // Empresa a qual pertence
  role?: TenantRole;
  createdAt: string;
}

export interface Warehouse {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  isDefault: boolean;
  address?: string;
}

export interface ProductBatch {
  id: string;
  tenantId: string;
  productId: string;
  batchNumber: string;
  quantity: number;
  manufacturingDate?: string;
  expirationDate: string;
  warehouseId?: string;
}

export interface Product {
  id: string;
  tenantId: string;
  name: string;
  sku: string;
  barcode?: string;
  category: string;
  unit: 'UN' | 'CX' | 'KG' | 'L' | 'PCT' | 'FD' | 'MT';
  costPrice: number;
  sellingPrice: number;
  minStock: number;
  currentStock: number;
  warehouseId?: string;
  location?: string; // Ex: Prateleira B-04
  batchTrackingEnabled: boolean;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export type MovementType = 
  | 'ENTRADA_COMPRA'  // Entrada por compra de fornecedor (SDR)
  | 'ENTRADA_AJUSTE'   // Entrada por ajuste positivo (SDR)
  | 'SAIDA_PEDIDO'     // Saída por pedido expedido (SDR)
  | 'SAIDA_AJUSTE'     // Saída por perda, avaria ou ajuste negativo (SDR)
  | 'TRANSFERENCIA'    // Transferência entre depósitos (SDR)
  | 'INVENTARIO'       // Ajuste derivado de contagem física (SDR)
  | 'IN_PURCHASE'
  | 'IN_RETURN'
  | 'OUT_SALE'
  | 'OUT_LOSS'
  | 'ADJUSTMENT_IN'
  | 'ADJUSTMENT_OUT';

export interface InventoryMovement {
  id: string;
  tenantId: string;
  productId: string;
  productName: string;
  type: MovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  warehouseId?: string;
  warehouseName?: string;
  batchNumber?: string;
  reason: string;
  documentNumber?: string; // NF-e, Pedido
  cost?: number;
  performedBy: {
    uid: string;
    name: string;
    email: string;
  };
  createdAt: string;
}

export interface SaaSMetrics {
  totalTenants: number;
  activeTenants: number;
  smallStockTenants: number;
  largeStockTenants: number;
  estimatedMRR: number;
  totalProductsAcrossAllTenants: number;
}

// ==========================================
// MÓDULOS OPERACIONAIS (AI RULES 6, 8, 9, 10, 11)
// ==========================================

export type OrderStatus = 
  | 'RASCUNHO'
  | 'CONFIRMADO'
  | 'EM_SEPARACAO'
  | 'SEPARADO'
  | 'EM_CONFERENCIA'
  | 'CONFERIDO'
  | 'EXPEDIDO'
  | 'FINALIZADO'
  | 'CANCELADO';

export interface Customer {
  id: string;
  tenantId: string;
  name: string;
  tradeName?: string;
  cnpjOrCpf: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  tenantId: string;
  name: string;
  tradeName?: string;
  cnpj: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantityRequested: number;
  quantitySeparated: number;
  quantityChecked: number;
  unitPrice: number;
  totalPrice: number;
  location?: string;
}

export interface Order {
  id: string;
  tenantId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  status: OrderStatus;
  items: OrderItem[];
  totalAmount: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  separatedAt?: string;
  checkedAt?: string;
  dispatchedAt?: string;
  completedAt?: string;
  canceledAt?: string;
  cancelReason?: string;
}

// ==========================================
// CICLO DE COMPRAS (SDR SEÇÃO 6)
// ==========================================

export type PurchaseStatus = 
  | 'RASCUNHO'
  | 'SOLICITADA'
  | 'APROVADA'
  | 'PEDIDA'
  | 'RECEBIDA'
  | 'FINALIZADA';

export interface PurchaseItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantityRequested: number;
  quantityReceived?: number;
  unitCost: number;
  totalCost: number;
}

export interface PurchaseOrder {
  id: string;
  tenantId: string;
  purchaseNumber: string;
  supplierId: string;
  supplierName: string;
  status: PurchaseStatus;
  warehouseId: string;
  items: PurchaseItem[];
  totalCost: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  receivedAt?: string;
  receivedBy?: { uid: string; name: string };
}

// ==========================================
// PICKING, CONFERÊNCIA E EXPEDIÇÃO (SDR SEÇÕES 10, 11, 12)
// ==========================================

export interface PickingTask {
  id: string;
  tenantId: string;
  orderId: string;
  productId: string;
  productName: string;
  location: string;
  quantityRequested: number;
  quantitySeparated: number;
  divergence?: string;
  status: 'PENDENTE' | 'EM_ANDAMENTO' | 'CONCLUIDO';
  separatedById?: string;
}

export type InspectionResult = 'APROVADO' | 'DIVERGENCIA';

export interface InspectionRecord {
  id: string;
  tenantId: string;
  orderId: string;
  inspectorId: string;
  inspectorName: string;
  result: InspectionResult;
  divergenceNotes?: string;
  checkedAt: string;
}

export interface DispatchRecord {
  id: string;
  tenantId: string;
  orderId: string;
  orderNumber: string;
  dispatchedAt: string;
  userId: string;
  userName: string;
  volumeCount: number;
  carrierOrDriver?: string;
  notes?: string;
}

// ==========================================
// INVENTÁRIO & CONTAGEM FÍSICA (SDR SEÇÃO 13)
// ==========================================

export interface InventoryItemCount {
  productId: string;
  productName: string;
  sku: string;
  systemQuantity: number;
  countedQuantity: number;
  divergence: number; // countedQuantity - systemQuantity
  justification?: string;
}

export interface InventorySession {
  id: string;
  tenantId: string;
  warehouseId: string;
  warehouseName: string;
  status: 'ABERTO' | 'EM_CONTAGEM' | 'AGUARDANDO_APROVACAO' | 'AJUSTADO' | 'CANCELADO';
  items: InventoryItemCount[];
  openedAt: string;
  closedAt?: string;
  adjustedAt?: string;
  performedBy: { uid: string; name: string };
  approvedBy?: { uid: string; name: string };
}

// ==========================================
// AUDITORIA DO SISTEMA (SDR SEÇÃO 16)
// ==========================================

export interface AuditLog {
  id: string;
  tenantId: string;
  eventType: 
    | 'CRIACAO' 
    | 'ALTERACAO' 
    | 'EXCLUSAO' 
    | 'MUDANCA_STATUS' 
    | 'MOVIMENTACAO_ESTOQUE' 
    | 'INVENTARIO' 
    | 'PERMISSAO';
  entity: string; // Ex: 'Produto', 'Pedido', 'Estoque', 'Usuario'
  entityId: string;
  userId: string;
  userName: string;
  details: string;
  timestamp: string;
}
