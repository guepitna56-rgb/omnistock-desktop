import { db, isFirebaseConfigured } from '@/lib/firebase/config';
// Desktop offline mode: Firestore stubbed out
const collection = (..._args: any[]) => ({});
const getDocs = async (..._args: any[]) => ({ empty: true, docs: [] as any[], forEach: (_cb: (d: any) => void) => {} });
const doc = (..._args: any[]) => ({});
const setDoc = async (..._args: any[]) => {};
const updateDoc = async (..._args: any[]) => {};

// ============================================================================
// CONTRATOS DE DADOS REAIS DO SISTEMA DISTRIBUIDOR
// ============================================================================

export interface Supplier {
  id: string;
  organizationId: string;
  corporateName: string; // Razão Social
  tradeName: string;     // Nome Fantasia
  cnpj: string;
  phone: string;
  email: string;
  address: string;
  contactName: string;
  notes?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface Customer {
  id: string;
  organizationId: string;
  name: string;
  corporateName?: string;
  cnpjOrCpf: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  creditLimit: number;
  priceTable: 'VAREJO' | 'ATACADO' | 'DISTRIBUIDOR';
  sellerName?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface ProductItem {
  id: string;
  organizationId: string;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  category: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  minStock: number;
  maxStock?: number;
  currentStock: number;  // Estoque Físico
  reservedStock: number; // Estoque Reservado por Pedidos Confirmados
  // availableStock = currentStock - reservedStock
  location: string;      // Corredor / Rua / Prateleira / Posição (Ex: A-03-02-05)
  warehouseId: string;
  supplierId?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface StockMovementRecord {
  id: string;
  organizationId: string;
  productId: string;
  productName: string;
  sku: string;
  type: 
    | 'ENTRADA_COMPRA' 
    | 'ENTRADA_AJUSTE' 
    | 'SAIDA_PEDIDO' 
    | 'SAIDA_AJUSTE' 
    | 'TRANSFERENCIA' 
    | 'INVENTARIO';
  quantity: number;
  previousStock: number;
  newStock: number;
  warehouseName: string;
  documentNumber?: string;
  reason: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantityRequested: number;
  quantityReceived: number;
  unitCost: number;
  totalCost: number;
}

export interface PurchaseOrderRecord {
  id: string;
  organizationId: string;
  purchaseNumber: string;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  status: 
    | 'RASCUNHO' 
    | 'SOLICITADA' 
    | 'APROVADA' 
    | 'PEDIDA' 
    | 'RECEBIDA_PARCIAL' 
    | 'RECEBIDA' 
    | 'FINALIZADA' 
    | 'CANCELADA';
  items: PurchaseOrderItem[];
  totalCost: number;
  notes?: string;
  createdAt: string;
  receivedAt?: string;
}

export interface SalesOrderItemRecord {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  location: string;
  quantityRequested: number;
  quantitySeparated: number;
  quantityChecked: number;
  unitPrice: number;
  totalPrice: number;
}

export interface SalesOrderRecord {
  id: string;
  organizationId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  sellerName: string;
  priority: 'NORMAL' | 'ALTA' | 'URGENTE';
  status: 
    | 'RASCUNHO'
    | 'CONFIRMADO'
    | 'AGUARDANDO_ESTOQUE'
    | 'EM_SEPARACAO'
    | 'SEPARADO'
    | 'EM_CONFERENCIA'
    | 'CONFERIDO'
    | 'PRONTO_EXPEDICAO'
    | 'EXPEDIDO'
    | 'FINALIZADO'
    | 'CANCELADO';
  items: SalesOrderItemRecord[];
  subtotal: number;
  discount: number;
  total: number;
  notes?: string;
  createdAt: string;
  confirmedAt?: string;
  pickedAt?: string;
  checkedAt?: string;
  dispatchedAt?: string;
}

export interface DispatchRecord {
  id: string;
  organizationId: string;
  orderId: string;
  orderNumber: string;
  volumeCount: number;
  weightKg?: number;
  carrierName: string;
  driverName?: string;
  notes?: string;
  dispatchedAt: string;
  dispatchedBy: string;
}

export interface AuditLogRecord {
  id: string;
  organizationId: string;
  action: string;
  entity: string;
  entityId: string;
  userId: string;
  userName: string;
  details: string;
  timestamp: string;
}

// ============================================================================
// ARMAZENAMENTO OPERACIONAL EM MEMÓRIA POR ORGANIZAÇÃO (ISOLAMENTO MULTI-TENANT)
// ============================================================================

interface OrgState {
  suppliers: Supplier[];
  customers: Customer[];
  products: ProductItem[];
  purchases: PurchaseOrderRecord[];
  orders: SalesOrderRecord[];
  movements: StockMovementRecord[];
  dispatches: DispatchRecord[];
  auditLogs: AuditLogRecord[];
}

const memoryStore: Record<string, OrgState> = {};

function getOrgState(orgId: string): OrgState {
  if (!memoryStore[orgId]) {
    memoryStore[orgId] = {
      suppliers: [],
      customers: [],
      products: [],
      purchases: [],
      orders: [],
      movements: [],
      dispatches: [],
      auditLogs: []
    };
  }
  return memoryStore[orgId];
}

// Log de Auditoria Centralizado
function addAudit(orgId: string, action: string, entity: string, entityId: string, details: string, user = { id: 'usr-admin', name: 'Administrador' }) {
  const state = getOrgState(orgId);
  const log: AuditLogRecord = {
    id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    organizationId: orgId,
    action,
    entity,
    entityId,
    userId: user.id,
    userName: user.name,
    details,
    timestamp: new Date().toISOString()
  };
  state.auditLogs.unshift(log);
}

// ============================================================================
// SERVIÇO PRINCIPAL DE OPERAÇÃO DE DISTRIBUIDORA
// ============================================================================

export class DistributorOperationsService {

  // --------------------------------------------------------------------------
  // 1. FORNECEDORES
  // --------------------------------------------------------------------------
  static getSuppliers(orgId: string): Supplier[] {
    return [...getOrgState(orgId).suppliers];
  }

  static createSupplier(orgId: string, data: Omit<Supplier, 'id' | 'organizationId' | 'createdAt'>): Supplier {
    const state = getOrgState(orgId);
    const newSupplier: Supplier = {
      ...data,
      id: `sup-${Date.now()}`,
      organizationId: orgId,
      createdAt: new Date().toISOString()
    };
    state.suppliers.unshift(newSupplier);
    addAudit(orgId, 'CRIACAO', 'Fornecedor', newSupplier.id, `Cadastrado fornecedor ${newSupplier.tradeName}`);
    return newSupplier;
  }

  // --------------------------------------------------------------------------
  // 2. CLIENTES
  // --------------------------------------------------------------------------
  static getCustomers(orgId: string): Customer[] {
    return [...getOrgState(orgId).customers];
  }

  static createCustomer(orgId: string, data: Omit<Customer, 'id' | 'organizationId' | 'createdAt'>): Customer {
    const state = getOrgState(orgId);
    const newCustomer: Customer = {
      ...data,
      id: `cli-${Date.now()}`,
      organizationId: orgId,
      createdAt: new Date().toISOString()
    };
    state.customers.unshift(newCustomer);
    addAudit(orgId, 'CRIACAO', 'Cliente', newCustomer.id, `Cadastrado cliente ${newCustomer.name}`);
    return newCustomer;
  }

  // --------------------------------------------------------------------------
  // 3. PRODUTOS & ESTOQUE
  // --------------------------------------------------------------------------
  static getProducts(orgId: string): ProductItem[] {
    return [...getOrgState(orgId).products];
  }

  static createProduct(orgId: string, data: Omit<ProductItem, 'id' | 'organizationId' | 'reservedStock' | 'createdAt' | 'updatedAt'>): ProductItem {
    const state = getOrgState(orgId);
    const now = new Date().toISOString();
    const newProduct: ProductItem = {
      ...data,
      id: `prod-${Date.now()}`,
      organizationId: orgId,
      reservedStock: 0,
      createdAt: now,
      updatedAt: now
    };
    state.products.unshift(newProduct);
    addAudit(orgId, 'CRIACAO', 'Produto', newProduct.id, `Cadastrado produto ${newProduct.name} (SKU: ${newProduct.sku})`);

    // Se começou com estoque inicial > 0, grava movimentação inicial
    if (newProduct.currentStock > 0) {
      const movement: StockMovementRecord = {
        id: `mov-${Date.now()}`,
        organizationId: orgId,
        productId: newProduct.id,
        productName: newProduct.name,
        sku: newProduct.sku,
        type: 'ENTRADA_AJUSTE',
        quantity: newProduct.currentStock,
        previousStock: 0,
        newStock: newProduct.currentStock,
        warehouseName: 'Depósito Principal',
        reason: 'Implantação inicial de estoque',
        userId: 'usr-admin',
        userName: 'Administrador',
        createdAt: now
      };
      state.movements.unshift(movement);
    }

    return newProduct;
  }

  // --------------------------------------------------------------------------
  // 4. COMPRAS & RECEBIMENTO COM ENTRADA AUTOMÁTICA EM ESTOQUE (FLUXO 59)
  // --------------------------------------------------------------------------
  static getPurchases(orgId: string): PurchaseOrderRecord[] {
    return [...getOrgState(orgId).purchases];
  }

  static createPurchaseOrder(orgId: string, data: {
    supplierId: string;
    items: Array<{ productId: string; quantity: number; unitCost: number }>;
    notes?: string;
  }): PurchaseOrderRecord {
    const state = getOrgState(orgId);
    const supplier = state.suppliers.find(s => s.id === data.supplierId);
    const supplierName = supplier ? supplier.tradeName : 'Fornecedor';

    const orderItems: PurchaseOrderItem[] = data.items.map(item => {
      const prod = state.products.find(p => p.id === item.productId);
      return {
        id: `pitem-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        productId: item.productId,
        productName: prod ? prod.name : 'Item',
        sku: prod ? prod.sku : '',
        quantityRequested: item.quantity,
        quantityReceived: 0,
        unitCost: item.unitCost,
        totalCost: item.quantity * item.unitCost
      };
    });

    const totalCost = orderItems.reduce((acc, i) => acc + i.totalCost, 0);

    const purchaseOrder: PurchaseOrderRecord = {
      id: `pur-${Date.now()}`,
      organizationId: orgId,
      purchaseNumber: `OC-${Math.floor(1000 + Math.random() * 9000)}`,
      supplierId: data.supplierId,
      supplierName,
      warehouseId: 'wh-main',
      status: 'PEDIDA', // Já colocada no fornecedor
      items: orderItems,
      totalCost,
      notes: data.notes || '',
      createdAt: new Date().toISOString()
    };

    state.purchases.unshift(purchaseOrder);
    addAudit(orgId, 'CRIACAO', 'Compra', purchaseOrder.id, `Criada compra ${purchaseOrder.purchaseNumber} no valor de R$ ${totalCost.toFixed(2)}`);
    return purchaseOrder;
  }

  /**
   * RECEBIMENTO DE COMPRA (Pilar central do Fluxo 59):
   * Confere a mercadoria e dá entrada automática no estoque com Kardex
   */
  static receivePurchase(orgId: string, purchaseId: string, documentNumber: string, receivedBy = 'Almoxarife'): { success: boolean; message: string } {
    const state = getOrgState(orgId);
    const purchase = state.purchases.find(p => p.id === purchaseId);
    if (!purchase) return { success: false, message: 'Compra não encontrada' };
    if (purchase.status === 'FINALIZADA') return { success: false, message: 'Compra já foi finalizada' };

    const now = new Date().toISOString();

    // Atualiza o estoque para cada produto da compra
    for (const item of purchase.items) {
      const product = state.products.find(p => p.id === item.productId);
      if (product) {
        const previousStock = product.currentStock;
        const qtyToReceive = item.quantityRequested; // Recebimento integral
        const newStock = previousStock + qtyToReceive;

        product.currentStock = newStock;
        product.updatedAt = now;
        item.quantityReceived = qtyToReceive;

        // Gera registro auditável no Kardex
        const movement: StockMovementRecord = {
          id: `mov-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
          organizationId: orgId,
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          type: 'ENTRADA_COMPRA',
          quantity: qtyToReceive,
          previousStock,
          newStock,
          warehouseName: 'Depósito Principal',
          documentNumber: documentNumber || purchase.purchaseNumber,
          reason: `Recebimento da Ordem de Compra ${purchase.purchaseNumber} (${purchase.supplierName})`,
          userId: 'usr-operator',
          userName: receivedBy,
          createdAt: now
        };
        state.movements.unshift(movement);
      }
    }

    purchase.status = 'FINALIZADA';
    purchase.receivedAt = now;

    addAudit(orgId, 'RECEBIMENTO', 'Compra', purchase.id, `Recebida compra ${purchase.purchaseNumber}. Estoque atualizado via Doc ${documentNumber}`);
    return { success: true, message: `Compra ${purchase.purchaseNumber} recebida com sucesso! Estoque atualizado.` };
  }

  // --------------------------------------------------------------------------
  // 5. PEDIDOS DE VENDA & RESERVA DE ESTOQUE (FLUXO 59)
  // --------------------------------------------------------------------------
  static getOrders(orgId: string): SalesOrderRecord[] {
    return [...getOrgState(orgId).orders];
  }

  static createSalesOrder(orgId: string, data: {
    customerId: string;
    sellerName?: string;
    priority?: 'NORMAL' | 'ALTA' | 'URGENTE';
    items: Array<{ productId: string; quantity: number }>;
    notes?: string;
  }): { success: boolean; order?: SalesOrderRecord; error?: string } {
    const state = getOrgState(orgId);
    const customer = state.customers.find(c => c.id === data.customerId);
    if (!customer) return { success: false, error: 'Cliente não encontrado' };

    // Validar itens e disponibilidade
    const orderItems: SalesOrderItemRecord[] = [];
    let subtotal = 0;
    let hasStockIssue = false;

    for (const itemReq of data.items) {
      const prod = state.products.find(p => p.id === itemReq.productId);
      if (!prod) continue;

      const available = prod.currentStock - prod.reservedStock;
      if (available < itemReq.quantity) {
        hasStockIssue = true;
      }

      const itemTotal = itemReq.quantity * prod.sellingPrice;
      subtotal += itemTotal;

      orderItems.push({
        id: `sitem-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        location: prod.location || 'Corredor A → Prateleira 01',
        quantityRequested: itemReq.quantity,
        quantitySeparated: 0,
        quantityChecked: 0,
        unitPrice: prod.sellingPrice,
        totalPrice: itemTotal
      });
    }

    if (orderItems.length === 0) {
      return { success: false, error: 'O pedido deve ter pelo menos um item válido' };
    }

    const orderNumber = `PED-${Math.floor(1000 + Math.random() * 9000)}`;
    const initialStatus = hasStockIssue ? 'AGUARDANDO_ESTOQUE' : 'CONFIRMADO';

    // Se confirmado, reserva o estoque imediatamente
    if (initialStatus === 'CONFIRMADO') {
      for (const item of orderItems) {
        const prod = state.products.find(p => p.id === item.productId);
        if (prod) {
          prod.reservedStock += item.quantityRequested;
        }
      }
    }

    const newOrder: SalesOrderRecord = {
      id: `ord-${Date.now()}`,
      organizationId: orgId,
      orderNumber,
      customerId: customer.id,
      customerName: customer.name,
      sellerName: data.sellerName || customer.sellerName || 'Vendedor Central',
      priority: data.priority || 'NORMAL',
      status: initialStatus,
      items: orderItems,
      subtotal,
      discount: 0,
      total: subtotal,
      notes: data.notes || '',
      createdAt: new Date().toISOString(),
      confirmedAt: initialStatus === 'CONFIRMADO' ? new Date().toISOString() : undefined
    };

    state.orders.unshift(newOrder);
    addAudit(
      orgId, 
      'CRIACAO', 
      'Pedido', 
      newOrder.id, 
      `Criado pedido ${newOrder.orderNumber} para ${newOrder.customerName}. Status: ${newOrder.status}`
    );

    return { success: true, order: newOrder };
  }

  // --------------------------------------------------------------------------
  // 6. SEPARAÇÃO (PICKING)
  // --------------------------------------------------------------------------
  static separateItem(orgId: string, orderId: string, itemId: string, qtySeparated: number): boolean {
    const state = getOrgState(orgId);
    const order = state.orders.find(o => o.id === orderId);
    if (!order) return false;

    const item = order.items.find(i => i.id === itemId);
    if (!item) return false;

    item.quantitySeparated = qtySeparated;

    // Se começou a separar, atualiza o status para EM_SEPARACAO
    if (order.status === 'CONFIRMADO' && qtySeparated > 0) {
      order.status = 'EM_SEPARACAO';
    }

    // Se todos os itens estão separados, marca SEPARADO
    const allPicked = order.items.every(i => i.quantitySeparated >= i.quantityRequested);
    if (allPicked) {
      order.status = 'SEPARADO';
      order.pickedAt = new Date().toISOString();
      addAudit(orgId, 'PICKING', 'Pedido', order.id, `Separação concluída para o pedido ${order.orderNumber}`);
    }

    return true;
  }

  // --------------------------------------------------------------------------
  // 7. CONFERÊNCIA
  // --------------------------------------------------------------------------
  static approveChecking(orgId: string, orderId: string, inspectorName = 'Conferente'): boolean {
    const state = getOrgState(orgId);
    const order = state.orders.find(o => o.id === orderId);
    if (!order || (order.status !== 'SEPARADO' && order.status !== 'EM_CONFERENCIA')) return false;

    // Marca todos os itens como conferidos
    for (const item of order.items) {
      item.quantityChecked = item.quantitySeparated;
    }

    order.status = 'PRONTO_EXPEDICAO';
    order.checkedAt = new Date().toISOString();
    addAudit(orgId, 'CONFERENCIA', 'Pedido', order.id, `Pedido ${order.orderNumber} conferido e aprovado por ${inspectorName}`);
    return true;
  }

  // --------------------------------------------------------------------------
  // 8. EXPEDIÇÃO & BAIXA DEFINITIVA DO ESTOQUE (FLUXO 59)
  // --------------------------------------------------------------------------
  static dispatchOrder(orgId: string, orderId: string, data: {
    volumeCount: number;
    carrierName: string;
    driverName?: string;
    notes?: string;
    dispatcherName?: string;
  }): { success: boolean; message: string } {
    const state = getOrgState(orgId);
    const order = state.orders.find(o => o.id === orderId);
    if (!order) return { success: false, message: 'Pedido não encontrado' };
    if (order.status !== 'PRONTO_EXPEDICAO') {
      return { success: false, message: 'O pedido precisa estar com status PRONTO_EXPEDICAO para ser despachado' };
    }

    const now = new Date().toISOString();

    // Dá baixa física no estoque e libera a reserva
    for (const item of order.items) {
      const product = state.products.find(p => p.id === item.productId);
      if (product) {
        const previousStock = product.currentStock;
        const newStock = Math.max(0, previousStock - item.quantityRequested);

        product.currentStock = newStock;
        product.reservedStock = Math.max(0, product.reservedStock - item.quantityRequested);
        product.updatedAt = now;

        // Registra saída física auditável no Kardex
        const movement: StockMovementRecord = {
          id: `mov-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
          organizationId: orgId,
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          type: 'SAIDA_PEDIDO',
          quantity: item.quantityRequested,
          previousStock,
          newStock,
          warehouseName: 'Depósito Principal',
          documentNumber: order.orderNumber,
          reason: `Expedição de carga do pedido ${order.orderNumber} (${order.customerName})`,
          userId: 'usr-expedicao',
          userName: data.dispatcherName || 'Operador de Expedição',
          createdAt: now
        };
        state.movements.unshift(movement);
      }
    }

    order.status = 'FINALIZADO';
    order.dispatchedAt = now;

    // Registra o despacho de carga
    const dispatch: DispatchRecord = {
      id: `disp-${Date.now()}`,
      organizationId: orgId,
      orderId: order.id,
      orderNumber: order.orderNumber,
      volumeCount: data.volumeCount || 1,
      carrierName: data.carrierName,
      driverName: data.driverName,
      notes: data.notes,
      dispatchedAt: now,
      dispatchedBy: data.dispatcherName || 'Expedição'
    };
    state.dispatches.unshift(dispatch);

    addAudit(
      orgId, 
      'EXPEDICAO', 
      'Pedido', 
      order.id, 
      `Pedido ${order.orderNumber} expedido. Transportadora: ${data.carrierName}, ${data.volumeCount} volumes.`
    );

    return { success: true, message: `Pedido ${order.orderNumber} expedido com sucesso e estoque baixado no Kardex.` };
  }

  // --------------------------------------------------------------------------
  // 9. KARDEX / AUDITORIA / MOVIMENTAÇÕES
  // --------------------------------------------------------------------------
  static getMovements(orgId: string): StockMovementRecord[] {
    return [...getOrgState(orgId).movements];
  }

  static getAuditLogs(orgId: string): AuditLogRecord[] {
    return [...getOrgState(orgId).auditLogs];
  }

  // --------------------------------------------------------------------------
  // 10. DASHBOARD OPERACIONAL CALCULADO EM TEMPO REAL COM DADOS REAIS (ITEM 1)
  // --------------------------------------------------------------------------
  static getOperationalDashboard(orgId: string) {
    const state = getOrgState(orgId);

    const estoqueTotal = state.products.reduce((acc, p) => acc + p.currentStock, 0);
    const valorEstimadoEstoque = state.products.reduce((acc, p) => acc + (p.currentStock * p.costPrice), 0);
    const produtosCadastrados = state.products.length;
    const produtosSemEstoque = state.products.filter(p => p.currentStock <= 0).length;
    const produtosAbaixoMinimo = state.products.filter(p => p.currentStock > 0 && p.currentStock <= p.minStock).length;

    const pedidosPendentes = state.orders.filter(o => o.status === 'CONFIRMADO' || o.status === 'AGUARDANDO_ESTOQUE').length;
    const pedidosEmSeparacao = state.orders.filter(o => o.status === 'EM_SEPARACAO').length;
    const pedidosAguardandoConferencia = state.orders.filter(o => o.status === 'SEPARADO' || o.status === 'EM_CONFERENCIA').length;
    const pedidosProntosExpedicao = state.orders.filter(o => o.status === 'PRONTO_EXPEDICAO').length;
    const pedidosExpedidos = state.orders.filter(o => o.status === 'EXPEDIDO' || o.status === 'FINALIZADO').length;

    const comprasEmAberto = state.purchases.filter(p => p.status !== 'FINALIZADA' && p.status !== 'CANCELADA').length;

    return {
      estoqueTotal,
      valorEstimadoEstoque,
      produtosCadastrados,
      produtosSemEstoque,
      produtosAbaixoMinimo,
      pedidosPendentes,
      pedidosEmSeparacao,
      pedidosAguardandoConferencia,
      pedidosProntosExpedicao,
      pedidosExpedidos,
      comprasEmAberto,
      ultimasMovimentacoes: state.movements.slice(0, 5),
      produtosCriticos: state.products.filter(p => p.currentStock <= p.minStock).slice(0, 5)
    };
  }

  // --------------------------------------------------------------------------
  // 11. INICIALIZADOR DE DADOS REALISTAS DE DEMONSTRAÇÃO (APENAS SE VAZIO)
  // --------------------------------------------------------------------------
  static seedInitialDataIfEmpty(orgId: string) {
    // Desktop offline mode: nunca gera dados demonstrativos/fictícios
    return;
    const state = getOrgState(orgId);
    if (state.products.length > 0 || state.suppliers.length > 0) return;

    // 1 Fornecedor de exemplo operacional
    const sup1: Supplier = {
      id: 'sup-01',
      organizationId: orgId,
      corporateName: 'Distribuidora Moinho Paulista S/A',
      tradeName: 'Moinho Paulista',
      cnpj: '11.222.333/0001-44',
      phone: '(11) 3344-5566',
      email: 'pedidos@moinhopaulista.com.br',
      address: 'Av. dos Industriários, 1500',
      contactName: 'Fernando Vendas',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };
    state.suppliers.push(sup1);

    // 1 Cliente de exemplo operacional
    const cli1: Customer = {
      id: 'cli-01',
      organizationId: orgId,
      name: 'Supermercado Nova Esperança',
      cnpjOrCpf: '55.666.777/0001-88',
      phone: '(19) 99887-1122',
      email: 'compras@novaesperanca.com.br',
      address: 'Rua Principal, 250',
      city: 'Campinas',
      state: 'SP',
      creditLimit: 50000,
      priceTable: 'ATACADO',
      sellerName: 'Roberto Representante',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };
    state.customers.push(cli1);

    // 2 Produtos com localização física real
    const prod1: ProductItem = {
      id: 'prod-01',
      organizationId: orgId,
      sku: 'OLE-SOJ-CX20',
      barcode: '7891000112233',
      name: 'Óleo de Soja 900ml (Caixa c/ 20un)',
      category: 'Alimentos Básicos',
      unit: 'CX',
      costPrice: 95.00,
      sellingPrice: 130.00,
      minStock: 20,
      currentStock: 100,
      reservedStock: 0,
      location: 'Corredor A → Prateleira 03 → Posição 07',
      warehouseId: 'wh-main',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const prod2: ProductItem = {
      id: 'prod-02',
      organizationId: orgId,
      sku: 'ARR-T1-FD6',
      barcode: '7891000445566',
      name: 'Arroz Branco Tipo 1 5kg (Fardo c/ 6un)',
      category: 'Alimentos Básicos',
      unit: 'FD',
      costPrice: 110.00,
      sellingPrice: 155.00,
      minStock: 30,
      currentStock: 15, // Estoque baixo para testar alerta!
      reservedStock: 0,
      location: 'Corredor B → Prateleira 01 → Posição 02',
      warehouseId: 'wh-main',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    state.products.push(prod1, prod2);

    // Movimentação de implantação
    state.movements.push({
      id: 'mov-init-1',
      organizationId: orgId,
      productId: prod1.id,
      productName: prod1.name,
      sku: prod1.sku,
      type: 'ENTRADA_AJUSTE',
      quantity: 100,
      previousStock: 0,
      newStock: 100,
      warehouseName: 'Depósito Principal',
      reason: 'Saldo inicial de implantação',
      userId: 'usr-admin',
      userName: 'Administrador',
      createdAt: new Date().toISOString()
    });

    state.movements.push({
      id: 'mov-init-2',
      organizationId: orgId,
      productId: prod2.id,
      productName: prod2.name,
      sku: prod2.sku,
      type: 'ENTRADA_AJUSTE',
      quantity: 15,
      previousStock: 0,
      newStock: 15,
      warehouseName: 'Depósito Principal',
      reason: 'Saldo inicial de implantação',
      userId: 'usr-admin',
      userName: 'Administrador',
      createdAt: new Date().toISOString()
    });
  }
}
