import fs from 'fs';
import path from 'path';
import { 
  Organization, 
  User, 
  Category, 
  Product, 
  AuditLog, 
  Warehouse,
  WarehouseLocation,
  StockBalance,
  StockMovement,
  StockTransfer,
  InventorySession,
  InventoryItem,
  StockAlert,
  MovementType,
  TransferStatus,
  InventoryStatus,
  UserRole, 
  UserStatus,
  Supplier,
  ProductSupplier,
  PurchaseOrder,
  PurchaseOrderItem,
  PurchaseReceipt,
  PurchaseReceiptItem,
  PurchaseOrderStatus,
  PurchaseReceiptStatus,
  SupplierStatus,
  Customer,
  CustomerAddress,
  CustomerStatus,
  UserSalesProfile,
  SalesOrder,
  SalesOrderItem,
  SalesOrderItemReservation,
  SalesOrderStatus,
  SalesOrderStatusHistory,
  // Fase 5
  OrderPriority,
  PickingTask,
  PickingTaskItem,
  PickingDiscrepancy,
  CheckingTask,
  CheckingTaskItem,
  CheckingDiscrepancy,
  Shipment,
  DiscrepancyReason,
  PickingDiscrepancyReason,
  CheckingDiscrepancyReason,
  // Fase 6
  Carrier,
  CarrierStatus,
  Driver,
  DriverStatus,
  Vehicle,
  VehicleType,
  VehicleStatus,
  DeliveryManifest,
  DeliveryManifestStatus,
  DeliveryManifestOrder,
  DeliveryRoute,
  DeliveryRouteStatus,
  RouteStop,
  RouteStopStatus,
  Delivery,
  DeliveryStatus,
  DeliveryType,
  DeliveryProof,
  ProofType,
  DeliveryOccurrence,
  OccurrenceType,
  DeliveryAttempt,
  PaymentTerm,
  PaymentTermType,
  AccountReceivable,
  ReceivableStatus,
  ReceivablePayment,
  PaymentMethodType,
  AccountPayable,
  PayableStatus,
  PayablePayment,
  FinancialCategory,
  FinancialCategoryType,
  CostCenter,
  Expense,
  ExpenseStatus,
  SalesCommissionRule,
  CommissionBasis,
  SalesCommission,
  CommissionStatus,
  ProductCostHistory,
  SaaSPlan,
  SaaSModuleKey,
  SubscriptionStatus,
  QuoteStatus,
  BillingCycle,
  SaaSQuote,
  SaaSBroadcastBanner,
  BroadcastType,
  TenantHealthScore,
  HealthStatus,
  TenantUpsellAlert,
  DamageRecord,
  StockBatch,
  IntegrationApiKey,
  ABCProductItem,
  ReplenishmentSuggestionItem,
} from './types';
import { FinancialService } from './financial';
import { SaaSService } from './saas';
import { SaaSPricingService, PricingCalculationParams, CreateQuoteInput } from './pricing';
import { SaaSAdvancedService } from './saas-advanced';
import { InventoryIntelligenceService } from './inventory-intelligence';
import { StockReliabilityService } from './stock-reliability';
import { StockLocationTrackingService } from './stock-location-tracking';
import { MobileInventoryService } from './mobile-inventory';
import { StockAuditTimelineService } from './stock-audit-timeline';
import { StockForecastService } from './stock-forecast';
import { StagnantStockService } from './stagnant-stock';
import { IntegrationHealthService } from './integration-health';
import { StockLedgerService } from './stock-ledger';
import { ProductSanitizationService } from './product-sanitization';
import { StockForensicDiagnosticService } from './stock-forensic-diagnostic';

interface DatabaseSchema {
  organizations: Organization[];
  users: User[];
  categories: Category[];
  products: Product[];
  audit_logs: AuditLog[];
  // Fase 2
  warehouses: Warehouse[];
  warehouse_locations: WarehouseLocation[];
  stock_balances: StockBalance[];
  stock_movements: StockMovement[];
  stock_transfers: StockTransfer[];
  inventory_sessions: InventorySession[];
  inventory_items: InventoryItem[];
  stock_alerts: StockAlert[];
  // Fase 3
  suppliers: Supplier[];
  product_suppliers: ProductSupplier[];
  purchase_orders: PurchaseOrder[];
  purchase_order_items: PurchaseOrderItem[];
  purchase_receipts: PurchaseReceipt[];
  purchase_receipt_items: PurchaseReceiptItem[];
  // Fase 4
  customers: Customer[];
  customer_addresses: CustomerAddress[];
  user_sales_profiles: UserSalesProfile[];
  sales_orders: SalesOrder[];
  sales_order_items: SalesOrderItem[];
  sales_order_item_reservations: SalesOrderItemReservation[];
  sales_order_status_history: SalesOrderStatusHistory[];
  // Fase 5
  picking_tasks: PickingTask[];
  picking_task_items: PickingTaskItem[];
  picking_discrepancies: PickingDiscrepancy[];
  checking_tasks: CheckingTask[];
  checking_task_items: CheckingTaskItem[];
  checking_discrepancies: CheckingDiscrepancy[];
  shipments: Shipment[];
  // Fase 6
  carriers: Carrier[];
  drivers: Driver[];
  vehicles: Vehicle[];
  delivery_manifests: DeliveryManifest[];
  delivery_manifest_orders: DeliveryManifestOrder[];
  delivery_routes: DeliveryRoute[];
  route_stops: RouteStop[];
  deliveries: Delivery[];
  delivery_proofs: DeliveryProof[];
  delivery_occurrences: DeliveryOccurrence[];
  delivery_attempts: DeliveryAttempt[];
  // Fase 7 - Financeiro
  payment_terms: PaymentTerm[];
  accounts_receivable: AccountReceivable[];
  receivable_payments: ReceivablePayment[];
  accounts_payable: AccountPayable[];
  payable_payments: PayablePayment[];
  financial_categories: FinancialCategory[];
  cost_centers: CostCenter[];
  expenses: Expense[];
  sales_commission_rules: SalesCommissionRule[];
  sales_commissions: SalesCommission[];
  product_cost_history: ProductCostHistory[];
  // SaaS Super Admin
  saas_plans?: SaaSPlan[];
  saas_quotes?: SaaSQuote[];
  saas_broadcasts?: SaaSBroadcastBanner[];
  damage_records?: DamageRecord[];
  stock_batches?: StockBatch[];
  integration_api_keys?: IntegrationApiKey[];
  stock_ledger_events?: any[];
}

const DATA_DIR = process.env.OMNISTOCK_DATA_DIR || path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const FALLBACK_DB_FILE = path.join(
  process.env.TMPDIR || process.env.TEMP || '/tmp',
  'omnistock_database.json'
);

// Cache em memória para acesso síncrono rápido e atômico
let inMemoryData: DatabaseSchema | null = null;

export function getDatabasePaths() {
  return { dataDir: DATA_DIR, dbFile: DB_FILE };
}

export function invalidateDatabaseCache() {
  inMemoryData = null;
}

function ensureDataDirectory() {
  if (!fs.existsSync(/*turbopackIgnore: true*/ DATA_DIR)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(/*turbopackIgnore: true*/ DB_FILE)) {
    const initial: DatabaseSchema = {
      organizations: [],
      users: [],
      categories: [],
      products: [],
      audit_logs: [],
      warehouses: [],
      warehouse_locations: [],
      stock_balances: [],
      stock_movements: [],
      stock_transfers: [],
      inventory_sessions: [],
      inventory_items: [],
      stock_alerts: [],
      suppliers: [],
      product_suppliers: [],
      purchase_orders: [],
      purchase_order_items: [],
      purchase_receipts: [],
      purchase_receipt_items: [],
      // Fase 4
      customers: [],
      customer_addresses: [],
      user_sales_profiles: [],
      sales_orders: [],
      sales_order_items: [],
      sales_order_item_reservations: [],
      sales_order_status_history: [],
      // Fase 5
      picking_tasks: [],
      picking_task_items: [],
      picking_discrepancies: [],
      checking_tasks: [],
      checking_task_items: [],
      checking_discrepancies: [],
      shipments: [],
      // Fase 6
      carriers: [],
      drivers: [],
      vehicles: [],
      delivery_manifests: [],
      delivery_manifest_orders: [],
      delivery_routes: [],
      route_stops: [],
      deliveries: [],
      delivery_proofs: [],
      delivery_occurrences: [],
      delivery_attempts: [],
      // Fase 7
      payment_terms: [],
      accounts_receivable: [],
      receivable_payments: [],
      accounts_payable: [],
      payable_payments: [],
      financial_categories: [],
      cost_centers: [],
      expenses: [],
      sales_commission_rules: [],
      sales_commissions: [],
      product_cost_history: [],
      saas_plans: [],
      saas_quotes: [],
      saas_broadcasts: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    inMemoryData = initial;
  }
}

let isEnsuringSuperAdmin = false;
function ensureSuperAdminOnce() {
  // Desktop offline mode: nunca cria usuários/organizações SaaS ou demo
  return;
}

function loadDatabase(): DatabaseSchema {
  ensureDataDirectory();
  if (inMemoryData) {
    if (!inMemoryData.picking_tasks) inMemoryData.picking_tasks = [];
    if (!inMemoryData.picking_task_items) inMemoryData.picking_task_items = [];
    if (!inMemoryData.picking_discrepancies) inMemoryData.picking_discrepancies = [];
    if (!inMemoryData.checking_tasks) inMemoryData.checking_tasks = [];
    if (!inMemoryData.checking_task_items) inMemoryData.checking_task_items = [];
    if (!inMemoryData.checking_discrepancies) inMemoryData.checking_discrepancies = [];
    if (!inMemoryData.shipments) inMemoryData.shipments = [];
    // Fase 6
    if (!inMemoryData.carriers) inMemoryData.carriers = [];
    if (!inMemoryData.drivers) inMemoryData.drivers = [];
    if (!inMemoryData.vehicles) inMemoryData.vehicles = [];
    if (!inMemoryData.delivery_manifests) inMemoryData.delivery_manifests = [];
    if (!inMemoryData.delivery_manifest_orders) inMemoryData.delivery_manifest_orders = [];
    if (!inMemoryData.delivery_routes) inMemoryData.delivery_routes = [];
    if (!inMemoryData.route_stops) inMemoryData.route_stops = [];
    if (!inMemoryData.deliveries) inMemoryData.deliveries = [];
    if (!inMemoryData.delivery_proofs) inMemoryData.delivery_proofs = [];
    if (!inMemoryData.delivery_occurrences) inMemoryData.delivery_occurrences = [];
    if (!inMemoryData.delivery_attempts) inMemoryData.delivery_attempts = [];
    // Fase 7
    if (!inMemoryData.payment_terms) inMemoryData.payment_terms = [];
    if (!inMemoryData.accounts_receivable) inMemoryData.accounts_receivable = [];
    if (!inMemoryData.receivable_payments) inMemoryData.receivable_payments = [];
    if (!inMemoryData.accounts_payable) inMemoryData.accounts_payable = [];
    if (!inMemoryData.payable_payments) inMemoryData.payable_payments = [];
    if (!inMemoryData.financial_categories) inMemoryData.financial_categories = [];
    if (!inMemoryData.cost_centers) inMemoryData.cost_centers = [];
    if (!inMemoryData.expenses) inMemoryData.expenses = [];
    if (!inMemoryData.sales_commission_rules) inMemoryData.sales_commission_rules = [];
    if (!inMemoryData.sales_commissions) inMemoryData.sales_commissions = [];
    if (!inMemoryData.product_cost_history) inMemoryData.product_cost_history = [];
    if (!inMemoryData.saas_plans) inMemoryData.saas_plans = [];
    if (!inMemoryData.saas_quotes) inMemoryData.saas_quotes = [];
    if (!inMemoryData.saas_broadcasts) inMemoryData.saas_broadcasts = [];
    if (!inMemoryData.damage_records) inMemoryData.damage_records = [];
    if (!inMemoryData.stock_batches) inMemoryData.stock_batches = [];
    if (!inMemoryData.integration_api_keys) inMemoryData.integration_api_keys = [];
    if (!inMemoryData.stock_ledger_events) inMemoryData.stock_ledger_events = [];
    return inMemoryData;
  }

  let raw: string | null = null;
  try {
    // Desktop offline mode: lê exclusivamente o arquivo local isolado (nunca mescla %TEMP%)
    if (fs.existsSync(/*turbopackIgnore: true*/ DB_FILE)) {
      raw = fs.readFileSync(/*turbopackIgnore: true*/ DB_FILE, 'utf-8');
    }
  } catch (err) {
    console.warn('Aviso ao carregar arquivo de banco de dados:', err);
  }

  try {
    const parsed = raw ? JSON.parse(raw) : {};

    inMemoryData = {
      organizations: parsed.organizations || [],
      users: parsed.users || [],
      categories: parsed.categories || [],
      products: parsed.products || [],
      audit_logs: parsed.audit_logs || [],
      warehouses: parsed.warehouses || [],
      warehouse_locations: parsed.warehouse_locations || [],
      stock_balances: parsed.stock_balances || [],
      stock_movements: parsed.stock_movements || [],
      stock_transfers: parsed.stock_transfers || [],
      inventory_sessions: parsed.inventory_sessions || [],
      inventory_items: parsed.inventory_items || [],
      stock_alerts: parsed.stock_alerts || [],
      suppliers: parsed.suppliers || [],
      product_suppliers: parsed.product_suppliers || [],
      purchase_orders: parsed.purchase_orders || [],
      purchase_order_items: parsed.purchase_order_items || [],
      purchase_receipts: parsed.purchase_receipts || [],
      purchase_receipt_items: parsed.purchase_receipt_items || [],
      customers: parsed.customers || [],
      customer_addresses: parsed.customer_addresses || [],
      user_sales_profiles: parsed.user_sales_profiles || [],
      sales_orders: parsed.sales_orders || [],
      sales_order_items: parsed.sales_order_items || [],
      sales_order_item_reservations: parsed.sales_order_item_reservations || [],
      sales_order_status_history: parsed.sales_order_status_history || [],
      // Fase 5
      picking_tasks: parsed.picking_tasks || [],
      picking_task_items: parsed.picking_task_items || [],
      picking_discrepancies: parsed.picking_discrepancies || [],
      checking_tasks: parsed.checking_tasks || [],
      checking_task_items: parsed.checking_task_items || [],
      checking_discrepancies: parsed.checking_discrepancies || [],
      shipments: parsed.shipments || [],
      // Fase 6
      carriers: parsed.carriers || [],
      drivers: parsed.drivers || [],
      vehicles: parsed.vehicles || [],
      delivery_manifests: parsed.delivery_manifests || [],
      delivery_manifest_orders: parsed.delivery_manifest_orders || [],
      delivery_routes: parsed.delivery_routes || [],
      route_stops: parsed.route_stops || [],
      deliveries: parsed.deliveries || [],
      delivery_proofs: parsed.delivery_proofs || [],
      delivery_occurrences: parsed.delivery_occurrences || [],
      delivery_attempts: parsed.delivery_attempts || [],
      // Fase 7
      payment_terms: parsed.payment_terms || [],
      accounts_receivable: parsed.accounts_receivable || [],
      receivable_payments: parsed.receivable_payments || [],
      accounts_payable: parsed.accounts_payable || [],
      payable_payments: parsed.payable_payments || [],
      financial_categories: parsed.financial_categories || [],
      cost_centers: parsed.cost_centers || [],
      expenses: parsed.expenses || [],
      sales_commission_rules: parsed.sales_commission_rules || [],
      sales_commissions: parsed.sales_commissions || [],
      product_cost_history: parsed.product_cost_history || [],
      saas_plans: parsed.saas_plans || [],
      saas_quotes: parsed.saas_quotes || [],
      saas_broadcasts: parsed.saas_broadcasts || [],
      damage_records: parsed.damage_records || [],
      stock_batches: parsed.stock_batches || [],
      integration_api_keys: parsed.integration_api_keys || [],
      stock_ledger_events: parsed.stock_ledger_events || [],
    };

    // Auto-limpeza de registros demonstrativos legados (ex: atualizações vindas da v1.0.0)
    const demoOrgIds = new Set(['platform-admin', 'distribuidora-demo', 'org-demo']);
    const demoProdPrefixes = [
      'prd-parafuso-',
      'prd-fita-adesiva-',
      'prd-chave-inglesa-',
      'prd-parado-valvula-',
      'prd-baixo-furadeira-',
      'prd-medio-disjuntor-',
      'prd-rapido-cabo-',
    ];
    let cleanedLegacyDemo = false;

    const origOrgs = inMemoryData.organizations.length;
    inMemoryData.organizations = inMemoryData.organizations.filter(o => !demoOrgIds.has(o.id));
    if (inMemoryData.organizations.length !== origOrgs) cleanedLegacyDemo = true;

    const fallbackOrgId = inMemoryData.organizations[0]?.id || 'distribuidora-local';
    if (inMemoryData.organizations.length === 0) {
      const nowIso = new Date().toISOString();
      inMemoryData.organizations.push({
        id: 'distribuidora-local',
        nome_fantasia: 'Minha Distribuidora',
        razao_social: 'Minha Distribuidora Ltda',
        cnpj: '',
        email: 'admin@distribuidora.com.br',
        status: 'ATIVO',
        plan_id: 'enterprise',
        subscription_status: 'ATIVO',
        modules: ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica', 'financeiro', 'relatorios'],
        created_at: nowIso,
        updated_at: nowIso,
      } as Organization);
      cleanedLegacyDemo = true;
    }

    const origUsers = inMemoryData.users.length;
    inMemoryData.users = inMemoryData.users
      .filter(u => !u.id.startsWith('usr-superadmin-') && !u.id.startsWith('usr-demo-'))
      .map(u => {
        if (demoOrgIds.has(u.organization_id)) {
          cleanedLegacyDemo = true;
          return { ...u, organization_id: fallbackOrgId };
        }
        return u;
      });
    if (inMemoryData.users.length !== origUsers) cleanedLegacyDemo = true;

    const origProds = inMemoryData.products.length;
    const removedProdIds = new Set<string>();
    inMemoryData.products = inMemoryData.products.filter(p => {
      const isDemo = demoOrgIds.has(p.organization_id) || demoProdPrefixes.some(pre => p.id.startsWith(pre));
      if (isDemo) removedProdIds.add(p.id);
      return !isDemo;
    });
    if (inMemoryData.products.length !== origProds) cleanedLegacyDemo = true;

    const purgeByOrg = (key: keyof DatabaseSchema) => {
      const arr = inMemoryData![key];
      if (!Array.isArray(arr)) return;
      const before = arr.length;
      (inMemoryData as any)[key] = arr.filter((item: any) => {
        if (item?.organization_id && demoOrgIds.has(item.organization_id)) return false;
        if (item?.product_id && removedProdIds.has(item.product_id)) return false;
        if (typeof item?.id === 'string' && item.id.startsWith('evt-seed-')) return false;
        return true;
      });
      if ((inMemoryData as any)[key].length !== before) cleanedLegacyDemo = true;
    };

    [
      'categories', 'warehouses', 'warehouse_locations', 'stock_balances', 'stock_movements',
      'stock_transfers', 'inventory_sessions', 'inventory_items', 'stock_alerts',
      'suppliers', 'product_suppliers', 'purchase_orders', 'purchase_order_items',
      'purchase_receipts', 'purchase_receipt_items', 'customers', 'customer_addresses',
      'sales_orders', 'sales_order_items', 'sales_order_item_reservations',
      'sales_order_status_history', 'picking_tasks', 'picking_task_items',
      'picking_discrepancies', 'checking_tasks', 'checking_task_items',
      'checking_discrepancies', 'shipments', 'carriers', 'drivers', 'vehicles',
      'delivery_manifests', 'delivery_manifest_orders', 'delivery_routes', 'route_stops',
      'deliveries', 'delivery_proofs', 'delivery_occurrences', 'delivery_attempts',
      'accounts_receivable', 'accounts_payable', 'expenses', 'sales_commissions',
      'stock_batches', 'stock_ledger_events', 'damage_records', 'audit_logs'
    ].forEach(k => purgeByOrg(k as keyof DatabaseSchema));

    if (inMemoryData.saas_plans && inMemoryData.saas_plans.length > 0) {
      inMemoryData.saas_plans = [];
      cleanedLegacyDemo = true;
    }

    if (cleanedLegacyDemo) {
      try {
        saveDatabase();
      } catch {
        // segue silencioso
      }
    }

    // Sanear saldos residuais com frações decimais em produtos com unidades discretas
    if (inMemoryData.stock_balances && inMemoryData.products) {
      const prodUnits = new Map(inMemoryData.products.map(p => [p.id, (p.unidade || 'UN').toUpperCase()]));
      const discreteUnits = ['UN', 'CX', 'PCT', 'FD'];
      for (const bal of inMemoryData.stock_balances) {
        const unit = prodUnits.get(bal.product_id);
        if (unit && discreteUnits.includes(unit)) {
          if (!Number.isInteger(bal.quantity)) {
            bal.quantity = Math.round(bal.quantity);
          }
          if (bal.available_quantity !== undefined && !Number.isInteger(bal.available_quantity)) {
            bal.available_quantity = Math.round(bal.available_quantity);
          }
        }
      }

      if (inMemoryData.stock_batches) {
        for (const batch of inMemoryData.stock_batches) {
          const unit = prodUnits.get(batch.product_id);
          if (unit && discreteUnits.includes(unit)) {
            if (!Number.isInteger(batch.quantidade_atual)) {
              batch.quantidade_atual = Math.round(batch.quantidade_atual);
            }
            if (!Number.isInteger(batch.quantidade_inicial)) {
              batch.quantidade_inicial = Math.round(batch.quantidade_inicial);
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('Erro ao ler database.json, inicializando vazio:', err);
    inMemoryData = {
      organizations: [],
      users: [],
      categories: [],
      products: [],
      audit_logs: [],
      warehouses: [],
      warehouse_locations: [],
      stock_balances: [],
      stock_movements: [],
      stock_transfers: [],
      inventory_sessions: [],
      inventory_items: [],
      stock_alerts: [],
      suppliers: [],
      product_suppliers: [],
      purchase_orders: [],
      purchase_order_items: [],
      purchase_receipts: [],
      purchase_receipt_items: [],
      customers: [],
      customer_addresses: [],
      user_sales_profiles: [],
      sales_orders: [],
      sales_order_items: [],
      sales_order_item_reservations: [],
      sales_order_status_history: [],
      // Fase 5
      picking_tasks: [],
      picking_task_items: [],
      picking_discrepancies: [],
      checking_tasks: [],
      checking_task_items: [],
      checking_discrepancies: [],
      shipments: [],
      // Fase 6
      carriers: [],
      drivers: [],
      vehicles: [],
      delivery_manifests: [],
      delivery_manifest_orders: [],
      delivery_routes: [],
      route_stops: [],
      deliveries: [],
      delivery_proofs: [],
      delivery_occurrences: [],
      delivery_attempts: [],
      // Fase 7
      payment_terms: [],
      accounts_receivable: [],
      receivable_payments: [],
      accounts_payable: [],
      payable_payments: [],
      financial_categories: [],
      cost_centers: [],
      expenses: [],
      sales_commission_rules: [],
      sales_commissions: [],
      product_cost_history: [],
      saas_plans: [],
      saas_quotes: [],
      saas_broadcasts: [],
      damage_records: [],
      stock_batches: [],
      integration_api_keys: [],
    };
  }
  ensureSuperAdminOnce();
  return inMemoryData!;
}

function saveDatabase(): void {
  if (!inMemoryData) return;

  // Desktop offline mode: grava exclusivamente no arquivo isolado da máquina do cliente
  try {
    ensureDataDirectory();
    const tempFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(/*turbopackIgnore: true*/ tempFile, JSON.stringify(inMemoryData, null, 2), 'utf-8');
    fs.renameSync(/*turbopackIgnore: true*/ tempFile, /*turbopackIgnore: true*/ DB_FILE);
  } catch (err: any) {
    console.error('Erro ao gravar banco de dados local:', err);
  }
}

export class Database {
  // --------------------------------------------------------------------------
  // AUDITORIA
  // --------------------------------------------------------------------------
  static logAudit(params: {
    organization_id: string;
    user_id: string;
    user_nome: string;
    acao: string;
    entidade: AuditLog['entidade'];
    entidade_id: string;
    detalhes: string;
  }): void {
    const db = loadDatabase();
    const log: AuditLog = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: params.organization_id,
      user_id: params.user_id,
      user_nome: params.user_nome,
      acao: params.acao,
      entidade: params.entidade,
      entidade_id: params.entidade_id,
      detalhes: params.detalhes,
      created_at: new Date().toISOString(),
    };
    db.audit_logs.unshift(log);
    saveDatabase();
  }

  static getAuditLogs(organization_id: string, limit = 50): AuditLog[] {
    const db = loadDatabase();
    return db.audit_logs
      .filter((l) => l.organization_id === organization_id)
      .slice(0, limit);
  }

  // --------------------------------------------------------------------------
  // ORGANIZAÇÕES
  // --------------------------------------------------------------------------
  static getOrganization(id: string): Organization | null {
    const db = loadDatabase();
    return db.organizations.find((o) => o.id === id) || null;
  }

  static getAllOrganizations(): Organization[] {
    const db = loadDatabase();
    return [...db.organizations];
  }

  static createOrganization(data: Omit<Organization, 'id' | 'created_at' | 'updated_at'>): Organization {
    const db = loadDatabase();
    const now = new Date().toISOString();
    const newOrg: Organization = {
      ...data,
      id: `org-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: now,
      updated_at: now,
    };
    db.organizations.push(newOrg);
    saveDatabase();
    return newOrg;
  }

  static updateOrganization(id: string, data: Partial<Organization>, userId = 'system', userName = 'Sistema'): Organization {
    const db = loadDatabase();
    const index = db.organizations.findIndex((o) => o.id === id);
    if (index === -1) throw new Error('Organização não encontrada');

    const updated = {
      ...db.organizations[index],
      ...data,
      updated_at: new Date().toISOString(),
    };
    db.organizations[index] = updated;
    saveDatabase();

    this.logAudit({
      organization_id: id,
      user_id: userId,
      user_nome: userName,
      acao: 'ATUALIZACAO',
      entidade: 'ORGANIZACAO',
      entidade_id: id,
      detalhes: `Dados da empresa atualizados (${updated.nome_fantasia})`,
    });

    return updated;
  }

  // --------------------------------------------------------------------------
  // USUÁRIOS & AUTENTICAÇÃO
  // --------------------------------------------------------------------------
  static getUserByEmail(email: string): User | null {
    const db = loadDatabase();
    return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
  }

  static getUserById(id: string): User | null {
    const db = loadDatabase();
    return db.users.find((u) => u.id === id) || null;
  }

  static getUsersByOrganization(organization_id: string): User[] {
    const db = loadDatabase();
    return db.users.filter((u) => u.organization_id === organization_id);
  }

  static createUser(
    data: Omit<User, 'id' | 'created_at' | 'updated_at'>,
    author = { id: 'system', nome: 'Sistema' }
  ): User {
    const db = loadDatabase();
    const existing = db.users.find((u) => u.email && data.email && u.email.toLowerCase() === data.email.toLowerCase());
    if (existing) {
      throw new Error('Já existe um usuário cadastrado com este e-mail');
    }

    const now = new Date().toISOString();
    const newUser: User = {
      ...data,
      id: `usr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: now,
      updated_at: now,
    };
    db.users.push(newUser);
    saveDatabase();

    this.logAudit({
      organization_id: newUser.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'USUARIO',
      entidade_id: newUser.id,
      detalhes: `Usuário ${newUser.nome} (${newUser.email}) criado com perfil ${newUser.perfil}`,
    });

    return newUser;
  }

  static updateUser(
    id: string,
    data: Partial<Omit<User, 'id' | 'organization_id' | 'created_at'>>,
    author = { id: 'system', nome: 'Sistema' }
  ): User {
    const db = loadDatabase();
    const index = db.users.findIndex((u) => u.id === id);
    if (index === -1) throw new Error('Usuário não encontrado');

    const currentUser = db.users[index];

    // Se estiver desativando ou mudando perfil de ADMIN, validar se não é o único ADMIN ativo
    if (
      (data.status === 'INATIVO' && currentUser.status === 'ATIVO') ||
      (data.perfil && data.perfil !== 'ADMIN' && currentUser.perfil === 'ADMIN')
    ) {
      const activeAdmins = db.users.filter(
        (u) => u.organization_id === currentUser.organization_id && u.perfil === 'ADMIN' && u.status === 'ATIVO' && u.id !== id
      );
      if (activeAdmins.length === 0) {
        throw new Error('Não é permitido desativar ou alterar o perfil do único administrador da organização');
      }
    }

    const updated: User = {
      ...currentUser,
      ...data,
      updated_at: new Date().toISOString(),
    };
    db.users[index] = updated;
    saveDatabase();

    this.logAudit({
      organization_id: updated.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ATUALIZACAO',
      entidade: 'USUARIO',
      entidade_id: updated.id,
      detalhes: `Usuário ${updated.nome} atualizado. Status: ${updated.status}, Perfil: ${updated.perfil}`,
    });

    return updated;
  }

  static deleteUser(id: string, author = { id: 'system', nome: 'Sistema' }): boolean {
    const db = loadDatabase();
    const index = db.users.findIndex((u) => u.id === id);
    if (index === -1) throw new Error('Usuário não encontrado');

    const currentUser = db.users[index];

    // Impede excluir o único ADMIN ativo da organização
    if (currentUser.perfil === 'ADMIN') {
      const activeAdmins = db.users.filter(
        (u) => u.organization_id === currentUser.organization_id && u.perfil === 'ADMIN' && u.id !== id
      );
      if (activeAdmins.length === 0) {
        throw new Error('Não é permitido excluir o único administrador da organização');
      }
    }

    db.users.splice(index, 1);
    saveDatabase();

    this.logAudit({
      organization_id: currentUser.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EXCLUSAO',
      entidade: 'USUARIO',
      entidade_id: id,
      detalhes: `Usuário ${currentUser.nome} (${currentUser.email}) excluído`,
    });

    return true;
  }

  static updateLastAccess(id: string): void {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === id);
    if (user) {
      user.ultimo_acesso = new Date().toISOString();
      saveDatabase();
    }
  }

  // --------------------------------------------------------------------------
  // CATEGORIAS
  // --------------------------------------------------------------------------
  static getCategoriesByOrganization(organization_id: string): Category[] {
    const db = loadDatabase();
    return db.categories.filter((c) => c.organization_id === organization_id);
  }

  static getCategoryById(organization_id: string, id: string): Category | null {
    const db = loadDatabase();
    return db.categories.find((c) => c.organization_id === organization_id && c.id === id) || null;
  }

  static createCategory(
    data: Omit<Category, 'id' | 'created_at' | 'updated_at'>,
    author = { id: 'system', nome: 'Sistema' }
  ): Category {
    const db = loadDatabase();

    const duplicate = db.categories.find(
      (c) => c.organization_id === data.organization_id && c.nome.trim().toLowerCase() === data.nome.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Já existe uma categoria chamada "${data.nome}" nesta organização`);
    }

    const now = new Date().toISOString();
    const newCat: Category = {
      ...data,
      nome: data.nome.trim(),
      id: `cat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: now,
      updated_at: now,
    };
    db.categories.push(newCat);
    saveDatabase();

    this.logAudit({
      organization_id: newCat.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'CATEGORIA',
      entidade_id: newCat.id,
      detalhes: `Categoria "${newCat.nome}" cadastrada`,
    });

    return newCat;
  }

  static updateCategory(
    organization_id: string,
    id: string,
    data: Partial<Omit<Category, 'id' | 'organization_id' | 'created_at'>>,
    author = { id: 'system', nome: 'Sistema' }
  ): Category {
    const db = loadDatabase();
    const index = db.categories.findIndex((c) => c.organization_id === organization_id && c.id === id);
    if (index === -1) throw new Error('Categoria não encontrada');

    if (data.nome) {
      const duplicate = db.categories.find(
        (c) =>
          c.organization_id === organization_id &&
          c.id !== id &&
          c.nome.trim().toLowerCase() === data.nome!.trim().toLowerCase()
      );
      if (duplicate) {
        throw new Error(`Já existe uma categoria chamada "${data.nome}" nesta organização`);
      }
    }

    const updated: Category = {
      ...db.categories[index],
      ...data,
      nome: data.nome ? data.nome.trim() : db.categories[index].nome,
      updated_at: new Date().toISOString(),
    };
    db.categories[index] = updated;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ATUALIZACAO',
      entidade: 'CATEGORIA',
      entidade_id: id,
      detalhes: `Categoria "${updated.nome}" atualizada`,
    });

    return updated;
  }

  static deleteCategory(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): void {
    const db = loadDatabase();
    const cat = db.categories.find((c) => c.organization_id === organization_id && c.id === id);
    if (!cat) throw new Error('Categoria não encontrada');

    const productsUsing = db.products.filter(
      (p) => p.organization_id === organization_id && p.categoria_id === id
    );
    if (productsUsing.length > 0) {
      throw new Error(`Não é possível excluir esta categoria porque há ${productsUsing.length} produto(s) vinculados a ela`);
    }

    db.categories = db.categories.filter((c) => !(c.organization_id === organization_id && c.id === id));
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EXCLUSAO',
      entidade: 'CATEGORIA',
      entidade_id: id,
      detalhes: `Categoria "${cat.nome}" excluída`,
    });
  }

  // --------------------------------------------------------------------------
  // PRODUTOS
  // --------------------------------------------------------------------------
  static getProductsByOrganization(
    organization_id: string,
    options?: {
      search?: string;
      categoria_id?: string;
      status?: string;
      unidade?: string;
      sortBy?: 'nome' | 'sku' | 'preco_venda' | 'created_at';
      sortOrder?: 'asc' | 'desc';
      page?: number;
      pageSize?: number;
    }
  ): { products: Product[]; total: number; page: number; totalPages: number } {
    const db = loadDatabase();
    let list = db.products.filter((p) => p.organization_id === organization_id);

    if (options?.search) {
      const q = options.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.nome.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.codigo_barras && p.codigo_barras.toLowerCase().includes(q))
      );
    }

    if (options?.categoria_id && options.categoria_id !== 'all') {
      list = list.filter((p) => p.categoria_id === options.categoria_id);
    }

    if (options?.status && options.status !== 'all') {
      list = list.filter((p) => p.status === options.status);
    }

    if (options?.unidade && options.unidade !== 'all') {
      list = list.filter((p) => p.unidade === options.unidade);
    }

    const sortBy = options?.sortBy || 'created_at';
    const sortOrder = options?.sortOrder || 'desc';
    list.sort((a, b) => {
      let valA: any = a[sortBy];
      let valB: any = b[sortBy];
      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = list.length;
    const page = options?.page && options.page > 0 ? options.page : 1;
    const pageSize = options?.pageSize && options.pageSize > 0 ? options.pageSize : 10;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const paginated = list.slice((page - 1) * pageSize, page * pageSize);

    return {
      products: paginated,
      total,
      page,
      totalPages,
    };
  }

  static getProductById(organization_id: string, id: string): Product | null {
    const db = loadDatabase();
    return db.products.find((p) => p.organization_id === organization_id && p.id === id) || null;
  }

  static getProductBySkuOrBarcode(organization_id: string, term: string): Product | null {
    const db = loadDatabase();
    const clean = term.trim().toLowerCase();
    return db.products.find(
      (p) =>
        p.organization_id === organization_id &&
        (p.sku.toLowerCase() === clean || (p.codigo_barras && p.codigo_barras.toLowerCase() === clean))
    ) || null;
  }

  static createProduct(
    data: Omit<Product, 'id' | 'created_at' | 'updated_at'>,
    author = { id: 'system', nome: 'Sistema' }
  ): Product {
    const db = loadDatabase();

    if (!data.sku || !data.sku.trim()) {
      throw new Error('O código SKU é obrigatório');
    }
    const skuFormat = ProductSanitizationService.sanitizeSKU(data.sku);
    const skuClean = skuFormat.sanitized;
    const duplicateSku = db.products.find(
      (p) => p.organization_id === data.organization_id && p.sku.toUpperCase() === skuClean
    );
    if (duplicateSku) {
      throw new Error(`O SKU "${skuClean}" já está em uso por outro produto nesta empresa`);
    }

    if (data.codigo_barras && data.codigo_barras.trim()) {
      const barcodeClean = data.codigo_barras.trim();
      const barcodeVal = ProductSanitizationService.validateBarcode(barcodeClean);
      if (!barcodeVal.valid) {
        throw new Error(`Código de barras inválido: ${barcodeVal.reason}`);
      }

      const duplicateBarcode = db.products.find(
        (p) => p.organization_id === data.organization_id && p.codigo_barras === barcodeClean
      );
      if (duplicateBarcode) {
        throw new Error(`O código de barras "${barcodeClean}" já está em uso por outro produto nesta empresa`);
      }
    }

    // Alerta de produto com nome idêntico ou duplicado
    const duplicity = ProductSanitizationService.checkDuplicity(data.organization_id, {
      nome: data.nome,
      sku: skuClean,
      codigo_barras: data.codigo_barras,
    });
    if (duplicity.hasExactDuplicate && duplicity.exactMatchField === 'NAME') {
      throw new Error(`Já existe um produto com o nome "${duplicity.exactMatchProduct?.nome}" cadastrado com SKU "${duplicity.exactMatchProduct?.sku}".`);
    }

    if (data.custo < 0) throw new Error('O preço de custo não pode ser negativo');
    if (data.preco_venda < 0) throw new Error('O preço de venda não pode ser negativo');
    if (data.estoque_minimo < 0) throw new Error('O estoque mínimo não pode ser negativo');
    if (data.estoque_maximo !== undefined && data.estoque_maximo < 0) {
      throw new Error('O estoque máximo não pode ser negativo');
    }
    if (data.estoque_maximo !== undefined && data.estoque_maximo < data.estoque_minimo) {
      throw new Error('O estoque máximo deve ser maior ou igual ao estoque mínimo');
    }

    const now = new Date().toISOString();
    const newProduct: Product = {
      ...data,
      sku: skuClean,
      codigo_barras: data.codigo_barras ? data.codigo_barras.trim() : undefined,
      nome: data.nome.trim(),
      id: `prd-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: now,
      updated_at: now,
    };

    db.products.push(newProduct);
    saveDatabase();

    this.logAudit({
      organization_id: newProduct.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'PRODUTO',
      entidade_id: newProduct.id,
      detalhes: `Produto "${newProduct.nome}" criado (SKU: ${newProduct.sku})`,
    });

    return newProduct;
  }

  static updateProduct(
    organization_id: string,
    id: string,
    data: Partial<Omit<Product, 'id' | 'organization_id' | 'created_at'>>,
    author = { id: 'system', nome: 'Sistema' }
  ): Product {
    const db = loadDatabase();
    const index = db.products.findIndex((p) => p.organization_id === organization_id && p.id === id);
    if (index === -1) throw new Error('Produto não encontrado');

    const current = db.products[index];

    if (data.sku) {
      const skuClean = data.sku.trim().toUpperCase();
      const duplicateSku = db.products.find(
        (p) => p.organization_id === organization_id && p.id !== id && p.sku.toUpperCase() === skuClean
      );
      if (duplicateSku) {
        throw new Error(`O SKU "${skuClean}" já está em uso por outro produto`);
      }
      data.sku = skuClean;
    }

    if (data.codigo_barras && data.codigo_barras.trim()) {
      const barcodeClean = data.codigo_barras.trim();
      const duplicateBarcode = db.products.find(
        (p) => p.organization_id === organization_id && p.id !== id && p.codigo_barras === barcodeClean
      );
      if (duplicateBarcode) {
        throw new Error(`O código de barras "${barcodeClean}" já está em uso`);
      }
    }

    const custo = data.custo !== undefined ? data.custo : current.custo;
    const preco_venda = data.preco_venda !== undefined ? data.preco_venda : current.preco_venda;
    const estoque_minimo = data.estoque_minimo !== undefined ? data.estoque_minimo : current.estoque_minimo;
    const estoque_maximo = data.estoque_maximo !== undefined ? data.estoque_maximo : current.estoque_maximo;

    if (custo < 0) throw new Error('O preço de custo não pode ser negativo');
    if (preco_venda < 0) throw new Error('O preço de venda não pode ser negativo');
    if (estoque_minimo < 0) throw new Error('O estoque mínimo não pode ser negativo');
    if (estoque_maximo !== undefined && estoque_maximo < 0) {
      throw new Error('O estoque máximo não pode ser negativo');
    }
    if (estoque_maximo !== undefined && estoque_maximo < estoque_minimo) {
      throw new Error('O estoque máximo deve ser maior ou igual ao estoque mínimo');
    }

    const updated: Product = {
      ...current,
      ...data,
      nome: data.nome ? data.nome.trim() : current.nome,
      updated_at: new Date().toISOString(),
    };
    db.products[index] = updated;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ATUALIZACAO',
      entidade: 'PRODUTO',
      entidade_id: id,
      detalhes: `Produto "${updated.nome}" atualizado (SKU: ${updated.sku})`,
    });

    return updated;
  }

  static deleteProduct(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): void {
    const db = loadDatabase();
    const prod = db.products.find((p) => p.organization_id === organization_id && p.id === id);
    if (!prod) throw new Error('Produto não encontrado');

    // Validação da Fase 2: Não permitir exclusão se houver saldo > 0 ou movimentações
    const hasMovements = db.stock_movements.some((m) => m.organization_id === organization_id && m.product_id === id);
    if (hasMovements) {
      throw new Error('Não é possível excluir produto que possui histórico de movimentações. Você pode desativá-lo.');
    }

    const balance = this.getProductTotalStock(organization_id, id);
    if (balance > 0) {
      throw new Error('Não é possível excluir produto com saldo de estoque positivo.');
    }

    db.products = db.products.filter((p) => !(p.organization_id === organization_id && p.id === id));
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EXCLUSAO',
      entidade: 'PRODUTO',
      entidade_id: id,
      detalhes: `Produto "${prod.nome}" excluído`,
    });
  }

  // --------------------------------------------------------------------------
  // FASE 2: DEPÓSITOS (WAREHOUSES)
  // --------------------------------------------------------------------------
  static getWarehousesByOrganization(organization_id: string): Warehouse[] {
    const db = loadDatabase();
    return db.warehouses.filter((w) => w.organization_id === organization_id);
  }

  static getWarehouseById(organization_id: string, id: string): Warehouse | null {
    const db = loadDatabase();
    return db.warehouses.find((w) => w.organization_id === organization_id && w.id === id) || null;
  }

  static createWarehouse(
    data: Omit<Warehouse, 'id' | 'created_at' | 'updated_at'>,
    author = { id: 'system', nome: 'Sistema' }
  ): Warehouse {
    const db = loadDatabase();

    if (!data.nome || !data.nome.trim()) {
      throw new Error('O nome do depósito é obrigatório');
    }
    if (!data.codigo || !data.codigo.trim()) {
      throw new Error('O código do depósito é obrigatório');
    }

    const codigoClean = data.codigo.trim().toUpperCase();
    const duplicate = db.warehouses.find(
      (w) => w.organization_id === data.organization_id && w.codigo.toUpperCase() === codigoClean
    );
    if (duplicate) {
      throw new Error(`Já existe um depósito com o código "${codigoClean}" nesta empresa`);
    }

    const now = new Date().toISOString();
    const newWarehouse: Warehouse = {
      ...data,
      nome: data.nome.trim(),
      codigo: codigoClean,
      id: `wh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: now,
      updated_at: now,
    };
    db.warehouses.push(newWarehouse);
    saveDatabase();

    this.logAudit({
      organization_id: newWarehouse.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'DEPOSITO',
      entidade_id: newWarehouse.id,
      detalhes: `Depósito "${newWarehouse.nome}" (${newWarehouse.codigo}) criado`,
    });

    return newWarehouse;
  }

  static updateWarehouse(
    organization_id: string,
    id: string,
    data: Partial<Omit<Warehouse, 'id' | 'organization_id' | 'created_at'>>,
    author = { id: 'system', nome: 'Sistema' }
  ): Warehouse {
    const db = loadDatabase();
    const index = db.warehouses.findIndex((w) => w.organization_id === organization_id && w.id === id);
    if (index === -1) throw new Error('Depósito não encontrado');

    if (data.codigo) {
      const codigoClean = data.codigo.trim().toUpperCase();
      const duplicate = db.warehouses.find(
        (w) => w.organization_id === organization_id && w.id !== id && w.codigo.toUpperCase() === codigoClean
      );
      if (duplicate) {
        throw new Error(`O código de depósito "${codigoClean}" já está em uso`);
      }
      data.codigo = codigoClean;
    }

    const updated: Warehouse = {
      ...db.warehouses[index],
      ...data,
      nome: data.nome ? data.nome.trim() : db.warehouses[index].nome,
      updated_at: new Date().toISOString(),
    };
    db.warehouses[index] = updated;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ATUALIZACAO',
      entidade: 'DEPOSITO',
      entidade_id: id,
      detalhes: `Depósito "${updated.nome}" atualizado. Status: ${updated.status}`,
    });

    return updated;
  }

  static deleteWarehouse(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): void {
    const db = loadDatabase();
    const wh = db.warehouses.find((w) => w.organization_id === organization_id && w.id === id);
    if (!wh) throw new Error('Depósito não encontrado');

    // Regra da Fase 2: Não permitir exclusão de depósito que possua movimentações
    const hasMovements = db.stock_movements.some(
      (m) => m.organization_id === organization_id && m.warehouse_id === id
    );
    if (hasMovements) {
      throw new Error('Não é possível excluir depósito com histórico de movimentações. Por favor, desative-o.');
    }

    // Também verificar se há localizações vinculadas
    const locationsCount = db.warehouse_locations.filter(
      (l) => l.organization_id === organization_id && l.warehouse_id === id
    ).length;
    if (locationsCount > 0) {
      throw new Error(`Não é possível excluir depósito com ${locationsCount} localização(ões) física(s) cadastrada(s).`);
    }

    db.warehouses = db.warehouses.filter((w) => !(w.organization_id === organization_id && w.id === id));
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EXCLUSAO',
      entidade: 'DEPOSITO',
      entidade_id: id,
      detalhes: `Depósito "${wh.nome}" excluído`,
    });
  }

  // --------------------------------------------------------------------------
  // FASE 2: LOCALIZAÇÕES FÍSICAS (WAREHOUSE LOCATIONS)
  // --------------------------------------------------------------------------
  static getLocationsByWarehouse(organization_id: string, warehouse_id: string): WarehouseLocation[] {
    const db = loadDatabase();
    return db.warehouse_locations.filter(
      (l) => l.organization_id === organization_id && l.warehouse_id === warehouse_id
    );
  }

  static getAllLocationsByOrganization(organization_id: string): WarehouseLocation[] {
    const db = loadDatabase();
    return db.warehouse_locations.filter((l) => l.organization_id === organization_id);
  }

  static getLocationById(organization_id: string, id: string): WarehouseLocation | null {
    const db = loadDatabase();
    return db.warehouse_locations.find((l) => l.organization_id === organization_id && l.id === id) || null;
  }

  static createLocation(
    data: Omit<WarehouseLocation, 'id' | 'created_at' | 'updated_at'>,
    author = { id: 'system', nome: 'Sistema' }
  ): WarehouseLocation {
    const db = loadDatabase();

    // Validar se o depósito existe e está ativo
    const wh = db.warehouses.find((w) => w.organization_id === data.organization_id && w.id === data.warehouse_id);
    if (!wh) throw new Error('Depósito informado não existe');
    if (wh.status !== 'ATIVO') throw new Error('Depósito está inativo');

    if (!data.codigo || !data.codigo.trim()) {
      throw new Error('O código da localização é obrigatório (ex: A-01-01)');
    }
    const codigoClean = data.codigo.trim().toUpperCase();

    // Código único no depósito
    const duplicate = db.warehouse_locations.find(
      (l) =>
        l.organization_id === data.organization_id &&
        l.warehouse_id === data.warehouse_id &&
        l.codigo.toUpperCase() === codigoClean
    );
    if (duplicate) {
      throw new Error(`Já existe uma localização com o código "${codigoClean}" neste depósito`);
    }

    const now = new Date().toISOString();
    const newLocation: WarehouseLocation = {
      ...data,
      codigo: codigoClean,
      nome: data.nome.trim(),
      id: `loc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: now,
      updated_at: now,
    };
    db.warehouse_locations.push(newLocation);
    saveDatabase();

    this.logAudit({
      organization_id: newLocation.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'LOCALIZACAO',
      entidade_id: newLocation.id,
      detalhes: `Localização "${newLocation.codigo}" criada no depósito ${wh.nome}`,
    });

    return newLocation;
  }

  static createLocationsBatch(
    organization_id: string,
    warehouse_id: string,
    locations: Array<Omit<WarehouseLocation, 'id' | 'organization_id' | 'warehouse_id' | 'created_at' | 'updated_at'>>,
    author = { id: 'system', nome: 'Sistema' }
  ): { created: WarehouseLocation[]; skipped: number } {
    const db = loadDatabase();

    const wh = db.warehouses.find((w) => w.organization_id === organization_id && w.id === warehouse_id);
    if (!wh) throw new Error('Depósito informado não existe');
    if (wh.status !== 'ATIVO') throw new Error('Depósito está inativo');

    const existingCodes = new Set(
      db.warehouse_locations
        .filter((l) => l.organization_id === organization_id && l.warehouse_id === warehouse_id)
        .map((l) => l.codigo.toUpperCase())
    );

    const now = new Date().toISOString();
    const created: WarehouseLocation[] = [];
    let skipped = 0;

    for (const item of locations) {
      if (!item.codigo || !item.codigo.trim()) {
        skipped++;
        continue;
      }
      const codeClean = item.codigo.trim().toUpperCase();
      if (existingCodes.has(codeClean)) {
        skipped++;
        continue;
      }

      const newLoc: WarehouseLocation = {
        id: `loc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}-${created.length}`,
        organization_id,
        warehouse_id,
        codigo: codeClean,
        nome: item.nome?.trim() || codeClean,
        tipo: item.tipo || 'armazenagem',
        descricao: item.descricao?.trim(),
        status: item.status || 'ATIVO',
        created_at: now,
        updated_at: now,
      };

      existingCodes.add(codeClean);
      db.warehouse_locations.push(newLoc);
      created.push(newLoc);
    }

    if (created.length > 0) {
      saveDatabase();
      this.logAudit({
        organization_id,
        user_id: author.id,
        user_nome: author.nome,
        acao: 'CRIACAO',
        entidade: 'LOCALIZACAO',
        entidade_id: warehouse_id,
        detalhes: `Criação em lote de ${created.length} localizações no depósito ${wh.nome} (${skipped} ignoradas por duplicidade)`,
      });
    }

    return { created, skipped };
  }

  static updateLocation(
    organization_id: string,
    id: string,
    data: Partial<Omit<WarehouseLocation, 'id' | 'organization_id' | 'warehouse_id' | 'created_at'>>,
    author = { id: 'system', nome: 'Sistema' }
  ): WarehouseLocation {
    const db = loadDatabase();
    const index = db.warehouse_locations.findIndex((l) => l.organization_id === organization_id && l.id === id);
    if (index === -1) throw new Error('Localização não encontrada');

    const current = db.warehouse_locations[index];

    if (data.codigo) {
      const codigoClean = data.codigo.trim().toUpperCase();
      const duplicate = db.warehouse_locations.find(
        (l) =>
          l.organization_id === organization_id &&
          l.warehouse_id === current.warehouse_id &&
          l.id !== id &&
          l.codigo.toUpperCase() === codigoClean
      );
      if (duplicate) {
        throw new Error(`O código "${codigoClean}" já está em uso neste depósito`);
      }
      data.codigo = codigoClean;
    }

    const updated: WarehouseLocation = {
      ...current,
      ...data,
      nome: data.nome ? data.nome.trim() : current.nome,
      updated_at: new Date().toISOString(),
    };
    db.warehouse_locations[index] = updated;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ATUALIZACAO',
      entidade: 'LOCALIZACAO',
      entidade_id: id,
      detalhes: `Localização "${updated.codigo}" atualizada`,
    });

    return updated;
  }

  static deleteLocation(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): void {
    const db = loadDatabase();
    const loc = db.warehouse_locations.find((l) => l.organization_id === organization_id && l.id === id);
    if (!loc) throw new Error('Localização não encontrada');

    // Não permitir exclusão se tiver movimentações ou saldo > 0
    const hasMovements = db.stock_movements.some(
      (m) => m.organization_id === organization_id && m.location_id === id
    );
    if (hasMovements) {
      throw new Error('Não é possível excluir localização com histórico de movimentações. Você pode desativá-la.');
    }

    const hasBalance = db.stock_balances.some(
      (b) => b.organization_id === organization_id && b.location_id === id && b.quantity > 0
    );
    if (hasBalance) {
      throw new Error('Não é possível excluir localização com saldo de estoque em aberto.');
    }

    db.warehouse_locations = db.warehouse_locations.filter(
      (l) => !(l.organization_id === organization_id && l.id === id)
    );
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EXCLUSAO',
      entidade: 'LOCALIZACAO',
      entidade_id: id,
      detalhes: `Localização "${loc.codigo}" excluída`,
    });
  }

  // --------------------------------------------------------------------------
  // FASE 2: SALDO DE ESTOQUE (STOCK BALANCE)
  // --------------------------------------------------------------------------
  static getStockBalance(
    organization_id: string,
    product_id: string,
    warehouse_id: string,
    location_id: string
  ): StockBalance | null {
    const db = loadDatabase();
    return db.stock_balances.find(
      (b) =>
        b.organization_id === organization_id &&
        b.product_id === product_id &&
        b.warehouse_id === warehouse_id &&
        b.location_id === location_id
    ) || null;
  }

  static getProductTotalStock(organization_id: string, product_id: string): number {
    const db = loadDatabase();
    return db.stock_balances
      .filter((b) => b.organization_id === organization_id && b.product_id === product_id)
      .reduce((sum, b) => sum + b.quantity, 0);
  }

  static getProductStockByWarehouses(organization_id: string, product_id: string) {
    const db = loadDatabase();
    const balances = db.stock_balances.filter(
      (b) => b.organization_id === organization_id && b.product_id === product_id && b.quantity > 0
    );

    return balances.map((b) => {
      const wh = db.warehouses.find((w) => w.id === b.warehouse_id && w.organization_id === organization_id);
      const loc = db.warehouse_locations.find((l) => l.id === b.location_id && l.organization_id === organization_id);
      return {
        balance_id: b.id,
        warehouse_id: b.warehouse_id,
        warehouse_nome: wh?.nome || 'Depósito Desconhecido',
        warehouse_codigo: wh?.codigo || '---',
        location_id: b.location_id,
        location_codigo: loc?.codigo || '---',
        location_nome: loc?.nome || '---',
        quantity: b.quantity,
        available_quantity: b.available_quantity,
        reserved_quantity: b.reserved_quantity,
      };
    });
  }

  static getStockReport(
    organization_id: string,
    filters?: {
      search?: string;
      warehouse_id?: string;
      categoria_id?: string;
      status_estoque?: 'NORMAL' | 'ESTOQUE_BAIXO' | 'SEM_ESTOQUE' | 'all';
    }
  ) {
    const db = loadDatabase();
    const products = db.products.filter((p) => p.organization_id === organization_id);

    const report = products.map((prod) => {
      const totalStock = this.getProductTotalStock(organization_id, prod.id);
      const cat = db.categories.find((c) => c.id === prod.categoria_id && c.organization_id === organization_id);

      let statusEstoque: 'NORMAL' | 'ESTOQUE_BAIXO' | 'SEM_ESTOQUE' = 'NORMAL';
      if (totalStock === 0) {
        statusEstoque = 'SEM_ESTOQUE';
      } else if (totalStock <= prod.estoque_minimo) {
        statusEstoque = 'ESTOQUE_BAIXO';
      }

      // Detalhamento de locais
      const details = this.getProductStockByWarehouses(organization_id, prod.id);

      return {
        product_id: prod.id,
        sku: prod.sku,
        codigo_barras: prod.codigo_barras,
        nome: prod.nome,
        categoria_id: prod.categoria_id,
        categoria_nome: cat?.nome || 'Sem categoria',
        unidade: prod.unidade,
        preco_venda: prod.preco_venda,
        custo: prod.custo,
        estoque_minimo: prod.estoque_minimo,
        estoque_maximo: prod.estoque_maximo,
        estoque_total: totalStock,
        disponivel: totalStock,
        reservado: 0,
        status_estoque: statusEstoque,
        detalhes_armazem: details,
      };
    });

    let filtered = report;

    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      filtered = filtered.filter(
        (r) =>
          r.nome.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q) ||
          (r.codigo_barras && r.codigo_barras.toLowerCase().includes(q))
      );
    }

    if (filters?.categoria_id && filters.categoria_id !== 'all') {
      filtered = filtered.filter((r) => r.categoria_id === filters.categoria_id);
    }

    if (filters?.status_estoque && filters.status_estoque !== 'all') {
      filtered = filtered.filter((r) => r.status_estoque === filters.status_estoque);
    }

    if (filters?.warehouse_id && filters.warehouse_id !== 'all') {
      filtered = filtered.filter((r) =>
        r.detalhes_armazem.some((d) => d.warehouse_id === filters.warehouse_id)
      );
    }

    return filtered;
  }

  // --------------------------------------------------------------------------
  // FASE 2: MOVIMENTAÇÕES DE ESTOQUE (IMUTÁVEIS, COM TRAVA E IDEMPOTÊNCIA)
  // --------------------------------------------------------------------------
  static recordStockMovement(params: {
    organization_id: string;
    product_id: string;
    warehouse_id: string;
    location_id: string;
    tipo: MovementType;
    quantidade: number;
    motivo: string;
    observacao?: string;
    referencia?: string;
    user_id: string;
    user_nome: string;
    idempotency_key?: string;
  }): StockMovement {
    const db = loadDatabase();

    // 1. Validação de idempotência
    if (params.idempotency_key) {
      const existing = db.stock_movements.find(
        (m) =>
          m.organization_id === params.organization_id &&
          m.idempotency_key === params.idempotency_key
      );
      if (existing) {
        return existing; // Retorna movimentação já efetuada sem duplicar
      }
    }

    // 2. Validações cadastrais
    if (params.quantidade === 0) {
      throw new Error('A quantidade movimentada não pode ser zero');
    }
    if (params.quantidade < 0 && params.tipo !== 'INVENTARIO' && params.tipo !== 'TRANSFERENCIA') {
      throw new Error('A quantidade movimentada deve ser maior que zero');
    }

    const prod = db.products.find(
      (p) => p.organization_id === params.organization_id && p.id === params.product_id
    );
    if (!prod) throw new Error('Produto não encontrado');

    // Validação estrita de unidades discretas vs medidas contínuas (peso/volume)
    const DISCRETE_UNITS = ['UN', 'CX', 'PCT', 'FD'];
    const isDiscrete = DISCRETE_UNITS.includes((prod.unidade || 'UN').toUpperCase());
    if (isDiscrete && !Number.isInteger(params.quantidade)) {
      throw new Error(
        `O produto "${prod.nome}" possui unidade de medida "${prod.unidade}" (discreta) e aceita apenas números inteiros. Decimais são permitidos apenas para Peso ou Medidas (KG, G, L, ML).`
      );
    }
    if (!isDiscrete) {
      params.quantidade = Math.round(params.quantidade * 1000) / 1000;
    }

    const wh = db.warehouses.find(
      (w) => w.organization_id === params.organization_id && w.id === params.warehouse_id
    );
    if (!wh) throw new Error('Depósito não encontrado');
    if (wh.status !== 'ATIVO') throw new Error('Depósito inativo não pode receber movimentações');

    const loc = db.warehouse_locations.find(
      (l) =>
        l.organization_id === params.organization_id &&
        l.warehouse_id === params.warehouse_id &&
        l.id === params.location_id
    );
    if (!loc) throw new Error('Localização física não encontrada');
    if (loc.status !== 'ATIVO') throw new Error('Localização física inativa não pode receber movimentações');

    if (!params.motivo || !params.motivo.trim()) {
      throw new Error('O motivo da movimentação é obrigatório');
    }

    // 3. Obter saldo anterior
    let balanceIndex = db.stock_balances.findIndex(
      (b) =>
        b.organization_id === params.organization_id &&
        b.product_id === params.product_id &&
        b.warehouse_id === params.warehouse_id &&
        b.location_id === params.location_id
    );

    const saldo_anterior = balanceIndex >= 0 ? db.stock_balances[balanceIndex].quantity : 0;
    let saldo_posterior = saldo_anterior;

    // 4. Calcular saldo posterior conforme o tipo
    switch (params.tipo) {
      case 'ENTRADA':
      case 'AJUSTE_ENTRADA':
        saldo_posterior = saldo_anterior + params.quantidade;
        break;

      case 'SAIDA':
      case 'AJUSTE_SAIDA':
        saldo_posterior = saldo_anterior - params.quantidade;
        break;

      case 'TRANSFERENCIA':
        // No contexto individual da movimentação, o caller informa a quantidade positiva ou negativa
        saldo_posterior = saldo_anterior + params.quantidade;
        break;

      case 'INVENTARIO':
        // No inventário, quantidade é o ajuste diferencial (+X ou -X)
        saldo_posterior = saldo_anterior + params.quantidade;
        break;

      default:
        throw new Error('Tipo de movimentação inválido');
    }

    // 5. REGRA FUNDAMENTAL: Bloqueio estrito de saldo negativo
    if (saldo_posterior < 0) {
      throw new Error(
        `Quantidade insuficiente em estoque. Saldo disponível nesta localização: ${saldo_anterior}, tentativa de retirada: ${Math.abs(params.quantidade)}.`
      );
    }

    const now = new Date().toISOString();

    // 6. Atualizar ou criar registro em stock_balances
    if (balanceIndex >= 0) {
      const currentReserved = db.stock_balances[balanceIndex].reserved_quantity || 0;
      db.stock_balances[balanceIndex].quantity = saldo_posterior;
      db.stock_balances[balanceIndex].available_quantity = Math.max(0, saldo_posterior - currentReserved);
      db.stock_balances[balanceIndex].updated_at = now;
    } else {
      const newBalance: StockBalance = {
        id: `bal-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id: params.organization_id,
        product_id: params.product_id,
        warehouse_id: params.warehouse_id,
        location_id: params.location_id,
        quantity: saldo_posterior,
        available_quantity: saldo_posterior,
        reserved_quantity: 0,
        updated_at: now,
      };
      db.stock_balances.push(newBalance);
    }

    // 7. Criar movimentação IMUTÁVEL
    const movement: StockMovement = {
      id: `mov-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: params.organization_id,
      product_id: params.product_id,
      warehouse_id: params.warehouse_id,
      location_id: params.location_id,
      tipo: params.tipo,
      quantidade: params.quantidade,
      saldo_anterior,
      saldo_posterior,
      referencia: params.referencia,
      motivo: params.motivo.trim(),
      observacao: params.observacao?.trim(),
      user_id: params.user_id,
      user_nome: params.user_nome,
      idempotency_key: params.idempotency_key,
      created_at: now,
    };
    db.stock_movements.unshift(movement);

    // 7.1. Sincronizar evento imutável no Livro-Razão (Stock Ledger)
    if (!db.stock_ledger_events) db.stock_ledger_events = [];
    const eventCount = db.stock_ledger_events.filter(e => e.organization_id === params.organization_id).length + 1;
    const eventNumber = `EVT-${new Date().getFullYear()}-${String(eventCount).padStart(5, '0')}`;
    const hashInput = `${params.organization_id}-${prod.id}-${now}-${movement.id}-${params.quantidade}-${saldo_posterior}`;
    let hashCalc = 0;
    for (let i = 0; i < hashInput.length; i++) {
      hashCalc = ((hashCalc << 5) - hashCalc) + hashInput.charCodeAt(i);
      hashCalc |= 0;
    }
    const hashHex = Math.abs(hashCalc).toString(16).padStart(8, '0') + Date.now().toString(16);
    const isPositive = params.tipo === 'ENTRADA' || params.tipo === 'AJUSTE_ENTRADA' || (params.tipo === 'INVENTARIO' && params.quantidade >= 0);

    db.stock_ledger_events.unshift({
      id: `led-${movement.id}`,
      organization_id: params.organization_id,
      event_number: eventNumber,
      tipo_evento: params.tipo === 'ENTRADA' ? 'ENTRADA' : params.tipo === 'SAIDA' ? 'SAIDA' : params.tipo === 'INVENTARIO' ? 'INVENTARIO' : 'AJUSTE',
      tipo_label: params.tipo,
      product_id: prod.id,
      product_nome: prod.nome,
      sku: prod.sku,
      unidade: prod.unidade,
      quantidade: Math.abs(params.quantidade),
      sinal: isPositive ? '+' : '-',
      user_id: params.user_id,
      user_nome: params.user_nome,
      origem_nome: `${wh.nome} (${loc.codigo})`,
      destino_nome: isPositive ? wh.nome : 'Expedição / Destino',
      motivo: params.motivo.trim(),
      documento_referencia: params.referencia || movement.id,
      saldo_anterior,
      saldo_posterior,
      saldo_disponivel_anterior: saldo_anterior,
      saldo_disponivel_posterior: saldo_posterior,
      timestamp: now,
      data_formatada: new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      hash_auditoria: hashHex,
      observacoes: params.observacao
    });

    // 8. Atualizar Alertas do Produto
    this.updateProductStockAlerts(params.organization_id, params.product_id);

    // 9. Auditoria
    this.logAudit({
      organization_id: params.organization_id,
      user_id: params.user_id,
      user_nome: params.user_nome,
      acao: 'MOVIMENTACAO',
      entidade: 'MOVIMENTACAO',
      entidade_id: movement.id,
      detalhes: `${params.tipo} de ${params.quantidade} un do produto ${prod.nome} (${prod.sku}) em ${wh.nome}/${loc.codigo}. Saldo: ${saldo_anterior} -> ${saldo_posterior}`,
    });

    saveDatabase();
    return movement;
  }

  // --------------------------------------------------------------------------
  // FASE 2: TRANSFERÊNCIA INTERNA (ENTRE LOCALIZAÇÕES NO MESMO DEPÓSITO)
  // --------------------------------------------------------------------------
  static transferInternal(params: {
    organization_id: string;
    product_id: string;
    warehouse_id: string;
    origin_location_id: string;
    destination_location_id: string;
    quantidade: number;
    motivo: string;
    observacao?: string;
    user_id: string;
    user_nome: string;
  }): { originMovement: StockMovement; destMovement: StockMovement } {
    if (params.origin_location_id === params.destination_location_id) {
      throw new Error('A localização de destino deve ser diferente da localização de origem');
    }
    if (params.quantidade <= 0) {
      throw new Error('A quantidade para transferência deve ser maior que zero');
    }

    const db = loadDatabase();
    const locDest = db.warehouse_locations.find((l) => l.id === params.destination_location_id && l.organization_id === params.organization_id);
    const locOrig = db.warehouse_locations.find((l) => l.id === params.origin_location_id && l.organization_id === params.organization_id);

    // 1. Registrar saída da origem
    const originMovement = this.recordStockMovement({
      organization_id: params.organization_id,
      product_id: params.product_id,
      warehouse_id: params.warehouse_id,
      location_id: params.origin_location_id,
      tipo: 'TRANSFERENCIA',
      quantidade: -params.quantidade,
      motivo: params.motivo,
      observacao: `Transferência para localização ${locDest?.codigo || 'Destino'}. ${params.observacao || ''}`,
      referencia: `TRANSF-INT-${Date.now()}`,
      user_id: params.user_id,
      user_nome: params.user_nome,
    });

    // 2. Registrar entrada no destino
    const destMovement = this.recordStockMovement({
      organization_id: params.organization_id,
      product_id: params.product_id,
      warehouse_id: params.warehouse_id,
      location_id: params.destination_location_id,
      tipo: 'TRANSFERENCIA',
      quantidade: params.quantidade,
      motivo: params.motivo,
      observacao: `Transferência recebida da localização ${locOrig?.codigo || 'Origem'}. ${params.observacao || ''}`,
      referencia: originMovement.referencia,
      user_id: params.user_id,
      user_nome: params.user_nome,
    });

    return { originMovement, destMovement };
  }

  // --------------------------------------------------------------------------
  // FASE 2: TRANSFERÊNCIA ENTRE DEPÓSITOS (COM STATUS EM TRÂNSITO)
  // --------------------------------------------------------------------------
  static getTransfersByOrganization(organization_id: string): StockTransfer[] {
    const db = loadDatabase();
    return db.stock_transfers.filter((t) => t.organization_id === organization_id);
  }

  static getTransferById(organization_id: string, id: string): StockTransfer | null {
    const db = loadDatabase();
    return db.stock_transfers.find((t) => t.organization_id === organization_id && t.id === id) || null;
  }

  static createStockTransfer(params: {
    organization_id: string;
    origin_warehouse_id: string;
    destination_warehouse_id: string;
    origin_location_id: string;
    destination_location_id: string;
    product_id: string;
    quantidade: number;
    motivo: string;
    observacao?: string;
    user_id: string;
    user_nome: string;
  }): StockTransfer {
    if (params.origin_warehouse_id === params.destination_warehouse_id) {
      throw new Error('A transferência entre depósitos exige depósitos de origem e destino distintos');
    }
    if (params.quantidade <= 0) {
      throw new Error('A quantidade de transferência deve ser maior que zero');
    }

    const db = loadDatabase();
    const destWh = db.warehouses.find((w) => w.id === params.destination_warehouse_id && w.organization_id === params.organization_id);

    // 1. Deduz imediatamente da origem e coloca o saldo "em trânsito"
    this.recordStockMovement({
      organization_id: params.organization_id,
      product_id: params.product_id,
      warehouse_id: params.origin_warehouse_id,
      location_id: params.origin_location_id,
      tipo: 'TRANSFERENCIA',
      quantidade: -params.quantidade,
      motivo: `Transferência interestadual/entre depósitos para ${destWh?.nome || 'Destino'}`,
      observacao: params.observacao,
      referencia: `TRANSF-WH-${Date.now()}`,
      user_id: params.user_id,
      user_nome: params.user_nome,
    });

    const now = new Date().toISOString();
    const transfer: StockTransfer = {
      id: `trf-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: params.organization_id,
      origin_warehouse_id: params.origin_warehouse_id,
      destination_warehouse_id: params.destination_warehouse_id,
      origin_location_id: params.origin_location_id,
      destination_location_id: params.destination_location_id,
      product_id: params.product_id,
      quantidade: params.quantidade,
      status: 'EM_TRANSFERENCIA',
      motivo: params.motivo,
      observacao: params.observacao,
      user_id: params.user_id,
      user_nome: params.user_nome,
      created_at: now,
      updated_at: now,
    };
    db.stock_transfers.unshift(transfer);
    saveDatabase();

    return transfer;
  }

  static receiveStockTransfer(params: {
    organization_id: string;
    transfer_id: string;
    user_id: string;
    user_nome: string;
  }): StockTransfer {
    const db = loadDatabase();
    const index = db.stock_transfers.findIndex(
      (t) => t.organization_id === params.organization_id && t.id === params.transfer_id
    );
    if (index === -1) throw new Error('Transferência não encontrada');

    const transfer = db.stock_transfers[index];
    if (transfer.status !== 'EM_TRANSFERENCIA' && transfer.status !== 'SOLICITADA') {
      throw new Error(`Não é possível receber uma transferência com status "${transfer.status}"`);
    }

    // Creditar no destino
    this.recordStockMovement({
      organization_id: params.organization_id,
      product_id: transfer.product_id,
      warehouse_id: transfer.destination_warehouse_id,
      location_id: transfer.destination_location_id,
      tipo: 'TRANSFERENCIA',
      quantidade: transfer.quantidade,
      motivo: 'Recebimento de transferência entre depósitos',
      observacao: `Recebido da transferência ${transfer.id}`,
      referencia: transfer.id,
      user_id: params.user_id,
      user_nome: params.user_nome,
    });

    transfer.status = 'FINALIZADA';
    transfer.updated_at = new Date().toISOString();
    db.stock_transfers[index] = transfer;
    saveDatabase();

    return transfer;
  }

  static cancelStockTransfer(params: {
    organization_id: string;
    transfer_id: string;
    user_id: string;
    user_nome: string;
  }): StockTransfer {
    const db = loadDatabase();
    const index = db.stock_transfers.findIndex(
      (t) => t.organization_id === params.organization_id && t.id === params.transfer_id
    );
    if (index === -1) throw new Error('Transferência não encontrada');

    const transfer = db.stock_transfers[index];
    if (transfer.status !== 'EM_TRANSFERENCIA' && transfer.status !== 'SOLICITADA') {
      throw new Error(`Apenas transferências pendentes ou em trânsito podem ser canceladas`);
    }

    // Devolve o saldo para a origem
    this.recordStockMovement({
      organization_id: params.organization_id,
      product_id: transfer.product_id,
      warehouse_id: transfer.origin_warehouse_id,
      location_id: transfer.origin_location_id,
      tipo: 'AJUSTE_ENTRADA',
      quantidade: transfer.quantidade,
      motivo: `Cancelamento de transferência entre depósitos (${transfer.id})`,
      observacao: 'Estorno de mercadoria em trânsito',
      referencia: transfer.id,
      user_id: params.user_id,
      user_nome: params.user_nome,
    });

    transfer.status = 'CANCELADA';
    transfer.updated_at = new Date().toISOString();
    db.stock_transfers[index] = transfer;
    saveDatabase();

    return transfer;
  }

  // --------------------------------------------------------------------------
  // FASE 2: INVENTÁRIO OPERACIONAL (CONTAGEM & CONCILIAÇÃO)
  // --------------------------------------------------------------------------
  static getInventorySessionsByOrganization(organization_id: string): InventorySession[] {
    const db = loadDatabase();
    return db.inventory_sessions.filter((s) => s.organization_id === organization_id);
  }

  static getInventorySessionById(organization_id: string, id: string): InventorySession | null {
    const db = loadDatabase();
    return db.inventory_sessions.find((s) => s.organization_id === organization_id && s.id === id) || null;
  }

  static getInventoryItems(organization_id: string, session_id: string) {
    const db = loadDatabase();
    const items = db.inventory_items.filter(
      (i) => i.organization_id === organization_id && i.session_id === session_id
    );

    return items.map((it) => {
      const prod = db.products.find((p) => p.id === it.product_id && p.organization_id === organization_id);
      const wh = db.warehouses.find((w) => w.id === it.warehouse_id && w.organization_id === organization_id);
      const loc = db.warehouse_locations.find((l) => l.id === it.location_id && l.organization_id === organization_id);
      return {
        ...it,
        produto_nome: prod?.nome || 'Produto não encontrado',
        produto_sku: prod?.sku || '---',
        produto_unidade: prod?.unidade || 'UN',
        deposito_nome: wh?.nome || '---',
        localizacao_codigo: loc?.codigo || '---',
      };
    });
  }

  static createInventorySession(params: {
    organization_id: string;
    nome: string;
    warehouse_id: string;
    location_id?: string;
    categoria_id?: string;
    tipo: 'COMPLETO' | 'PARCIAL';
    responsavel_id: string;
    responsavel_nome: string;
    observacao?: string;
  }): { session: InventorySession; itemsCount: number } {
    const db = loadDatabase();
    const now = new Date().toISOString();

    const session: InventorySession = {
      id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: params.organization_id,
      nome: params.nome.trim(),
      warehouse_id: params.warehouse_id,
      location_id: params.location_id,
      categoria_id: params.categoria_id,
      tipo: params.tipo,
      responsavel_id: params.responsavel_id,
      responsavel_nome: params.responsavel_nome,
      status: 'EM_CONTAGEM',
      observacao: params.observacao?.trim(),
      created_at: now,
      updated_at: now,
    };

    // Obter produtos e saldos aplicáveis para congelamento inicial da contagem
    let products = db.products.filter(
      (p) => p.organization_id === params.organization_id && p.status === 'ATIVO'
    );
    if (params.categoria_id) {
      products = products.filter((p) => p.categoria_id === params.categoria_id);
    }

    let locations = db.warehouse_locations.filter(
      (l) => l.organization_id === params.organization_id && l.warehouse_id === params.warehouse_id && l.status === 'ATIVO'
    );
    if (params.location_id) {
      locations = locations.filter((l) => l.id === params.location_id);
    }

    const items: InventoryItem[] = [];

    for (const prod of products) {
      for (const loc of locations) {
        const bal = db.stock_balances.find(
          (b) =>
            b.organization_id === params.organization_id &&
            b.product_id === prod.id &&
            b.warehouse_id === params.warehouse_id &&
            b.location_id === loc.id
        );
        const qtdSistema = bal ? bal.quantity : 0;

        // Se for inventário parcial ou completo, incluir
        items.push({
          id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          session_id: session.id,
          organization_id: params.organization_id,
          product_id: prod.id,
          warehouse_id: params.warehouse_id,
          location_id: loc.id,
          quantidade_sistema: qtdSistema,
          quantidade_contada: undefined,
          diferenca: undefined,
          status_contagem: 'PENDENTE',
          updated_at: now,
        });
      }
    }

    db.inventory_sessions.unshift(session);
    db.inventory_items.push(...items);
    saveDatabase();

    this.logAudit({
      organization_id: params.organization_id,
      user_id: params.responsavel_id,
      user_nome: params.responsavel_nome,
      acao: 'CRIACAO',
      entidade: 'INVENTARIO',
      entidade_id: session.id,
      detalhes: `Sessão de inventário "${session.nome}" iniciada com ${items.length} itens a conferir`,
    });

    return { session, itemsCount: items.length };
  }

  static recordInventoryCount(params: {
    organization_id: string;
    session_id: string;
    item_id: string;
    quantidade_contada: number;
    user_id: string;
    user_nome: string;
  }): InventoryItem {
    const db = loadDatabase();
    const item = db.inventory_items.find(
      (i) => i.organization_id === params.organization_id && i.session_id === params.session_id && i.id === params.item_id
    );
    if (!item) throw new Error('Item de inventário não encontrado');

    const session = db.inventory_sessions.find((s) => s.id === params.session_id);
    if (!session || (session.status !== 'EM_CONTAGEM' && session.status !== 'EM_ANALISE')) {
      throw new Error('Esta sessão de inventário não está aberta para contagem');
    }

    if (params.quantidade_contada < 0) {
      throw new Error('A quantidade contada não pode ser negativa');
    }

    item.quantidade_contada = params.quantidade_contada;
    item.diferenca = params.quantidade_contada - item.quantidade_sistema;
    item.status_contagem = 'CONTADO';
    item.updated_at = new Date().toISOString();

    // Se todos os itens foram contados, avança para EM_ANALISE
    const pending = db.inventory_items.filter(
      (i) => i.session_id === params.session_id && i.status_contagem === 'PENDENTE'
    );
    if (pending.length === 0) {
      session.status = 'EM_ANALISE';
      session.updated_at = new Date().toISOString();
    }

    saveDatabase();
    return item;
  }

  static approveInventorySession(params: {
    organization_id: string;
    session_id: string;
    user_id: string;
    user_nome: string;
  }): InventorySession {
    const db = loadDatabase();
    const session = db.inventory_sessions.find(
      (s) => s.organization_id === params.organization_id && s.id === params.session_id
    );
    if (!session) throw new Error('Sessão de inventário não encontrada');

    if (session.status === 'FINALIZADO' || session.status === 'APROVADO') {
      throw new Error('Este inventário já foi aprovado e processado anteriormente');
    }
    if (session.status === 'CANCELADO') {
      throw new Error('Não é possível aprovar um inventário cancelado');
    }

    const items = db.inventory_items.filter((i) => i.session_id === session.id);

    // Ajustar o estoque para cada item que tiver divergência
    for (const it of items) {
      if (it.quantidade_contada !== undefined && it.diferenca !== undefined && it.diferenca !== 0) {
        this.recordStockMovement({
          organization_id: params.organization_id,
          product_id: it.product_id,
          warehouse_id: it.warehouse_id,
          location_id: it.location_id,
          tipo: 'INVENTARIO',
          quantidade: it.diferenca, // Ajuste (+ ou -)
          motivo: `Ajuste aprovado do Inventário "${session.nome}"`,
          observacao: `Contado: ${it.quantidade_contada}, Sistema anterior: ${it.quantidade_sistema}, Diferença: ${it.diferenca}`,
          referencia: session.id,
          user_id: params.user_id,
          user_nome: params.user_nome,
        });
      }
    }

    session.status = 'FINALIZADO';
    session.updated_at = new Date().toISOString();
    saveDatabase();

    this.logAudit({
      organization_id: params.organization_id,
      user_id: params.user_id,
      user_nome: params.user_nome,
      acao: 'APROVACAO',
      entidade: 'INVENTARIO',
      entidade_id: session.id,
      detalhes: `Inventário "${session.nome}" aprovado e saldos conciliados`,
    });

    return session;
  }

  static cancelInventorySession(params: {
    organization_id: string;
    session_id: string;
    user_id: string;
    user_nome: string;
  }): InventorySession {
    const db = loadDatabase();
    const session = db.inventory_sessions.find(
      (s) => s.organization_id === params.organization_id && s.id === params.session_id
    );
    if (!session) throw new Error('Sessão de inventário não encontrada');

    if (session.status === 'FINALIZADO') {
      throw new Error('Não é possível cancelar um inventário já finalizado');
    }

    session.status = 'CANCELADO';
    session.updated_at = new Date().toISOString();
    saveDatabase();

    this.logAudit({
      organization_id: params.organization_id,
      user_id: params.user_id,
      user_nome: params.user_nome,
      acao: 'CANCELAMENTO',
      entidade: 'INVENTARIO',
      entidade_id: session.id,
      detalhes: `Sessão de inventário "${session.nome}" cancelada sem alteração de saldos`,
    });

    return session;
  }

  // --------------------------------------------------------------------------
  // FASE 2: ALERTAS DE ESTOQUE
  // --------------------------------------------------------------------------
  static updateProductStockAlerts(organization_id: string, product_id: string): void {
    const db = loadDatabase();
    const prod = db.products.find((p) => p.organization_id === organization_id && p.id === product_id);
    if (!prod) return;

    const totalStock = this.getProductTotalStock(organization_id, product_id);

    // Remove alertas antigos do produto
    db.stock_alerts = db.stock_alerts.filter(
      (a) => !(a.organization_id === organization_id && a.product_id === product_id)
    );

    if (totalStock === 0) {
      db.stock_alerts.push({
        id: `alt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id,
        product_id,
        tipo: 'SEM_ESTOQUE',
        estoque_atual: 0,
        estoque_minimo: prod.estoque_minimo,
        created_at: new Date().toISOString(),
      });
    } else if (totalStock <= prod.estoque_minimo) {
      db.stock_alerts.push({
        id: `alt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id,
        product_id,
        tipo: 'ESTOQUE_BAIXO',
        estoque_atual: totalStock,
        estoque_minimo: prod.estoque_minimo,
        created_at: new Date().toISOString(),
      });
    }

    saveDatabase();
  }

  static getStockAlerts(organization_id: string) {
    const db = loadDatabase();
    return db.stock_alerts
      .filter((a) => a.organization_id === organization_id)
      .map((a) => {
        const prod = db.products.find((p) => p.id === a.product_id && p.organization_id === organization_id);
        const cat = prod?.categoria_id ? db.categories.find((c) => c.id === prod.categoria_id && c.organization_id === organization_id) : null;
        return {
          ...a,
          produto_nome: prod?.nome || 'Produto',
          produto_sku: prod?.sku || '---',
          categoria_nome: cat?.nome || 'Geral',
          unidade: prod?.unidade || 'UN',
        };
      });
  }

  // --------------------------------------------------------------------------
  // FASE 2: HISTÓRICO DE MOVIMENTAÇÕES COM FILTROS E PAGINAÇÃO
  // --------------------------------------------------------------------------
  static getMovementsReport(
    organization_id: string,
    filters?: {
      product_id?: string;
      warehouse_id?: string;
      location_id?: string;
      tipo?: MovementType | 'all';
      user_id?: string;
      search?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
    }
  ) {
    const db = loadDatabase();
    let list = db.stock_movements.filter((m) => m.organization_id === organization_id);

    if (filters?.product_id && filters.product_id !== 'all') {
      list = list.filter((m) => m.product_id === filters.product_id);
    }
    if (filters?.warehouse_id && filters.warehouse_id !== 'all') {
      list = list.filter((m) => m.warehouse_id === filters.warehouse_id);
    }
    if (filters?.location_id && filters.location_id !== 'all') {
      list = list.filter((m) => m.location_id === filters.location_id);
    }
    if (filters?.tipo && filters.tipo !== 'all') {
      list = list.filter((m) => m.tipo === filters.tipo);
    }
    if (filters?.user_id && filters.user_id !== 'all') {
      list = list.filter((m) => m.user_id === filters.user_id);
    }
    if (filters?.startDate) {
      list = list.filter((m) => m.created_at >= filters.startDate!);
    }
    if (filters?.endDate) {
      list = list.filter((m) => m.created_at <= filters.endDate!);
    }

    // Busca textual por SKU ou Nome do produto
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter((m) => {
        const prod = db.products.find((p) => p.id === m.product_id && p.organization_id === organization_id);
        return (
          prod?.nome.toLowerCase().includes(q) ||
          prod?.sku.toLowerCase().includes(q) ||
          m.motivo.toLowerCase().includes(q) ||
          (m.referencia && m.referencia.toLowerCase().includes(q))
        );
      });
    }

    const total = list.length;
    const page = filters?.page && filters.page > 0 ? filters.page : 1;
    const pageSize = filters?.pageSize && filters.pageSize > 0 ? filters.pageSize : 15;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const paginated = list.slice((page - 1) * pageSize, page * pageSize);

    const enriched = paginated.map((m) => {
      const prod = db.products.find((p) => p.id === m.product_id && p.organization_id === organization_id);
      const wh = db.warehouses.find((w) => w.id === m.warehouse_id && w.organization_id === organization_id);
      const loc = db.warehouse_locations.find((l) => l.id === m.location_id && l.organization_id === organization_id);
      return {
        ...m,
        produto_nome: prod?.nome || 'Produto Removido',
        produto_sku: prod?.sku || '---',
        produto_unidade: prod?.unidade || 'UN',
        deposito_nome: wh?.nome || 'Depósito',
        localizacao_codigo: loc?.codigo || '---',
      };
    });

    return {
      movements: enriched,
      total,
      page,
      totalPages,
    };
  }

  static getMovementById(organization_id: string, id: string) {
    const db = loadDatabase();
    const m = db.stock_movements.find((mov) => mov.organization_id === organization_id && mov.id === id);
    if (!m) return null;

    const prod = db.products.find((p) => p.id === m.product_id && p.organization_id === organization_id);
    const wh = db.warehouses.find((w) => w.id === m.warehouse_id && w.organization_id === organization_id);
    const loc = db.warehouse_locations.find((l) => l.id === m.location_id && l.organization_id === organization_id);

    return {
      ...m,
      produto_nome: prod?.nome || 'Produto',
      produto_sku: prod?.sku || '---',
      produto_codigo_barras: prod?.codigo_barras,
      produto_unidade: prod?.unidade || 'UN',
      deposito_nome: wh?.nome || 'Depósito',
      deposito_codigo: wh?.codigo || '---',
      localizacao_codigo: loc?.codigo || '---',
      localizacao_nome: loc?.nome || '---',
    };
  }

  static getStockMovements(
    organization_id: string,
    filters?: { product_id?: string; warehouse_id?: string; location_id?: string }
  ): StockMovement[] {
    const db = loadDatabase();
    let list = db.stock_movements.filter((m) => m.organization_id === organization_id);
    if (filters?.product_id) {
      list = list.filter((m) => m.product_id === filters.product_id);
    }
    if (filters?.warehouse_id) {
      list = list.filter((m) => m.warehouse_id === filters.warehouse_id);
    }
    if (filters?.location_id) {
      list = list.filter((m) => m.location_id === filters.location_id);
    }
    return list;
  }

  // --------------------------------------------------------------------------
  // DASHBOARD ATUALIZADO (FASE 1 + FASE 2)
  // --------------------------------------------------------------------------
  static getDashboardSummary(organization_id: string) {
    const db = loadDatabase();
    const org = db.organizations.find((o) => o.id === organization_id);
    const products = db.products.filter((p) => p.organization_id === organization_id);
    const categoriesCount = db.categories.filter((c) => c.organization_id === organization_id).length;
    const usersCount = db.users.filter((u) => u.organization_id === organization_id).length;
    const warehousesCount = db.warehouses.filter((w) => w.organization_id === organization_id && w.status === 'ATIVO').length;

    // Métricas de estoque reais
    let produtosSemEstoque = 0;
    let produtosAbaixoMinimo = 0;
    let totalUnidadesEstoque = 0;

    for (const prod of products) {
      const stock = this.getProductTotalStock(organization_id, prod.id);
      totalUnidadesEstoque += stock;
      if (stock === 0) {
        produtosSemEstoque++;
      } else if (stock <= prod.estoque_minimo) {
        produtosAbaixoMinimo++;
      }
    }

    // Movimentações de hoje
    const today = new Date().toISOString().slice(0, 10);
    const movementsToday = db.stock_movements.filter(
      (m) => m.organization_id === organization_id && m.created_at.startsWith(today)
    );
    const entradasHoje = movementsToday.filter((m) => m.tipo === 'ENTRADA' || m.tipo === 'AJUSTE_ENTRADA').length;
    const saidasHoje = movementsToday.filter((m) => m.tipo === 'SAIDA' || m.tipo === 'AJUSTE_SAIDA').length;

    // Operações em andamento
    const transferenciasEmAndamento = db.stock_transfers.filter(
      (t) => t.organization_id === organization_id && (t.status === 'EM_TRANSFERENCIA' || t.status === 'SOLICITADA')
    ).length;

    const inventariosEmAndamento = db.inventory_sessions.filter(
      (s) => s.organization_id === organization_id && (s.status === 'EM_CONTAGEM' || s.status === 'EM_ANALISE')
    ).length;

    return {
      organizationName: org ? (org.nome_fantasia || org.razao_social) : '',
      organizationStatus: org ? org.status : 'ATIVO',
      productsCount: products.length,
      categoriesCount,
      usersCount,
      warehousesCount,
      totalUnidadesEstoque,
      produtosSemEstoque,
      produtosAbaixoMinimo,
      movimentacoesHoje: movementsToday.length,
      entradasHoje,
      saidasHoje,
      inventariosEmAndamento,
      // Fase 4: Métricas Comerciais
      pedidosHoje: db.sales_orders.filter((o) => o.organization_id === organization_id && o.created_at.startsWith(today)).length,
      aguardandoSeparacao: db.sales_orders.filter((o) => o.organization_id === organization_id && o.status === 'AGUARDANDO_SEPARACAO').length,
      clientesCount: db.customers.filter((c) => c.organization_id === organization_id && c.status === 'ATIVO').length,
      valorTotalVendasMes: db.sales_orders
        .filter((o) => o.organization_id === organization_id && (o.status === 'AGUARDANDO_SEPARACAO' || o.status === 'FINALIZADO'))
        .reduce((sum, o) => sum + o.total, 0),
      ultimasMovimentacoes: db.stock_movements
        .filter((m) => m.organization_id === organization_id)
        .slice(0, 5)
        .map((m) => {
          const p = db.products.find((prod) => prod.id === m.product_id && prod.organization_id === organization_id);
          return {
            id: m.id,
            produto_nome: p?.nome || 'Produto',
            produto_sku: p?.sku || '---',
            tipo: m.tipo,
            quantidade: m.quantidade,
            created_at: m.created_at,
          };
        }),
    };
  }

  // --------------------------------------------------------------------------
  // FASE 3: FORNECEDORES
  // --------------------------------------------------------------------------
  static getSuppliers(
    organization_id: string,
    options?: {
      search?: string;
      status?: 'ATIVO' | 'INATIVO' | 'all';
      cidade?: string;
      estado?: string;
      sortBy?: 'razao_social' | 'nome_fantasia' | 'cnpj_cpf' | 'created_at';
      sortOrder?: 'asc' | 'desc';
      page?: number;
      pageSize?: number;
    }
  ) {
    const db = loadDatabase();
    let list = db.suppliers.filter((s) => s.organization_id === organization_id);

    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.razao_social.toLowerCase().includes(q) ||
          s.nome_fantasia.toLowerCase().includes(q) ||
          s.cnpj_cpf.toLowerCase().includes(q) ||
          (s.codigo_interno && s.codigo_interno.toLowerCase().includes(q)) ||
          s.email.toLowerCase().includes(q)
      );
    }

    if (options?.status && options.status !== 'all') {
      list = list.filter((s) => s.status === options.status);
    }

    if (options?.cidade && options.cidade !== 'all') {
      list = list.filter((s) => s.cidade?.toLowerCase() === options.cidade?.toLowerCase());
    }

    if (options?.estado && options.estado !== 'all') {
      list = list.filter((s) => s.estado?.toUpperCase() === options.estado?.toUpperCase());
    }

    const sortBy = options?.sortBy || 'razao_social';
    const sortOrder = options?.sortOrder || 'asc';
    list.sort((a, b) => {
      let valA: any = a[sortBy] || '';
      let valB: any = b[sortBy] || '';
      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = list.length;
    const page = options?.page && options.page > 0 ? options.page : 1;
    const pageSize = options?.pageSize && options.pageSize > 0 ? options.pageSize : 10;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const paginated = list.slice((page - 1) * pageSize, page * pageSize);

    const enriched = paginated.map((sup) => {
      const orders = db.purchase_orders.filter((po) => po.organization_id === organization_id && po.supplier_id === sup.id);
      const totalCompras = orders.length;
      const valorTotalComprado = orders
        .filter((po) => po.status !== 'CANCELADO')
        .reduce((sum, po) => sum + (po.total || 0), 0);
      const sortedOrders = [...orders].sort((a, b) => b.order_date.localeCompare(a.order_date));
      const ultimaCompra = sortedOrders[0]?.order_date || null;

      return {
        ...sup,
        quantidade_compras: totalCompras,
        valor_total_comprado: valorTotalComprado,
        ultima_compra: ultimaCompra,
      };
    });

    return {
      suppliers: enriched,
      total,
      page,
      totalPages,
    };
  }

  static getSupplierById(organization_id: string, id: string) {
    const db = loadDatabase();
    const supplier = db.suppliers.find((s) => s.organization_id === organization_id && s.id === id);
    if (!supplier) return null;

    const purchases = db.purchase_orders
      .filter((po) => po.organization_id === organization_id && po.supplier_id === id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    const productRelations = db.product_suppliers.filter(
      (ps) => ps.organization_id === organization_id && ps.supplier_id === id
    );

    const products = productRelations.map((ps) => {
      const prod = db.products.find((p) => p.id === ps.product_id && p.organization_id === organization_id);
      const orderItems = db.purchase_order_items.filter((poi) => {
        const po = db.purchase_orders.find((p) => p.id === poi.purchase_order_id && p.organization_id === organization_id);
        return po && po.supplier_id === id && poi.product_id === ps.product_id;
      });
      const totalQtdComprada = orderItems.reduce((acc, it) => acc + it.received_quantity, 0);
      const custos = orderItems.map((it) => it.unit_cost);
      const custoMedio = custos.length > 0 ? custos.reduce((a, b) => a + b, 0) / custos.length : ps.last_cost;

      return {
        ...ps,
        produto_nome: prod?.nome || 'Produto',
        produto_sku: prod?.sku || '---',
        produto_codigo_barras: prod?.codigo_barras,
        produto_unidade: prod?.unidade || 'UN',
        quantidade_comprada_total: totalQtdComprada,
        custo_medio: custoMedio,
      };
    });

    const valorTotalComprado = purchases
      .filter((p) => p.status !== 'CANCELADO')
      .reduce((sum, p) => sum + (p.total || 0), 0);

    return {
      supplier,
      compras: purchases,
      produtos_fornecidos: products,
      quantidade_compras: purchases.length,
      valor_total_comprado: valorTotalComprado,
      ultima_compra: purchases[0]?.order_date || null,
    };
  }

  static createSupplier(
    data: Omit<Supplier, 'id' | 'created_at' | 'updated_at'>,
    author = { id: 'system', nome: 'Sistema' }
  ): Supplier {
    const db = loadDatabase();

    if (!data.razao_social || !data.razao_social.trim()) {
      throw new Error('A razão social é obrigatória');
    }
    if (!data.cnpj_cpf || !data.cnpj_cpf.trim()) {
      throw new Error('O CNPJ/CPF é obrigatório');
    }

    const cleanDoc = data.cnpj_cpf.replace(/\D/g, '');
    const duplicateDoc = db.suppliers.find(
      (s) => s.organization_id === data.organization_id && s.cnpj_cpf.replace(/\D/g, '') === cleanDoc
    );
    if (duplicateDoc) {
      throw new Error(`Já existe um fornecedor cadastrado com o CNPJ/CPF informado: "${data.cnpj_cpf}"`);
    }

    if (data.codigo_interno && data.codigo_interno.trim()) {
      const codeClean = data.codigo_interno.trim().toUpperCase();
      const duplicateCode = db.suppliers.find(
        (s) => s.organization_id === data.organization_id && s.codigo_interno?.toUpperCase() === codeClean
      );
      if (duplicateCode) {
        throw new Error(`Já existe um fornecedor com o código interno "${codeClean}"`);
      }
    }

    const now = new Date().toISOString();
    const newSupplier: Supplier = {
      ...data,
      id: `sup-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      razao_social: data.razao_social.trim(),
      nome_fantasia: (data.nome_fantasia || data.razao_social).trim(),
      cnpj_cpf: data.cnpj_cpf.trim(),
      email: data.email?.trim() || '',
      status: data.status || 'ATIVO',
      created_at: now,
      updated_at: now,
    };

    db.suppliers.push(newSupplier);
    saveDatabase();

    this.logAudit({
      organization_id: data.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'FORNECEDOR',
      entidade_id: newSupplier.id,
      detalhes: `Fornecedor "${newSupplier.razao_social}" cadastrado`,
    });

    return newSupplier;
  }

  static updateSupplier(
    organization_id: string,
    id: string,
    data: Partial<Supplier>,
    author = { id: 'system', nome: 'Sistema' }
  ): Supplier {
    const db = loadDatabase();
    const index = db.suppliers.findIndex((s) => s.organization_id === organization_id && s.id === id);
    if (index === -1) throw new Error('Fornecedor não encontrado');

    const current = db.suppliers[index];

    if (data.cnpj_cpf && data.cnpj_cpf.trim() !== current.cnpj_cpf) {
      const cleanDoc = data.cnpj_cpf.replace(/\D/g, '');
      const duplicate = db.suppliers.find(
        (s) => s.organization_id === organization_id && s.id !== id && s.cnpj_cpf.replace(/\D/g, '') === cleanDoc
      );
      if (duplicate) {
        throw new Error(`Já existe outro fornecedor cadastrado com o CNPJ/CPF informado: "${data.cnpj_cpf}"`);
      }
    }

    const updated: Supplier = {
      ...current,
      ...data,
      updated_at: new Date().toISOString(),
    };

    db.suppliers[index] = updated;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ATUALIZACAO',
      entidade: 'FORNECEDOR',
      entidade_id: id,
      detalhes: `Fornecedor "${updated.razao_social}" atualizado`,
    });

    return updated;
  }

  static toggleSupplierStatus(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): Supplier {
    const db = loadDatabase();
    const index = db.suppliers.findIndex((s) => s.organization_id === organization_id && s.id === id);
    if (index === -1) throw new Error('Fornecedor não encontrado');

    const current = db.suppliers[index];
    const newStatus: SupplierStatus = current.status === 'ATIVO' ? 'INATIVO' : 'ATIVO';
    current.status = newStatus;
    current.updated_at = new Date().toISOString();
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: newStatus === 'ATIVO' ? 'ATIVACAO' : 'INATIVACAO',
      entidade: 'FORNECEDOR',
      entidade_id: id,
      detalhes: `Status do fornecedor "${current.razao_social}" alterado para ${newStatus}`,
    });

    return current;
  }

  static deleteSupplier(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): void {
    const db = loadDatabase();
    const sup = db.suppliers.find((s) => s.organization_id === organization_id && s.id === id);
    if (!sup) throw new Error('Fornecedor não encontrado');

    const hasOrders = db.purchase_orders.some((po) => po.organization_id === organization_id && po.supplier_id === id);
    if (hasOrders) {
      throw new Error('Não é possível excluir fornecedor com histórico de pedidos de compra. Você pode inativá-lo.');
    }

    db.suppliers = db.suppliers.filter((s) => !(s.organization_id === organization_id && s.id === id));
    db.product_suppliers = db.product_suppliers.filter((ps) => !(ps.organization_id === organization_id && ps.supplier_id === id));
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EXCLUSAO',
      entidade: 'FORNECEDOR',
      entidade_id: id,
      detalhes: `Fornecedor "${sup.razao_social}" excluído`,
    });
  }

  // --------------------------------------------------------------------------
  // FASE 3: PRODUTO X FORNECEDOR (PRODUCT_SUPPLIERS)
  // --------------------------------------------------------------------------
  static getProductSuppliers(
    organization_id: string,
    options?: { supplier_id?: string; product_id?: string }
  ) {
    const db = loadDatabase();
    let list = db.product_suppliers.filter((ps) => ps.organization_id === organization_id);
    if (options?.supplier_id) {
      list = list.filter((ps) => ps.supplier_id === options.supplier_id);
    }
    if (options?.product_id) {
      list = list.filter((ps) => ps.product_id === options.product_id);
    }

    return list.map((ps) => {
      const sup = db.suppliers.find((s) => s.id === ps.supplier_id && s.organization_id === organization_id);
      const prod = db.products.find((p) => p.id === ps.product_id && p.organization_id === organization_id);
      return {
        ...ps,
        fornecedor_nome: sup?.razao_social || 'Fornecedor',
        produto_nome: prod?.nome || 'Produto',
        produto_sku: prod?.sku || '---',
      };
    });
  }

  static upsertProductSupplier(
    data: {
      organization_id: string;
      supplier_id: string;
      product_id: string;
      supplier_product_code?: string;
      last_cost?: number;
      default_cost?: number;
      minimum_purchase_quantity?: number;
      lead_time_days?: number;
      active?: boolean;
    },
    author = { id: 'system', nome: 'Sistema' }
  ): ProductSupplier {
    const db = loadDatabase();

    const sup = db.suppliers.find((s) => s.organization_id === data.organization_id && s.id === data.supplier_id);
    if (!sup) throw new Error('Fornecedor não encontrado');

    const prod = db.products.find((p) => p.organization_id === data.organization_id && p.id === data.product_id);
    if (!prod) throw new Error('Produto não encontrado');

    const now = new Date().toISOString();
    let item = db.product_suppliers.find(
      (ps) =>
        ps.organization_id === data.organization_id &&
        ps.supplier_id === data.supplier_id &&
        ps.product_id === data.product_id
    );

    if (item) {
      item.supplier_product_code = data.supplier_product_code !== undefined ? data.supplier_product_code : item.supplier_product_code;
      item.last_cost = data.last_cost !== undefined ? data.last_cost : item.last_cost;
      item.default_cost = data.default_cost !== undefined ? data.default_cost : item.default_cost;
      item.minimum_purchase_quantity = data.minimum_purchase_quantity !== undefined ? data.minimum_purchase_quantity : item.minimum_purchase_quantity;
      item.lead_time_days = data.lead_time_days !== undefined ? data.lead_time_days : item.lead_time_days;
      item.active = data.active !== undefined ? data.active : item.active;
      item.updated_at = now;
    } else {
      item = {
        id: `ps-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id: data.organization_id,
        supplier_id: data.supplier_id,
        product_id: data.product_id,
        supplier_product_code: data.supplier_product_code || '',
        last_cost: data.last_cost ?? prod.custo ?? 0,
        default_cost: data.default_cost ?? prod.custo ?? 0,
        minimum_purchase_quantity: data.minimum_purchase_quantity || 1,
        lead_time_days: data.lead_time_days || 0,
        active: data.active !== undefined ? data.active : true,
        created_at: now,
        updated_at: now,
      };
      db.product_suppliers.push(item);
    }

    saveDatabase();

    this.logAudit({
      organization_id: data.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'VINCULO',
      entidade: 'PRODUTO_FORNECEDOR',
      entidade_id: item.id,
      detalhes: `Vínculo entre Fornecedor "${sup.razao_social}" e Produto "${prod.nome}" atualizado`,
    });

    return item;
  }

  static deleteProductSupplier(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): void {
    const db = loadDatabase();
    const item = db.product_suppliers.find((ps) => ps.organization_id === organization_id && ps.id === id);
    if (!item) throw new Error('Vínculo produto-fornecedor não encontrado');

    db.product_suppliers = db.product_suppliers.filter((ps) => !(ps.organization_id === organization_id && ps.id === id));
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'DESVINCULO',
      entidade: 'PRODUTO_FORNECEDOR',
      entidade_id: id,
      detalhes: `Vínculo de produto com fornecedor removido`,
    });
  }

  // --------------------------------------------------------------------------
  // FASE 3: PEDIDOS DE COMPRA (PURCHASE_ORDERS)
  // --------------------------------------------------------------------------
  static generatePurchaseOrderNumber(organization_id: string): string {
    const db = loadDatabase();
    const orders = db.purchase_orders.filter((po) => po.organization_id === organization_id);
    let max = 0;
    for (const po of orders) {
      const match = po.order_number?.match(/^PC-(\d+)$/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > max) max = num;
      }
    }
    const next = max + 1;
    return `PC-${String(next).padStart(6, '0')}`;
  }

  static getPurchaseOrders(
    organization_id: string,
    options?: {
      search?: string;
      supplier_id?: string;
      warehouse_id?: string;
      status?: PurchaseOrderStatus | 'all';
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
    }
  ) {
    const db = loadDatabase();
    let list = db.purchase_orders.filter((po) => po.organization_id === organization_id);

    if (options?.supplier_id && options.supplier_id !== 'all') {
      list = list.filter((po) => po.supplier_id === options.supplier_id);
    }

    if (options?.warehouse_id && options.warehouse_id !== 'all') {
      list = list.filter((po) => po.warehouse_id === options.warehouse_id);
    }

    if (options?.status && options.status !== 'all') {
      list = list.filter((po) => po.status === options.status);
    }

    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      list = list.filter((po) => {
        const sup = db.suppliers.find((s) => s.id === po.supplier_id && s.organization_id === organization_id);
        return (
          po.order_number.toLowerCase().includes(q) ||
          (sup && (sup.razao_social.toLowerCase().includes(q) || sup.nome_fantasia.toLowerCase().includes(q)))
        );
      });
    }

    if (options?.startDate) {
      list = list.filter((po) => po.order_date >= options.startDate!);
    }

    if (options?.endDate) {
      list = list.filter((po) => po.order_date <= options.endDate!);
    }

    list.sort((a, b) => b.created_at.localeCompare(a.created_at));

    const total = list.length;
    const page = options?.page && options.page > 0 ? options.page : 1;
    const pageSize = options?.pageSize && options.pageSize > 0 ? options.pageSize : 10;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const paginated = list.slice((page - 1) * pageSize, page * pageSize);

    const enriched = paginated.map((po) => {
      const sup = db.suppliers.find((s) => s.id === po.supplier_id && s.organization_id === organization_id);
      const wh = db.warehouses.find((w) => w.id === po.warehouse_id && w.organization_id === organization_id);
      const items = db.purchase_order_items.filter((poi) => poi.purchase_order_id === po.id);
      const totalQtdSolicitada = items.reduce((acc, it) => acc + it.quantity, 0);
      const totalQtdRecebida = items.reduce((acc, it) => acc + it.received_quantity, 0);

      return {
        ...po,
        fornecedor_nome: sup?.razao_social || 'Fornecedor',
        deposito_nome: wh?.nome || 'Depósito',
        itens_count: items.length,
        total_quantidade_solicitada: totalQtdSolicitada,
        total_quantidade_recebida: totalQtdRecebida,
      };
    });

    return {
      orders: enriched,
      total,
      page,
      totalPages,
    };
  }

  static getPurchaseOrderById(organization_id: string, id: string) {
    const db = loadDatabase();
    const po = db.purchase_orders.find((p) => p.organization_id === organization_id && p.id === id);
    if (!po) return null;

    const sup = db.suppliers.find((s) => s.id === po.supplier_id && s.organization_id === organization_id);
    const wh = db.warehouses.find((w) => w.id === po.warehouse_id && w.organization_id === organization_id);
    const rawItems = db.purchase_order_items.filter((it) => it.purchase_order_id === po.id);

    const items = rawItems.map((it) => {
      const prod = db.products.find((p) => p.id === it.product_id && p.organization_id === organization_id);
      return {
        ...it,
        produto_nome: prod?.nome || 'Produto',
        produto_sku: prod?.sku || '---',
        produto_unidade: prod?.unidade || 'UN',
        produto_codigo_barras: prod?.codigo_barras,
      };
    });

    const receipts = db.purchase_receipts
      .filter((r) => r.organization_id === organization_id && r.purchase_order_id === po.id)
      .map((r) => {
        const rItems = db.purchase_receipt_items.filter((ri) => ri.receipt_id === r.id);
        return {
          ...r,
          itens_count: rItems.length,
          total_recebido: rItems.reduce((acc, ri) => acc + ri.quantity_received, 0),
        };
      });

    const audit = db.audit_logs
      .filter((al) => al.organization_id === organization_id && al.entidade === 'COMPRA' && al.entidade_id === po.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    return {
      order: {
        ...po,
        fornecedor_nome: sup?.razao_social || 'Fornecedor',
        fornecedor_cnpj: sup?.cnpj_cpf || '',
        deposito_nome: wh?.nome || 'Depósito',
      },
      items,
      receipts,
      audit,
    };
  }

  static createPurchaseOrder(
    data: {
      organization_id: string;
      supplier_id: string;
      warehouse_id: string;
      order_date: string;
      expected_delivery_date?: string;
      notes?: string;
      discount?: number;
      freight?: number;
      other_costs?: number;
    },
    items: {
      product_id: string;
      quantity: number;
      unit_cost: number;
      discount?: number;
      notes?: string;
    }[],
    author = { id: 'system', nome: 'Sistema' }
  ): { order: PurchaseOrder; items: PurchaseOrderItem[] } {
    const db = loadDatabase();

    if (!data.supplier_id) throw new Error('O fornecedor é obrigatório');
    const sup = db.suppliers.find((s) => s.organization_id === data.organization_id && s.id === data.supplier_id);
    if (!sup) throw new Error('Fornecedor não encontrado');
    if (sup.status !== 'ATIVO') throw new Error('Não é possível criar pedido para fornecedor inativo');

    if (!data.warehouse_id) throw new Error('O depósito de destino é obrigatório');
    const wh = db.warehouses.find((w) => w.organization_id === data.organization_id && w.id === data.warehouse_id);
    if (!wh) throw new Error('Depósito não encontrado');
    if (wh.status !== 'ATIVO') throw new Error('Depósito de destino está inativo');

    if (!items || items.length === 0) {
      throw new Error('O pedido de compra deve conter pelo menos um item');
    }

    const order_number = this.generatePurchaseOrderNumber(data.organization_id);
    const order_id = `po-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    let subtotalCalculado = 0;
    const poItems: PurchaseOrderItem[] = [];

    for (const it of items) {
      if (it.quantity <= 0) {
        throw new Error('A quantidade do item deve ser maior que zero');
      }
      if (it.unit_cost < 0) {
        throw new Error('O custo unitário não pode ser negativo');
      }
      const prod = db.products.find((p) => p.organization_id === data.organization_id && p.id === it.product_id);
      if (!prod) throw new Error(`Produto não encontrado para o ID informado: ${it.product_id}`);

      const itemDesc = (it.discount || 0);
      const itemSubtotal = Math.max(0, it.quantity * it.unit_cost - itemDesc);
      subtotalCalculado += itemSubtotal;

      poItems.push({
        id: `poi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        purchase_order_id: order_id,
        organization_id: data.organization_id,
        product_id: it.product_id,
        quantity: it.quantity,
        unit_cost: it.unit_cost,
        discount: itemDesc,
        subtotal: itemSubtotal,
        received_quantity: 0,
        pending_quantity: it.quantity,
        notes: it.notes?.trim(),
      });
    }

    const discountGlobal = data.discount || 0;
    const freight = data.freight || 0;
    const otherCosts = data.other_costs || 0;
    const totalCalculado = Math.max(0, subtotalCalculado - discountGlobal + freight + otherCosts);

    const newOrder: PurchaseOrder = {
      id: order_id,
      organization_id: data.organization_id,
      supplier_id: data.supplier_id,
      warehouse_id: data.warehouse_id,
      order_number,
      status: 'RASCUNHO',
      order_date: data.order_date || now.slice(0, 10),
      expected_delivery_date: data.expected_delivery_date,
      notes: data.notes?.trim(),
      subtotal: subtotalCalculado,
      discount: discountGlobal,
      freight,
      other_costs: otherCosts,
      total: totalCalculado,
      created_by: author.id,
      created_at: now,
      updated_at: now,
    };

    db.purchase_orders.unshift(newOrder);
    db.purchase_order_items.push(...poItems);
    saveDatabase();

    this.logAudit({
      organization_id: data.organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'COMPRA',
      entidade_id: newOrder.id,
      detalhes: `Pedido de Compra "${newOrder.order_number}" criado com ${poItems.length} itens. Total: R$ ${totalCalculado.toFixed(2)}`,
    });

    return { order: newOrder, items: poItems };
  }

  static updatePurchaseOrder(
    organization_id: string,
    id: string,
    data: {
      supplier_id?: string;
      warehouse_id?: string;
      order_date?: string;
      expected_delivery_date?: string;
      notes?: string;
      discount?: number;
      freight?: number;
      other_costs?: number;
    },
    items?: {
      product_id: string;
      quantity: number;
      unit_cost: number;
      discount?: number;
      notes?: string;
    }[],
    author = { id: 'system', nome: 'Sistema' }
  ): { order: PurchaseOrder; items: PurchaseOrderItem[] } {
    const db = loadDatabase();
    const poIndex = db.purchase_orders.findIndex((p) => p.organization_id === organization_id && p.id === id);
    if (poIndex === -1) throw new Error('Pedido de compra não encontrado');

    const order = db.purchase_orders[poIndex];
    if (order.status !== 'RASCUNHO') {
      throw new Error(`Apenas pedidos em RASCUNHO podem ser alterados. Status atual: ${order.status}`);
    }

    if (data.supplier_id) {
      const sup = db.suppliers.find((s) => s.organization_id === organization_id && s.id === data.supplier_id);
      if (!sup || sup.status !== 'ATIVO') throw new Error('Fornecedor inválido ou inativo');
      order.supplier_id = data.supplier_id;
    }

    if (data.warehouse_id) {
      const wh = db.warehouses.find((w) => w.organization_id === organization_id && w.id === data.warehouse_id);
      if (!wh || wh.status !== 'ATIVO') throw new Error('Depósito inválido ou inativo');
      order.warehouse_id = data.warehouse_id;
    }

    if (data.order_date) order.order_date = data.order_date;
    if (data.expected_delivery_date !== undefined) order.expected_delivery_date = data.expected_delivery_date;
    if (data.notes !== undefined) order.notes = data.notes?.trim();
    if (data.discount !== undefined) order.discount = data.discount;
    if (data.freight !== undefined) order.freight = data.freight;
    if (data.other_costs !== undefined) order.other_costs = data.other_costs;

    if (items && items.length > 0) {
      db.purchase_order_items = db.purchase_order_items.filter((it) => it.purchase_order_id !== id);
      let subtotalCalculado = 0;
      const newItems: PurchaseOrderItem[] = [];

      for (const it of items) {
        if (it.quantity <= 0) throw new Error('Quantidade do item deve ser maior que zero');
        if (it.unit_cost < 0) throw new Error('Custo unitário não pode ser negativo');
        const prod = db.products.find((p) => p.organization_id === organization_id && p.id === it.product_id);
        if (!prod) throw new Error(`Produto não encontrado: ${it.product_id}`);

        const itemDesc = it.discount || 0;
        const itemSubtotal = Math.max(0, it.quantity * it.unit_cost - itemDesc);
        subtotalCalculado += itemSubtotal;

        newItems.push({
          id: `poi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          purchase_order_id: id,
          organization_id,
          product_id: it.product_id,
          quantity: it.quantity,
          unit_cost: it.unit_cost,
          discount: itemDesc,
          subtotal: itemSubtotal,
          received_quantity: 0,
          pending_quantity: it.quantity,
          notes: it.notes?.trim(),
        });
      }

      order.subtotal = subtotalCalculado;
      order.total = Math.max(0, subtotalCalculado - order.discount + order.freight + order.other_costs);
      db.purchase_order_items.push(...newItems);
    }

    order.updated_at = new Date().toISOString();
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ATUALIZACAO',
      entidade: 'COMPRA',
      entidade_id: id,
      detalhes: `Pedido de Compra "${order.order_number}" atualizado`,
    });

    const currentItems = db.purchase_order_items.filter((it) => it.purchase_order_id === id);
    return { order, items: currentItems };
  }

  static approvePurchaseOrder(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): PurchaseOrder {
    const db = loadDatabase();
    const order = db.purchase_orders.find((p) => p.organization_id === organization_id && p.id === id);
    if (!order) throw new Error('Pedido de compra não encontrado');

    if (order.status !== 'RASCUNHO' && order.status !== 'AGUARDANDO_APROVACAO') {
      throw new Error(`Apenas pedidos em RASCUNHO ou AGUARDANDO_APROVACAO podem ser aprovados. Status atual: ${order.status}`);
    }

    const sup = db.suppliers.find((s) => s.organization_id === organization_id && s.id === order.supplier_id);
    if (!sup || sup.status !== 'ATIVO') throw new Error('Fornecedor do pedido está inativo ou não existe');

    const wh = db.warehouses.find((w) => w.organization_id === organization_id && w.id === order.warehouse_id);
    if (!wh || wh.status !== 'ATIVO') throw new Error('Depósito do pedido está inativo ou não existe');

    const items = db.purchase_order_items.filter((it) => it.purchase_order_id === id);
    if (items.length === 0) throw new Error('O pedido não possui itens cadastrados');

    const now = new Date().toISOString();
    order.status = 'APROVADO';
    order.approved_by = author.id;
    order.approved_at = now;
    order.updated_at = now;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'APROVACAO',
      entidade: 'COMPRA',
      entidade_id: id,
      detalhes: `Pedido de Compra "${order.order_number}" aprovado. Valor total: R$ ${order.total.toFixed(2)}`,
    });

    return order;
  }

  static sendPurchaseOrder(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): PurchaseOrder {
    const db = loadDatabase();
    const order = db.purchase_orders.find((p) => p.organization_id === organization_id && p.id === id);
    if (!order) throw new Error('Pedido de compra não encontrado');

    if (order.status !== 'APROVADO') {
      throw new Error(`Apenas pedidos APROVADOS podem ser marcados como enviados. Status atual: ${order.status}`);
    }

    const now = new Date().toISOString();
    order.status = 'PEDIDO_ENVIADO';
    order.updated_at = now;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'ENVIO',
      entidade: 'COMPRA',
      entidade_id: id,
      detalhes: `Pedido de Compra "${order.order_number}" marcado como enviado ao fornecedor`,
    });

    return order;
  }

  static cancelPurchaseOrder(
    organization_id: string,
    id: string,
    motivo: string,
    author = { id: 'system', nome: 'Sistema' }
  ): PurchaseOrder {
    const db = loadDatabase();
    const order = db.purchase_orders.find((p) => p.organization_id === organization_id && p.id === id);
    if (!order) throw new Error('Pedido de compra não encontrado');

    if (order.status === 'CANCELADO' || order.status === 'FINALIZADO') {
      throw new Error(`Este pedido já se encontra ${order.status}`);
    }

    const receipts = db.purchase_receipts.filter((r) => r.organization_id === organization_id && r.purchase_order_id === id);
    if (receipts.length > 0 && order.status === 'RECEBIMENTO_PARCIAL') {
      throw new Error('Não é possível cancelar compra que já possui recebimentos parciais confirmados no estoque.');
    }
    if (order.status === 'RECEBIDO') {
      throw new Error('Não é possível cancelar uma compra já recebida.');
    }

    const now = new Date().toISOString();
    order.status = 'CANCELADO';
    order.notes = (order.notes ? order.notes + ' | ' : '') + `Cancelado: ${motivo.trim()}`;
    order.updated_at = now;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CANCELAMENTO',
      entidade: 'COMPRA',
      entidade_id: id,
      detalhes: `Pedido de Compra "${order.order_number}" cancelado. Motivo: ${motivo.trim()}`,
    });

    return order;
  }

  // --------------------------------------------------------------------------
  // FASE 3: RECEBIMENTO DE MERCADORIAS (PURCHASE_RECEIPTS & ENTRADA REAL)
  // --------------------------------------------------------------------------
  static generateReceiptNumber(organization_id: string): string {
    const db = loadDatabase();
    const receipts = db.purchase_receipts.filter((r) => r.organization_id === organization_id);
    let max = 0;
    for (const r of receipts) {
      const match = r.receipt_number?.match(/^REC-(\d+)$/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > max) max = num;
      }
    }
    const next = max + 1;
    return `REC-${String(next).padStart(6, '0')}`;
  }

  static getPurchaseReceipts(
    organization_id: string,
    options?: {
      purchase_order_id?: string;
      warehouse_id?: string;
      search?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
    }
  ) {
    const db = loadDatabase();
    let list = db.purchase_receipts.filter((r) => r.organization_id === organization_id);

    if (options?.purchase_order_id) {
      list = list.filter((r) => r.purchase_order_id === options.purchase_order_id);
    }
    if (options?.warehouse_id && options.warehouse_id !== 'all') {
      list = list.filter((r) => r.warehouse_id === options.warehouse_id);
    }
    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      list = list.filter((r) => r.receipt_number.toLowerCase().includes(q) || (r.supplier_document && r.supplier_document.toLowerCase().includes(q)));
    }
    if (options?.startDate) {
      list = list.filter((r) => r.received_at >= options.startDate!);
    }
    if (options?.endDate) {
      list = list.filter((r) => r.received_at <= options.endDate!);
    }

    list.sort((a, b) => b.received_at.localeCompare(a.received_at));

    const total = list.length;
    const page = options?.page && options.page > 0 ? options.page : 1;
    const pageSize = options?.pageSize && options.pageSize > 0 ? options.pageSize : 10;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const paginated = list.slice((page - 1) * pageSize, page * pageSize);

    const enriched = paginated.map((r) => {
      const po = db.purchase_orders.find((p) => p.id === r.purchase_order_id && p.organization_id === organization_id);
      const sup = po ? db.suppliers.find((s) => s.id === po.supplier_id && s.organization_id === organization_id) : null;
      const wh = db.warehouses.find((w) => w.id === r.warehouse_id && w.organization_id === organization_id);
      const items = db.purchase_receipt_items.filter((ri) => ri.receipt_id === r.id);
      const user = db.users.find((u) => u.id === r.received_by);

      return {
        ...r,
        pedido_numero: po?.order_number || '---',
        fornecedor_nome: sup?.razao_social || 'Fornecedor',
        deposito_nome: wh?.nome || 'Depósito',
        recebido_por_nome: user?.nome || 'Usuário',
        itens_count: items.length,
        total_quantidade_recebida: items.reduce((acc, ri) => acc + ri.quantity_received, 0),
      };
    });

    return {
      receipts: enriched,
      total,
      page,
      totalPages,
    };
  }

  static getPurchaseReceiptById(organization_id: string, id: string) {
    const db = loadDatabase();
    const receipt = db.purchase_receipts.find((r) => r.organization_id === organization_id && r.id === id);
    if (!receipt) return null;

    const po = db.purchase_orders.find((p) => p.id === receipt.purchase_order_id && p.organization_id === organization_id);
    const sup = po ? db.suppliers.find((s) => s.id === po.supplier_id && s.organization_id === organization_id) : null;
    const wh = db.warehouses.find((w) => w.id === receipt.warehouse_id && w.organization_id === organization_id);
    const user = db.users.find((u) => u.id === receipt.received_by);

    const items = db.purchase_receipt_items
      .filter((ri) => ri.receipt_id === receipt.id)
      .map((ri) => {
        const prod = db.products.find((p) => p.id === ri.product_id && p.organization_id === organization_id);
        const loc = db.warehouse_locations.find((l) => l.id === ri.location_id && l.organization_id === organization_id);
        return {
          ...ri,
          produto_nome: prod?.nome || 'Produto',
          produto_sku: prod?.sku || '---',
          produto_unidade: prod?.unidade || 'UN',
          localizacao_codigo: loc?.codigo || '---',
          localizacao_nome: loc?.nome || '---',
        };
      });

    return {
      receipt: {
        ...receipt,
        pedido_numero: po?.order_number || '---',
        fornecedor_nome: sup?.razao_social || 'Fornecedor',
        deposito_nome: wh?.nome || 'Depósito',
        recebido_por_nome: user?.nome || 'Usuário',
      },
      items,
      order: po,
    };
  }

  static processReceipt(params: {
    organization_id: string;
    purchase_order_id: string;
    warehouse_id?: string;
    items: {
      purchase_order_item_id: string;
      product_id: string;
      quantity_received: number;
      unit_cost?: number;
      location_id?: string;
      notes?: string;
    }[];
    supplier_document?: string;
    supplier_document_date?: string;
    notes?: string;
    user_id: string;
    user_nome: string;
    idempotency_key?: string;
  }): { receipt: PurchaseReceipt; order: PurchaseOrder; movements: StockMovement[] } {
    const db = loadDatabase();

    // 1. CHECAGEM DE IDEMPOTÊNCIA ESTRITA
    if (params.idempotency_key) {
      const existing = db.purchase_receipts.find(
        (r) => r.organization_id === params.organization_id && r.idempotency_key === params.idempotency_key
      );
      if (existing) {
        const existingOrder = db.purchase_orders.find((p) => p.id === existing.purchase_order_id && p.organization_id === params.organization_id)!;
        const existingMovements = db.stock_movements.filter(
          (m) => m.organization_id === params.organization_id && m.referencia === existing.receipt_number
        );
        return { receipt: existing, order: existingOrder, movements: existingMovements };
      }
    }

    // 2. VALIDAÇÃO DA COMPRA
    const order = db.purchase_orders.find(
      (p) => p.organization_id === params.organization_id && p.id === params.purchase_order_id
    );
    if (!order) throw new Error('Pedido de compra não encontrado');

    const allowedStatuses: PurchaseOrderStatus[] = ['APROVADO', 'PEDIDO_ENVIADO', 'RECEBIMENTO_PARCIAL'];
    if (!allowedStatuses.includes(order.status)) {
      throw new Error(`Este pedido não pode receber mercadorias. Status atual: ${order.status}`);
    }

    const targetWarehouseId = params.warehouse_id || order.warehouse_id;
    const wh = db.warehouses.find((w) => w.organization_id === params.organization_id && w.id === targetWarehouseId);
    if (!wh || wh.status !== 'ATIVO') throw new Error('Depósito de destino inválido ou inativo');

    // 3. VALIDAÇÃO DOS ITENS E QUANTIDADES
    const itemsToProcess = params.items.filter((it) => it.quantity_received > 0);
    if (itemsToProcess.length === 0) {
      throw new Error('Informe a quantidade recebida para pelo menos um item');
    }

    const orderItems = db.purchase_order_items.filter((it) => it.purchase_order_id === order.id);

    for (const it of itemsToProcess) {
      const poi = orderItems.find((pi) => pi.id === it.purchase_order_item_id);
      if (!poi) throw new Error(`Item do pedido não encontrado: ${it.purchase_order_item_id}`);

      if (it.quantity_received > poi.pending_quantity) {
        throw new Error(
          `A quantidade informada (${it.quantity_received}) para o produto excede a quantidade pendente (${poi.pending_quantity})`
        );
      }
    }

    // 4. CRIAR DOCUMENTO DE RECEBIMENTO
    const now = new Date().toISOString();
    const receipt_number = this.generateReceiptNumber(params.organization_id);
    const receipt_id = `rec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    const newReceipt: PurchaseReceipt = {
      id: receipt_id,
      organization_id: params.organization_id,
      purchase_order_id: order.id,
      warehouse_id: targetWarehouseId,
      receipt_number,
      received_at: now,
      received_by: params.user_id,
      supplier_document: params.supplier_document?.trim(),
      supplier_document_date: params.supplier_document_date,
      notes: params.notes?.trim(),
      status: 'CONCLUIDO',
      idempotency_key: params.idempotency_key,
      created_at: now,
    };

    // 5. PROCESSAMENTO ATÔMICO DE ENTRADA NO ESTOQUE (MECANISMO OFICIAL FASE 2)
    const receiptItems: PurchaseReceiptItem[] = [];
    const stockMovements: StockMovement[] = [];

    // Localização padrão de recebimento do armazém se não especificada
    const whLocations = db.warehouse_locations.filter(
      (l) => l.organization_id === params.organization_id && l.warehouse_id === targetWarehouseId && l.status === 'ATIVO'
    );
    const defaultRecLocation = whLocations.find((l) => l.tipo === 'recebimento') || whLocations[0];
    if (!defaultRecLocation) {
      throw new Error('O depósito não possui localizações ativas disponíveis para alocação da mercadoria');
    }

    for (const it of itemsToProcess) {
      const poi = orderItems.find((pi) => pi.id === it.purchase_order_item_id)!;
      const targetLocId = it.location_id || defaultRecLocation.id;

      // Executa a movimentação oficial no estoque da Fase 2
      const movement = this.recordStockMovement({
        organization_id: params.organization_id,
        product_id: it.product_id,
        warehouse_id: targetWarehouseId,
        location_id: targetLocId,
        tipo: 'ENTRADA',
        quantidade: it.quantity_received,
        motivo: `Recebimento de Compra - ${receipt_number} / ${order.order_number}`,
        referencia: receipt_number,
        observacao: `Doc Fornecedor: ${params.supplier_document || 'N/A'}. Pedido: ${order.order_number}`,
        user_id: params.user_id,
        user_nome: params.user_nome,
        idempotency_key: `${receipt_id}-${it.purchase_order_item_id}`,
      });

      stockMovements.push(movement);

      // Atualiza quantitativos do item do pedido
      poi.received_quantity += it.quantity_received;
      poi.pending_quantity -= it.quantity_received;

      // Cria item do recebimento
      const recItem: PurchaseReceiptItem = {
        id: `recitem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        receipt_id: newReceipt.id,
        purchase_order_item_id: poi.id,
        product_id: it.product_id,
        quantity_received: it.quantity_received,
        unit_cost: it.unit_cost ?? poi.unit_cost,
        location_id: targetLocId,
        notes: it.notes?.trim(),
      };
      receiptItems.push(recItem);

      // Atualiza último custo em product_suppliers
      const ps = db.product_suppliers.find(
        (p) => p.organization_id === params.organization_id && p.supplier_id === order.supplier_id && p.product_id === it.product_id
      );
      if (ps) {
        ps.last_cost = recItem.unit_cost;
        ps.updated_at = now;
      }
    }

    // 6. ATUALIZAÇÃO DO STATUS DO PEDIDO DE COMPRA
    const totalPending = orderItems.reduce((acc, it) => acc + it.pending_quantity, 0);
    if (totalPending === 0) {
      order.status = 'RECEBIDO';
    } else {
      order.status = 'RECEBIMENTO_PARCIAL';
    }
    order.updated_at = now;

    // 7. PERSISTÊNCIA INTEGRAL
    db.purchase_receipts.unshift(newReceipt);
    db.purchase_receipt_items.push(...receiptItems);
    saveDatabase();

    // 8. AUDITORIA
    this.logAudit({
      organization_id: params.organization_id,
      user_id: params.user_id,
      user_nome: params.user_nome,
      acao: 'RECEBIMENTO',
      entidade: 'RECEBIMENTO',
      entidade_id: newReceipt.id,
      detalhes: `Recebimento "${newReceipt.receipt_number}" finalizado para o pedido "${order.order_number}". Total de itens recebidos: ${itemsToProcess.length}`,
    });

    // 9. INTEGRAÇÃO FINANCEIRA (FASE 7): Registro de Histórico de Custos e Contas a Pagar
    try {
      for (const item of receiptItems) {
        FinancialService.recordProductCostHistory(
          params.organization_id,
          {
            product_id: item.product_id,
            unit_cost: item.unit_cost,
            quantity: item.quantity_received,
            purchase_receipt_id: newReceipt.id,
          },
          params.user_id
        );
      }
      FinancialService.generatePayablesFromPurchaseOrder(params.organization_id, order.id, params.user_id);
    } catch (finErr) {
      console.error('Erro na integração financeira do recebimento:', finErr);
    }

    return { receipt: newReceipt, order, movements: stockMovements };
  }

  // --------------------------------------------------------------------------
  // FASE 3: DASHBOARD DE COMPRAS
  // --------------------------------------------------------------------------
  static getPurchasesDashboard(organization_id: string) {
    const db = loadDatabase();
    const orders = db.purchase_orders.filter((po) => po.organization_id === organization_id);
    const suppliers = db.suppliers.filter((s) => s.organization_id === organization_id);

    const comprasEmAberto = orders.filter((po) => po.status === 'RASCUNHO' || po.status === 'AGUARDANDO_APROVACAO').length;
    const aguardandoAprovacao = orders.filter((po) => po.status === 'AGUARDANDO_APROVACAO').length;
    const aguardandoRecebimento = orders.filter((po) => po.status === 'APROVADO' || po.status === 'PEDIDO_ENVIADO').length;
    const recebimentosParciais = orders.filter((po) => po.status === 'RECEBIMENTO_PARCIAL').length;
    const comprasRecebidas = orders.filter((po) => po.status === 'RECEBIDO' || po.status === 'FINALIZADO').length;

    const valorTotalComprado = orders
      .filter((po) => po.status !== 'CANCELADO')
      .reduce((sum, po) => sum + (po.total || 0), 0);

    const fornecedoresAtivos = suppliers.filter((s) => s.status === 'ATIVO').length;

    const receiptItems = db.purchase_receipt_items.filter((ri) => {
      const rec = db.purchase_receipts.find((r) => r.id === ri.receipt_id);
      return rec && rec.organization_id === organization_id;
    });

    const productTotals: Record<string, number> = {};
    for (const ri of receiptItems) {
      productTotals[ri.product_id] = (productTotals[ri.product_id] || 0) + ri.quantity_received;
    }

    const produtosMaisComprados = Object.entries(productTotals)
      .map(([prodId, qtd]) => {
        const p = db.products.find((prod) => prod.id === prodId && prod.organization_id === organization_id);
        return {
          product_id: prodId,
          nome: p?.nome || 'Produto',
          sku: p?.sku || '---',
          unidade: p?.unidade || 'UN',
          quantidade_comprada: qtd,
        };
      })
      .sort((a, b) => b.quantidade_comprada - a.quantidade_comprada)
      .slice(0, 5);

    return {
      comprasEmAberto,
      aguardandoAprovacao,
      aguardandoRecebimento,
      recebimentosParciais,
      comprasRecebidas,
      valorTotalComprado,
      fornecedoresAtivos,
      produtosMaisComprados,
    };
  }

  // ==========================================================================
  // FASE 4: CLIENTES, VENDEDORES E PEDIDOS DE VENDA
  // ==========================================================================

  // --------------------------------------------------------------------------
  // GERADORES SEQUENCIAIS
  // --------------------------------------------------------------------------
  static generateCustomerCode(organization_id: string): string {
    const db = loadDatabase();
    const customers = db.customers.filter((c) => c.organization_id === organization_id);
    let maxNum = 0;
    for (const c of customers) {
      const match = c.code?.match(/^CLI-(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
    const nextNum = maxNum + 1;
    return `CLI-${String(nextNum).padStart(6, '0')}`;
  }

  static generateSalesOrderNumber(organization_id: string): string {
    const db = loadDatabase();
    const orders = db.sales_orders.filter((o) => o.organization_id === organization_id);
    let maxNum = 0;
    for (const o of orders) {
      const match = o.order_number?.match(/^PV-(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
    const nextNum = maxNum + 1;
    return `PV-${String(nextNum).padStart(6, '0')}`;
  }

  // --------------------------------------------------------------------------
  // CLIENTES (CUSTOMERS)
  // --------------------------------------------------------------------------
  static getCustomers(
    organization_id: string,
    filters?: {
      search?: string;
      status?: CustomerStatus | 'all';
      seller_id?: string;
      city?: string;
    }
  ) {
    const db = loadDatabase();
    let list = db.customers.filter((c) => c.organization_id === organization_id);

    if (filters?.status && filters.status !== 'all') {
      list = list.filter((c) => c.status === filters.status);
    }

    if (filters?.seller_id && filters.seller_id !== 'all') {
      list = list.filter((c) => c.assigned_seller_id === filters.seller_id);
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.trade_name && c.trade_name.toLowerCase().includes(q)) ||
          c.document.includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.includes(q)
      );
    }

    if (filters?.city) {
      const qCity = filters.city.toLowerCase().trim();
      const clientIdsInCity = new Set(
        db.customer_addresses
          .filter((a) => a.organization_id === organization_id && a.city.toLowerCase().includes(qCity))
          .map((a) => a.customer_id)
      );
      list = list.filter((c) => clientIdsInCity.has(c.id));
    }

    // Ordenação alfabética por nome
    list.sort((a, b) => a.name.localeCompare(b.name));

    // Enriquecimento com dados do endereço principal e contagem de pedidos
    return list.map((c) => {
      const addresses = db.customer_addresses.filter(
        (a) => a.organization_id === organization_id && a.customer_id === c.id
      );
      const defaultAddress = addresses.find((a) => a.is_default) || addresses[0] || null;
      const seller = c.assigned_seller_id
        ? db.users.find((u) => u.id === c.assigned_seller_id)
        : null;
      const orderCount = db.sales_orders.filter(
        (o) => o.organization_id === organization_id && o.customer_id === c.id
      ).length;

      return {
        ...c,
        default_address: defaultAddress,
        assigned_seller_name: seller?.nome || null,
        total_orders: orderCount,
      };
    });
  }

  static getCustomerById(organization_id: string, id: string) {
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.organization_id === organization_id && c.id === id);
    if (!customer) return null;

    const addresses = db.customer_addresses.filter(
      (a) => a.organization_id === organization_id && a.customer_id === id
    );
    const seller = customer.assigned_seller_id
      ? db.users.find((u) => u.id === customer.assigned_seller_id)
      : null;

    const recentOrders = db.sales_orders
      .filter((o) => o.organization_id === organization_id && o.customer_id === id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 10);

    return {
      ...customer,
      addresses,
      assigned_seller: seller ? { id: seller.id, nome: seller.nome, email: seller.email } : null,
      recent_orders: recentOrders,
    };
  }

  static createCustomer(
    organization_id: string,
    data: {
      name: string;
      trade_name?: string;
      document_type: 'CPF' | 'CNPJ';
      document: string;
      state_registration?: string;
      email: string;
      phone: string;
      mobile?: string;
      status?: CustomerStatus;
      credit_limit?: number;
      payment_terms?: string;
      assigned_seller_id?: string;
      notes?: string;
      initial_address?: {
        type?: 'PRINCIPAL' | 'ENTREGA' | 'COBRANCA' | 'OUTRO';
        recipient_name?: string;
        zip_code: string;
        street: string;
        number: string;
        complement?: string;
        neighborhood: string;
        city: string;
        state: string;
        reference?: string;
      };
    },
    author = { id: 'system', nome: 'Sistema' }
  ): Customer {
    const db = loadDatabase();

    if (!data.name || !data.name.trim()) {
      throw new Error('A Razão Social ou Nome do cliente é obrigatório');
    }
    if (!data.document || !data.document.trim()) {
      throw new Error('O CPF ou CNPJ do cliente é obrigatório');
    }

    const cleanDoc = data.document.replace(/\D/g, '');
    const duplicateDoc = db.customers.find(
      (c) => c.organization_id === organization_id && c.document.replace(/\D/g, '') === cleanDoc
    );
    if (duplicateDoc) {
      throw new Error(`Já existe um cliente cadastrado com este documento (${data.document})`);
    }

    const now = new Date().toISOString();
    const code = this.generateCustomerCode(organization_id);

    const newCustomer: Customer = {
      id: `cli-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id,
      code,
      name: data.name.trim(),
      trade_name: data.trade_name?.trim() || undefined,
      document_type: data.document_type || (cleanDoc.length === 11 ? 'CPF' : 'CNPJ'),
      document: data.document.trim(),
      state_registration: data.state_registration?.trim() || undefined,
      email: data.email?.trim() || '',
      phone: data.phone?.trim() || '',
      mobile: data.mobile?.trim() || undefined,
      status: data.status || 'ATIVO',
      credit_limit: Number(data.credit_limit) >= 0 ? Number(data.credit_limit) : undefined,
      payment_terms: data.payment_terms?.trim() || undefined,
      assigned_seller_id: data.assigned_seller_id || undefined,
      notes: data.notes?.trim() || undefined,
      created_at: now,
      updated_at: now,
    };

    db.customers.push(newCustomer);

    // Endereço inicial se informado
    if (data.initial_address && data.initial_address.street && data.initial_address.city) {
      const newAddress: CustomerAddress = {
        id: `cadd-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id,
        customer_id: newCustomer.id,
        type: data.initial_address.type || 'PRINCIPAL',
        is_default: true,
        recipient_name: data.initial_address.recipient_name?.trim() || newCustomer.name,
        zip_code: data.initial_address.zip_code?.trim() || '',
        street: data.initial_address.street.trim(),
        number: data.initial_address.number?.trim() || 'S/N',
        complement: data.initial_address.complement?.trim() || undefined,
        neighborhood: data.initial_address.neighborhood?.trim() || '',
        city: data.initial_address.city.trim(),
        state: (data.initial_address.state || '').trim().toUpperCase(),
        reference: data.initial_address.reference?.trim() || undefined,
        created_at: now,
        updated_at: now,
      };
      db.customer_addresses.push(newAddress);
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'CLIENTE',
      entidade_id: newCustomer.id,
      detalhes: `Cliente "${newCustomer.name}" (${newCustomer.code}) cadastrado`,
    });

    return newCustomer;
  }

  static updateCustomer(
    organization_id: string,
    id: string,
    data: Partial<Omit<Customer, 'id' | 'organization_id' | 'code' | 'created_at'>>,
    author = { id: 'system', nome: 'Sistema' }
  ): Customer {
    const db = loadDatabase();
    const index = db.customers.findIndex((c) => c.organization_id === organization_id && c.id === id);
    if (index === -1) throw new Error('Cliente não encontrado');

    const current = db.customers[index];

    if (data.document && data.document !== current.document) {
      const cleanDoc = data.document.replace(/\D/g, '');
      const duplicate = db.customers.find(
        (c) => c.organization_id === organization_id && c.id !== id && c.document.replace(/\D/g, '') === cleanDoc
      );
      if (duplicate) {
        throw new Error(`Já existe outro cliente cadastrado com este documento (${data.document})`);
      }
    }

    const updated: Customer = {
      ...current,
      ...data,
      name: data.name ? data.name.trim() : current.name,
      trade_name: data.trade_name !== undefined ? (data.trade_name ? data.trade_name.trim() : undefined) : current.trade_name,
      document: data.document ? data.document.trim() : current.document,
      email: data.email !== undefined ? data.email.trim() : current.email,
      phone: data.phone !== undefined ? data.phone.trim() : current.phone,
      credit_limit: data.credit_limit !== undefined ? (data.credit_limit !== null ? Number(data.credit_limit) : undefined) : current.credit_limit,
      updated_at: new Date().toISOString(),
    };

    db.customers[index] = updated;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'CLIENTE',
      entidade_id: id,
      detalhes: `Dados do cliente "${updated.name}" atualizados`,
    });

    return updated;
  }

  static deleteCustomer(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): void {
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.organization_id === organization_id && c.id === id);
    if (!customer) throw new Error('Cliente não encontrado');

    // Validação: se possui pedidos vinculados, apenas inativa
    const hasOrders = db.sales_orders.some((o) => o.organization_id === organization_id && o.customer_id === id);
    if (hasOrders) {
      customer.status = 'INATIVO';
      customer.updated_at = new Date().toISOString();
      saveDatabase();
      this.logAudit({
        organization_id,
        user_id: author.id,
        user_nome: author.nome,
        acao: 'INATIVACAO',
        entidade: 'CLIENTE',
        entidade_id: id,
        detalhes: `Cliente "${customer.name}" inativado devido a histórico de pedidos`,
      });
      return;
    }

    // Exclusão física se não tiver histórico
    db.customers = db.customers.filter((c) => !(c.organization_id === organization_id && c.id === id));
    db.customer_addresses = db.customer_addresses.filter((a) => !(a.organization_id === organization_id && a.customer_id === id));
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EXCLUSAO',
      entidade: 'CLIENTE',
      entidade_id: id,
      detalhes: `Cliente "${customer.name}" excluído`,
    });
  }

  // --------------------------------------------------------------------------
  // ENDEREÇOS DE CLIENTES (CUSTOMER ADDRESSES)
  // --------------------------------------------------------------------------
  static getCustomerAddresses(organization_id: string, customer_id: string): CustomerAddress[] {
    const db = loadDatabase();
    return db.customer_addresses.filter(
      (a) => a.organization_id === organization_id && a.customer_id === customer_id
    );
  }

  static createCustomerAddress(
    organization_id: string,
    customer_id: string,
    data: Omit<CustomerAddress, 'id' | 'organization_id' | 'customer_id' | 'created_at' | 'updated_at'>,
    author = { id: 'system', nome: 'Sistema' }
  ): CustomerAddress {
    const db = loadDatabase();
    const customer = db.customers.find((c) => c.organization_id === organization_id && c.id === customer_id);
    if (!customer) throw new Error('Cliente não encontrado');

    const existingAddresses = db.customer_addresses.filter(
      (a) => a.organization_id === organization_id && a.customer_id === customer_id
    );

    const isFirst = existingAddresses.length === 0;
    const shouldBeDefault = isFirst || data.is_default;

    if (shouldBeDefault) {
      for (const a of existingAddresses) {
        a.is_default = false;
      }
    }

    const now = new Date().toISOString();
    const newAddress: CustomerAddress = {
      ...data,
      id: `cadd-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id,
      customer_id,
      is_default: shouldBeDefault,
      street: data.street.trim(),
      number: data.number.trim(),
      city: data.city.trim(),
      state: data.state.trim().toUpperCase(),
      zip_code: data.zip_code.trim(),
      created_at: now,
      updated_at: now,
    };

    db.customer_addresses.push(newAddress);
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'ENDERECO_CLIENTE',
      entidade_id: newAddress.id,
      detalhes: `Endereço adicionado para cliente "${customer.name}" (${newAddress.street}, ${newAddress.number})`,
    });

    return newAddress;
  }

  static updateCustomerAddress(
    organization_id: string,
    id: string,
    data: Partial<Omit<CustomerAddress, 'id' | 'organization_id' | 'customer_id' | 'created_at'>>,
    author = { id: 'system', nome: 'Sistema' }
  ): CustomerAddress {
    const db = loadDatabase();
    const index = db.customer_addresses.findIndex((a) => a.organization_id === organization_id && a.id === id);
    if (index === -1) throw new Error('Endereço não encontrado');

    const current = db.customer_addresses[index];

    if (data.is_default) {
      const addresses = db.customer_addresses.filter(
        (a) => a.organization_id === organization_id && a.customer_id === current.customer_id
      );
      for (const a of addresses) {
        a.is_default = false;
      }
    }

    const updated: CustomerAddress = {
      ...current,
      ...data,
      street: data.street ? data.street.trim() : current.street,
      number: data.number ? data.number.trim() : current.number,
      city: data.city ? data.city.trim() : current.city,
      state: data.state ? data.state.trim().toUpperCase() : current.state,
      zip_code: data.zip_code ? data.zip_code.trim() : current.zip_code,
      updated_at: new Date().toISOString(),
    };

    db.customer_addresses[index] = updated;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'ENDERECO_CLIENTE',
      entidade_id: id,
      detalhes: `Endereço do cliente atualizado (${updated.street}, ${updated.number})`,
    });

    return updated;
  }

  static deleteCustomerAddress(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' }
  ): void {
    const db = loadDatabase();
    const index = db.customer_addresses.findIndex((a) => a.organization_id === organization_id && a.id === id);
    if (index === -1) throw new Error('Endereço não encontrado');

    const address = db.customer_addresses[index];
    const customerAddresses = db.customer_addresses.filter(
      (a) => a.organization_id === organization_id && a.customer_id === address.customer_id
    );

    if (customerAddresses.length <= 1) {
      throw new Error('Não é permitido excluir o único endereço do cliente');
    }

    const wasDefault = address.is_default;
    db.customer_addresses.splice(index, 1);

    if (wasDefault) {
      const remaining = db.customer_addresses.find(
        (a) => a.organization_id === organization_id && a.customer_id === address.customer_id
      );
      if (remaining) remaining.is_default = true;
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EXCLUSAO',
      entidade: 'ENDERECO_CLIENTE',
      entidade_id: id,
      detalhes: `Endereço removido`,
    });
  }

  // --------------------------------------------------------------------------
  // VENDEDORES E PERFIS COMERCIAIS
  // --------------------------------------------------------------------------
  static getSellers(organization_id: string) {
    const db = loadDatabase();
    // Vendedores são usuários da organização com perfil VENDEDOR, GESTOR ou ADMIN
    const users = db.users.filter((u) => u.organization_id === organization_id);

    return users.map((u) => {
      const profile = db.user_sales_profiles.find(
        (p) => p.organization_id === organization_id && p.user_id === u.id
      );
      return {
        id: u.id,
        nome: u.nome,
        email: u.email,
        cargo: u.cargo,
        perfil: u.perfil,
        status: u.status,
        sales_profile: profile || {
          commission_rate: 0,
          max_discount_rate: 10,
          status: 'ATIVO',
        },
      };
    });
  }

  static getUserSalesProfile(organization_id: string, user_id: string): UserSalesProfile | null {
    const db = loadDatabase();
    return (
      db.user_sales_profiles.find((p) => p.organization_id === organization_id && p.user_id === user_id) || null
    );
  }

  static saveUserSalesProfile(
    organization_id: string,
    user_id: string,
    data: { commission_rate?: number; max_discount_rate?: number; status?: 'ATIVO' | 'INATIVO' },
    author = { id: 'system', nome: 'Sistema' }
  ): UserSalesProfile {
    const db = loadDatabase();
    const user = db.users.find((u) => u.organization_id === organization_id && u.id === user_id);
    if (!user) throw new Error('Usuário não encontrado');

    const index = db.user_sales_profiles.findIndex(
      (p) => p.organization_id === organization_id && p.user_id === user_id
    );

    const now = new Date().toISOString();
    let profile: UserSalesProfile;

    if (index >= 0) {
      profile = {
        ...db.user_sales_profiles[index],
        commission_rate: data.commission_rate !== undefined ? Number(data.commission_rate) : db.user_sales_profiles[index].commission_rate,
        max_discount_rate: data.max_discount_rate !== undefined ? Number(data.max_discount_rate) : db.user_sales_profiles[index].max_discount_rate,
        status: data.status || db.user_sales_profiles[index].status,
        updated_at: now,
      };
      db.user_sales_profiles[index] = profile;
    } else {
      profile = {
        id: `usp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id,
        user_id,
        commission_rate: Number(data.commission_rate) || 0,
        max_discount_rate: Number(data.max_discount_rate) || 10,
        status: data.status || 'ATIVO',
        created_at: now,
        updated_at: now,
      };
      db.user_sales_profiles.push(profile);
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CONFIGURACAO',
      entidade: 'VENDEDOR',
      entidade_id: user_id,
      detalhes: `Perfil comercial do vendedor "${user.nome}" configurado (Comissão: ${profile.commission_rate}%, Desconto Máx: ${profile.max_discount_rate}%)`,
    });

    return profile;
  }

  // --------------------------------------------------------------------------
  // PEDIDOS DE VENDA (SALES ORDERS)
  // --------------------------------------------------------------------------
  static getSalesOrders(
    organization_id: string,
    filters?: {
      search?: string;
      status?: SalesOrderStatus | 'all';
      customer_id?: string;
      seller_id?: string;
      warehouse_id?: string;
      start_date?: string;
      end_date?: string;
    }
  ) {
    const db = loadDatabase();
    let orders = db.sales_orders.filter((o) => o.organization_id === organization_id);

    if (filters?.status && filters.status !== 'all') {
      orders = orders.filter((o) => o.status === filters.status);
    }

    if (filters?.customer_id && filters.customer_id !== 'all') {
      orders = orders.filter((o) => o.customer_id === filters.customer_id);
    }

    if (filters?.seller_id && filters.seller_id !== 'all') {
      orders = orders.filter((o) => o.seller_id === filters.seller_id);
    }

    if (filters?.warehouse_id && filters.warehouse_id !== 'all') {
      orders = orders.filter((o) => o.warehouse_id === filters.warehouse_id);
    }

    if (filters?.start_date) {
      orders = orders.filter((o) => o.order_date >= filters.start_date!);
    }

    if (filters?.end_date) {
      orders = orders.filter((o) => o.order_date <= filters.end_date!);
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      orders = orders.filter((o) => {
        const cust = db.customers.find((c) => c.id === o.customer_id && c.organization_id === organization_id);
        const seller = db.users.find((u) => u.id === o.seller_id);
        return (
          o.order_number.toLowerCase().includes(q) ||
          (cust && cust.name.toLowerCase().includes(q)) ||
          (seller && seller.nome.toLowerCase().includes(q))
        );
      });
    }

    // Ordenação mais recentes primeiro
    orders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return orders.map((o) => {
      const cust = db.customers.find((c) => c.id === o.customer_id && c.organization_id === organization_id);
      const seller = db.users.find((u) => u.id === o.seller_id);
      const wh = db.warehouses.find((w) => w.id === o.warehouse_id && w.organization_id === organization_id);
      const items = db.sales_order_items.filter((i) => i.sales_order_id === o.id);
      const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);

      return {
        ...o,
        customer_name: cust?.name || 'Cliente Removido',
        customer_document: cust?.document || '---',
        seller_name: seller?.nome || 'Vendedor Desconhecido',
        warehouse_name: wh?.nome || 'Depósito Desconhecido',
        items_count: items.length,
        total_units: totalUnits,
      };
    });
  }

  static getSalesOrderById(organization_id: string, id: string) {
    const db = loadDatabase();
    const order = db.sales_orders.find((o) => o.organization_id === organization_id && o.id === id);
    if (!order) return null;

    const customer = db.customers.find((c) => c.id === order.customer_id && c.organization_id === organization_id);
    const seller = db.users.find((u) => u.id === order.seller_id);
    const warehouse = db.warehouses.find((w) => w.id === order.warehouse_id && w.organization_id === organization_id);
    const items = db.sales_order_items.filter((i) => i.sales_order_id === order.id);

    const itemsEnriched = items.map((i) => {
      const prod = db.products.find((p) => p.id === i.product_id && p.organization_id === organization_id);
      const reservations = db.sales_order_item_reservations.filter(
        (r) => r.sales_order_item_id === i.id
      );

      return {
        ...i,
        product_name: prod?.nome || 'Produto Desconhecido',
        product_sku: prod?.sku || '---',
        product_unit: prod?.unidade || 'UN',
        reservations: reservations.map((r) => {
          const loc = db.warehouse_locations.find((l) => l.id === r.location_id && l.organization_id === organization_id);
          return {
            ...r,
            location_codigo: loc?.codigo || '---',
            location_nome: loc?.nome || '---',
          };
        }),
      };
    });

    const statusHistory = db.sales_order_status_history
      .filter((h) => h.sales_order_id === order.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return {
      ...order,
      customer: customer ? { id: customer.id, name: customer.name, document: customer.document, email: customer.email, phone: customer.phone, status: customer.status } : null,
      seller: seller ? { id: seller.id, nome: seller.nome, email: seller.email } : null,
      warehouse: warehouse ? { id: warehouse.id, nome: warehouse.nome, codigo: warehouse.codigo } : null,
      items: itemsEnriched,
      status_history: statusHistory,
    };
  }

  static createSalesOrder(
    organization_id: string,
    data: {
      customer_id: string;
      seller_id: string;
      warehouse_id: string;
      delivery_address_id?: string;
      order_date?: string;
      expected_delivery_date?: string;
      discount?: number;
      freight?: number;
      payment_method?: string;
      payment_terms?: string;
      notes?: string;
      status?: 'RASCUNHO' | 'AGUARDANDO_APROVACAO';
      priority?: OrderPriority;
      items: Array<{
        product_id: string;
        quantity: number;
        unit_price?: number;
        discount?: number;
        notes?: string;
      }>;
    },
    author = { id: 'system', nome: 'Sistema' }
  ): SalesOrder {
    const db = loadDatabase();

    // 1. Validações cadastrais
    const customer = db.customers.find((c) => c.organization_id === organization_id && c.id === data.customer_id);
    if (!customer) throw new Error('Cliente não encontrado');
    if (customer.status === 'INATIVO') throw new Error('Cliente inativo não pode realizar pedidos');
    if (customer.status === 'BLOQUEADO') throw new Error('Cliente está BLOQUEADO para novas compras');

    const seller = db.users.find((u) => u.organization_id === organization_id && u.id === data.seller_id);
    if (!seller) throw new Error('Vendedor não encontrado');

    const warehouse = db.warehouses.find((w) => w.organization_id === organization_id && w.id === data.warehouse_id);
    if (!warehouse) throw new Error('Depósito não encontrado');
    if (warehouse.status !== 'ATIVO') throw new Error('Depósito selecionado está inativo');

    if (!data.items || data.items.length === 0) {
      throw new Error('O pedido de venda deve conter pelo menos 1 item');
    }

    // Snapshot do endereço de entrega
    let addressSnapshot: CustomerAddress | undefined = undefined;
    if (data.delivery_address_id) {
      const addr = db.customer_addresses.find(
        (a) => a.organization_id === organization_id && a.id === data.delivery_address_id
      );
      if (addr) addressSnapshot = { ...addr };
    }
    if (!addressSnapshot) {
      const defaultAddr = db.customer_addresses.find(
        (a) => a.organization_id === organization_id && a.customer_id === customer.id && a.is_default
      ) || db.customer_addresses.find(
        (a) => a.organization_id === organization_id && a.customer_id === customer.id
      );
      if (defaultAddr) addressSnapshot = { ...defaultAddr };
    }

    const orderNumber = this.generateSalesOrderNumber(organization_id);
    const orderId = `so-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    let calculatedSubtotal = 0;
    const orderItems: SalesOrderItem[] = [];

    // 2. Validação e cálculo estrito dos itens no backend
    for (const item of data.items) {
      if (!item.product_id) throw new Error('Item sem identificador de produto');
      const qty = Number(item.quantity);
      if (isNaN(qty) || qty <= 0) {
        throw new Error('A quantidade de cada item deve ser maior que zero');
      }

      const product = db.products.find((p) => p.organization_id === organization_id && p.id === item.product_id);
      if (!product) throw new Error(`Produto não encontrado (ID: ${item.product_id})`);
      if (product.status !== 'ATIVO') throw new Error(`O produto "${product.nome}" está inativo`);

      const unitPrice = item.unit_price !== undefined ? Number(item.unit_price) : product.preco_venda;
      if (isNaN(unitPrice) || unitPrice < 0) {
        throw new Error(`Preço unitário inválido para o produto "${product.nome}"`);
      }

      // Validação de preço mínimo de tabela
      if (product.preco_minimo && unitPrice < product.preco_minimo) {
        throw new Error(
          `O preço de venda para "${product.nome}" (R$ ${unitPrice.toFixed(2)}) não pode ser inferior ao preço mínimo de tabela (R$ ${product.preco_minimo.toFixed(2)})`
        );
      }

      const itemDiscount = Number(item.discount) || 0;
      if (itemDiscount < 0) throw new Error('Desconto do item não pode ser negativo');

      const grossSubtotal = qty * unitPrice;
      if (itemDiscount > grossSubtotal) {
        throw new Error(`O desconto do item "${product.nome}" não pode ser maior que o valor bruto`);
      }

      const itemSubtotal = grossSubtotal - itemDiscount;
      calculatedSubtotal += itemSubtotal;

      orderItems.push({
        id: `soi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sales_order_id: orderId,
        organization_id,
        product_id: product.id,
        quantity: qty,
        unit_price: unitPrice,
        discount: itemDiscount,
        subtotal: itemSubtotal,
        reserved_quantity: 0,
        notes: item.notes?.trim() || undefined,
      });
    }

    const orderDiscount = Number(data.discount) || 0;
    const freight = Number(data.freight) || 0;

    if (orderDiscount > calculatedSubtotal) {
      throw new Error('O desconto geral não pode ser maior que o subtotal do pedido');
    }

    const total = calculatedSubtotal - orderDiscount + freight;

    const initialStatus: SalesOrderStatus = data.status || 'RASCUNHO';

    const newOrder: SalesOrder = {
      id: orderId,
      organization_id,
      order_number: orderNumber,
      customer_id: customer.id,
      seller_id: seller.id,
      warehouse_id: warehouse.id,
      delivery_address_id: data.delivery_address_id || addressSnapshot?.id || undefined,
      delivery_address_snapshot: addressSnapshot,
      status: initialStatus,
      priority: data.priority || 'NORMAL',
      order_date: data.order_date || now.split('T')[0],
      expected_delivery_date: data.expected_delivery_date || undefined,
      subtotal: calculatedSubtotal,
      discount: orderDiscount,
      freight,
      total,
      payment_method: data.payment_method?.trim() || undefined,
      payment_terms: data.payment_terms?.trim() || undefined,
      notes: data.notes?.trim() || undefined,
      created_by: author.id,
      created_at: now,
      updated_at: now,
    };

    db.sales_orders.push(newOrder);
    db.sales_order_items.push(...orderItems);

    // Registro no histórico de status
    const statusHistory: SalesOrderStatusHistory = {
      id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sales_order_id: orderId,
      organization_id,
      new_status: initialStatus,
      user_id: author.id,
      user_name: author.nome,
      notes: 'Pedido criado',
      created_at: now,
    };
    db.sales_order_status_history.push(statusHistory);

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'VENDA',
      entidade_id: orderId,
      detalhes: `Pedido de Venda ${newOrder.order_number} criado para o cliente "${customer.name}" no valor de R$ ${total.toFixed(2)}`,
    });

    return newOrder;
  }

  static updateSalesOrder(
    organization_id: string,
    id: string,
    data: {
      customer_id?: string;
      seller_id?: string;
      warehouse_id?: string;
      delivery_address_id?: string;
      expected_delivery_date?: string;
      discount?: number;
      freight?: number;
      payment_method?: string;
      payment_terms?: string;
      notes?: string;
      items?: Array<{
        product_id: string;
        quantity: number;
        unit_price?: number;
        discount?: number;
        notes?: string;
      }>;
    },
    author = { id: 'system', nome: 'Sistema' }
  ): SalesOrder {
    const db = loadDatabase();
    const orderIndex = db.sales_orders.findIndex((o) => o.organization_id === organization_id && o.id === id);
    if (orderIndex === -1) throw new Error('Pedido de venda não encontrado');

    const currentOrder = db.sales_orders[orderIndex];

    // Só é permitido editar livremente pedidos em RASCUNHO ou AGUARDANDO_APROVACAO
    if (currentOrder.status !== 'RASCUNHO' && currentOrder.status !== 'AGUARDANDO_APROVACAO') {
      throw new Error(`Pedidos com status "${currentOrder.status}" não podem ser editados diretamente.`);
    }

    const now = new Date().toISOString();

    // Atualização de cliente
    if (data.customer_id && data.customer_id !== currentOrder.customer_id) {
      const cust = db.customers.find((c) => c.organization_id === organization_id && c.id === data.customer_id);
      if (!cust) throw new Error('Cliente informado não encontrado');
      if (cust.status === 'BLOQUEADO') throw new Error('Cliente está bloqueado');
      currentOrder.customer_id = cust.id;
    }

    // Atualização de depósito
    if (data.warehouse_id && data.warehouse_id !== currentOrder.warehouse_id) {
      const wh = db.warehouses.find((w) => w.organization_id === organization_id && w.id === data.warehouse_id);
      if (!wh || wh.status !== 'ATIVO') throw new Error('Depósito inválido ou inativo');
      currentOrder.warehouse_id = wh.id;
    }

    // Atualização de itens se fornecidos
    if (data.items && data.items.length > 0) {
      db.sales_order_items = db.sales_order_items.filter((i) => i.sales_order_id !== id);

      let calculatedSubtotal = 0;
      const newItems: SalesOrderItem[] = [];

      for (const item of data.items) {
        const qty = Number(item.quantity);
        if (isNaN(qty) || qty <= 0) throw new Error('Quantidade inválida para o item');

        const product = db.products.find((p) => p.organization_id === organization_id && p.id === item.product_id);
        if (!product) throw new Error(`Produto não encontrado (ID: ${item.product_id})`);

        const unitPrice = item.unit_price !== undefined ? Number(item.unit_price) : product.preco_venda;
        if (product.preco_minimo && unitPrice < product.preco_minimo) {
          throw new Error(`O preço de venda para "${product.nome}" é inferior ao preço mínimo de tabela`);
        }

        const itemDiscount = Number(item.discount) || 0;
        const itemSubtotal = qty * unitPrice - itemDiscount;
        calculatedSubtotal += itemSubtotal;

        newItems.push({
          id: `soi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          sales_order_id: id,
          organization_id,
          product_id: product.id,
          quantity: qty,
          unit_price: unitPrice,
          discount: itemDiscount,
          subtotal: itemSubtotal,
          reserved_quantity: 0,
          notes: item.notes?.trim() || undefined,
        });
      }

      db.sales_order_items.push(...newItems);
      currentOrder.subtotal = calculatedSubtotal;
    }

    if (data.discount !== undefined) currentOrder.discount = Number(data.discount) || 0;
    if (data.freight !== undefined) currentOrder.freight = Number(data.freight) || 0;
    if (data.seller_id) currentOrder.seller_id = data.seller_id;
    if (data.delivery_address_id) currentOrder.delivery_address_id = data.delivery_address_id;
    if (data.expected_delivery_date !== undefined) currentOrder.expected_delivery_date = data.expected_delivery_date;
    if (data.payment_method !== undefined) currentOrder.payment_method = data.payment_method;
    if (data.payment_terms !== undefined) currentOrder.payment_terms = data.payment_terms;
    if (data.notes !== undefined) currentOrder.notes = data.notes;

    currentOrder.total = currentOrder.subtotal - currentOrder.discount + currentOrder.freight;
    currentOrder.updated_at = now;

    db.sales_orders[orderIndex] = currentOrder;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'VENDA',
      entidade_id: id,
      detalhes: `Pedido ${currentOrder.order_number} atualizado`,
    });

    return currentOrder;
  }

  // --------------------------------------------------------------------------
  // APROVAÇÃO E RESERVA ATÔMICA DE ESTOQUE (CORE BUSINESS RULE)
  // --------------------------------------------------------------------------
  static approveSalesOrder(
    organization_id: string,
    id: string,
    author = { id: 'system', nome: 'Sistema' },
    idempotency_key?: string
  ): SalesOrder {
    const db = loadDatabase();
    const orderIndex = db.sales_orders.findIndex((o) => o.organization_id === organization_id && o.id === id);
    if (orderIndex === -1) throw new Error('Pedido de venda não encontrado');

    const order = db.sales_orders[orderIndex];

    // Idempotência e prevenção de cliques duplos
    if (order.status === 'AGUARDANDO_SEPARACAO') {
      return order; // Já aprovado e reservado, retorna com sucesso
    }

    if (order.status !== 'RASCUNHO' && order.status !== 'AGUARDANDO_APROVACAO') {
      throw new Error(`Não é possível aprovar um pedido com status "${order.status}".`);
    }

    // 1. Validação do cliente
    const customer = db.customers.find((c) => c.organization_id === organization_id && c.id === order.customer_id);
    if (!customer) throw new Error('Cliente associado ao pedido não encontrado');
    if (customer.status === 'INATIVO') throw new Error('Cliente está inativo no sistema');
    if (customer.status === 'BLOQUEADO') throw new Error('Cliente está com bloqueio comercial');

    const items = db.sales_order_items.filter((i) => i.sales_order_id === order.id);
    if (items.length === 0) throw new Error('O pedido não possui itens cadastrados');

    // 2. VERIFICAÇÃO PRÉVIA DE DISPONIBILIDADE REAL DE ESTOQUE
    // Em conformidade com ADR-003 e Requisitos da Fase 4: Não permite venda sem estoque disponível
    for (const item of items) {
      const prod = db.products.find((p) => p.organization_id === organization_id && p.id === item.product_id);
      const prodNome = prod?.nome || 'Produto';
      const prodSku = prod?.sku || '---';

      // Soma de available_quantity em todas as localizações do depósito selecionado
      const availableInWarehouse = db.stock_balances
        .filter(
          (b) =>
            b.organization_id === organization_id &&
            b.warehouse_id === order.warehouse_id &&
            b.product_id === item.product_id
        )
        .reduce((sum, b) => sum + (b.available_quantity || 0), 0);

      if (availableInWarehouse < item.quantity) {
        throw new Error(
          `Estoque insuficiente para o produto "${prodNome}" (SKU: ${prodSku}) no depósito selecionado. ` +
          `Solicitado: ${item.quantity}, Disponível: ${availableInWarehouse}. ` +
          `A aprovação foi cancelada.`
        );
      }
    }

    const now = new Date().toISOString();
    const newReservations: SalesOrderItemReservation[] = [];

    // 3. EXECUÇÃO DA RESERVA ATÔMICA (reserved_quantity += Q, available_quantity -= Q)
    // Regra Absoluta: Saldo físico (quantity) NÃO É ALTERADO nesta fase.
    for (const item of items) {
      let needed = item.quantity;

      // Localizações com saldo disponível neste armazém
      const balances = db.stock_balances.filter(
        (b) =>
          b.organization_id === organization_id &&
          b.warehouse_id === order.warehouse_id &&
          b.product_id === item.product_id &&
          b.available_quantity > 0
      );

      for (const bal of balances) {
        if (needed <= 0) break;
        const alloc = Math.min(bal.available_quantity, needed);

        bal.reserved_quantity = (bal.reserved_quantity || 0) + alloc;
        bal.available_quantity = Math.max(0, bal.quantity - bal.reserved_quantity);
        bal.updated_at = now;

        const resId = `res-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        newReservations.push({
          id: resId,
          sales_order_id: order.id,
          sales_order_item_id: item.id,
          balance_id: bal.id,
          warehouse_id: bal.warehouse_id,
          location_id: bal.location_id,
          product_id: item.product_id,
          quantity: alloc,
        });

        needed -= alloc;
      }

      item.reserved_quantity = item.quantity;
    }

    db.sales_order_item_reservations.push(...newReservations);

    // 4. CRIAÇÃO AUTOMÁTICA DA TAREFA DE SEPARAÇÃO (FASE 5)
    // Conecta imediatamente o fluxo comercial (Fase 4) à operação de armazém (Fase 5)
    const pickingTaskId = `pick-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const pickingTask: PickingTask = {
      id: pickingTaskId,
      organization_id,
      sales_order_id: order.id,
      priority: order.priority || 'NORMAL',
      status: 'AGUARDANDO',
      created_at: now,
      updated_at: now,
    };

    const pickingItems: PickingTaskItem[] = newReservations.map((res) => ({
      id: `pitem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      picking_task_id: pickingTaskId,
      sales_order_item_id: res.sales_order_item_id,
      product_id: res.product_id,
      warehouse_location_id: res.location_id,
      requested_quantity: res.quantity,
      picked_quantity: 0,
      status: 'PENDENTE' as const,
    }));

    db.picking_tasks.push(pickingTask);
    db.picking_task_items.push(...pickingItems);

    // 5. ATUALIZAÇÃO DO STATUS DO PEDIDO PARA AGUARDANDO_SEPARACAO
    const prevStatus = order.status;
    order.status = 'AGUARDANDO_SEPARACAO';
    order.approved_by = author.id;
    order.approved_at = now;
    if (idempotency_key) order.idempotency_key = idempotency_key;
    order.updated_at = now;

    // Histórico de status
    db.sales_order_status_history.push({
      id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sales_order_id: order.id,
      organization_id,
      previous_status: prevStatus,
      new_status: 'AGUARDANDO_SEPARACAO',
      user_id: author.id,
      user_name: author.nome,
      notes: `Pedido aprovado, estoque reservado e tarefa de separação ${pickingTaskId} gerada com sucesso`,
      created_at: now,
    });

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'APROVACAO',
      entidade: 'VENDA',
      entidade_id: order.id,
      detalhes: `Pedido ${order.order_number} aprovado. Estoque reservado e tarefa de separação criada.`,
    });

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'SEPARACAO',
      entidade_id: pickingTaskId,
      detalhes: `Tarefa de separação gerada com ${pickingItems.length} itens para o pedido ${order.order_number}`,
    });

    // Integração Financeira (Fase 7): Geração de Contas a Receber e Comissões
    try {
      FinancialService.generateReceivablesFromSalesOrder(organization_id, order.id, author.id);
      FinancialService.calculateOrderCommission(organization_id, order.id, author.id);
    } catch (finErr) {
      console.error('Erro na integração financeira do pedido:', finErr);
    }

    return order;
  }

  // --------------------------------------------------------------------------
  // CANCELAMENTO E LIBERAÇÃO ATÔMICA DE RESERVA
  // --------------------------------------------------------------------------
  static cancelSalesOrder(
    organization_id: string,
    id: string,
    cancel_reason: string,
    author = { id: 'system', nome: 'Sistema' }
  ): SalesOrder {
    const db = loadDatabase();
    const orderIndex = db.sales_orders.findIndex((o) => o.organization_id === organization_id && o.id === id);
    if (orderIndex === -1) throw new Error('Pedido de venda não encontrado');

    const order = db.sales_orders[orderIndex];

    if (order.status === 'CANCELADO') {
      return order; // Já cancelado, idempotente
    }

    if (order.status === 'EXPEDIDO' || order.status === 'FINALIZADO') {
      throw new Error(`Não é possível cancelar um pedido já ${order.status}`);
    }

    const now = new Date().toISOString();
    const prevStatus = order.status;

    // ESTORNO DAS RESERVAS SE O PEDIDO ESTIVER COM ESTOQUE RESERVADO
    const reservations = db.sales_order_item_reservations.filter(
      (r) => r.sales_order_id === order.id
    );

    if (reservations.length > 0) {
      for (const res of reservations) {
        const bal = db.stock_balances.find((b) => b.id === res.balance_id && b.organization_id === organization_id);
        if (bal) {
          bal.reserved_quantity = Math.max(0, (bal.reserved_quantity || 0) - res.quantity);
          bal.available_quantity = Math.max(0, bal.quantity - bal.reserved_quantity);
          bal.updated_at = now;
        }
      }

      // Remove reservas ativas do pedido
      db.sales_order_item_reservations = db.sales_order_item_reservations.filter(
        (r) => r.sales_order_id !== order.id
      );

      // Zera reserved_quantity nos itens
      const items = db.sales_order_items.filter((i) => i.sales_order_id === order.id);
      for (const item of items) {
        item.reserved_quantity = 0;
      }

      this.logAudit({
        organization_id,
        user_id: author.id,
        user_nome: author.nome,
        acao: 'ESTORNO',
        entidade: 'RESERVA',
        entidade_id: order.id,
        detalhes: `Estorno de reservas concluído devido ao cancelamento do pedido ${order.order_number}`,
      });
    }

    // Cancelar tarefas operacionais associadas (Fase 5)
    const pickingTask = db.picking_tasks.find((t) => t.sales_order_id === order.id && t.status !== 'CANCELADA');
    if (pickingTask) {
      pickingTask.status = 'CANCELADA';
      pickingTask.notes = (pickingTask.notes ? pickingTask.notes + ' | ' : '') + `Pedido cancelado: ${cancel_reason}`;
      pickingTask.updated_at = now;
    }

    const checkingTask = db.checking_tasks.find((t) => t.sales_order_id === order.id && t.status !== 'CANCELADA');
    if (checkingTask) {
      checkingTask.status = 'CANCELADA';
      checkingTask.notes = (checkingTask.notes ? checkingTask.notes + ' | ' : '') + `Pedido cancelado: ${cancel_reason}`;
      checkingTask.updated_at = now;
    }

    const shipment = db.shipments.find((s) => s.sales_order_id === order.id && s.status !== 'CANCELADO');
    if (shipment) {
      shipment.status = 'CANCELADO';
      shipment.notes = (shipment.notes ? shipment.notes + ' | ' : '') + `Pedido cancelado: ${cancel_reason}`;
      shipment.updated_at = now;
    }

    order.status = 'CANCELADO';
    order.cancelled_by = author.id;
    order.cancelled_at = now;
    order.cancel_reason = cancel_reason?.trim() || 'Cancelado pelo usuário';
    order.updated_at = now;

    db.sales_order_status_history.push({
      id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sales_order_id: order.id,
      organization_id,
      previous_status: prevStatus,
      new_status: 'CANCELADO',
      user_id: author.id,
      user_name: author.nome,
      notes: `Pedido cancelado. Motivo: ${order.cancel_reason}`,
      created_at: now,
    });

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CANCELAMENTO',
      entidade: 'VENDA',
      entidade_id: order.id,
      detalhes: `Pedido ${order.order_number} cancelado. Motivo: ${order.cancel_reason}`,
    });

    // Integração Financeira (Fase 7): Cancelamento de contas a receber e comissões associadas
    try {
      const receivables = db.accounts_receivable.filter(
        (r) => r.organization_id === organization_id && r.sales_order_id === order.id && r.status !== 'CANCELADA'
      );
      for (const r of receivables) {
        if (r.received_amount === 0) {
          r.status = 'CANCELADA';
          r.notes = (r.notes ? r.notes + ' | ' : '') + 'Cancelado automaticamente com o pedido de venda';
          r.updated_at = now;
        }
      }
      FinancialService.cancelOrderCommissions(organization_id, order.id, author.id);
      saveDatabase();
    } catch (finErr) {
      console.error('Erro ao cancelar financeiro do pedido:', finErr);
    }

    return order;
  }

  // --------------------------------------------------------------------------
  // DASHBOARD COMERCIAL (DADOS 100% REAIS)
  // --------------------------------------------------------------------------
  static getSalesDashboard(organization_id: string) {
    const db = loadDatabase();
    const orders = db.sales_orders.filter((o) => o.organization_id === organization_id);
    const customers = db.customers.filter((c) => c.organization_id === organization_id);

    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonthStr = todayStr.substring(0, 7); // 'YYYY-MM'

    const pedidosHoje = orders.filter((o) => o.created_at.startsWith(todayStr)).length;
    const pedidosMes = orders.filter((o) => o.created_at.startsWith(currentMonthStr)).length;

    const rascunhos = orders.filter((o) => o.status === 'RASCUNHO').length;
    const aguardandoAprovacao = orders.filter((o) => o.status === 'AGUARDANDO_APROVACAO').length;
    const aguardandoSeparacao = orders.filter((o) => o.status === 'AGUARDANDO_SEPARACAO').length;
    const pedidosCancelados = orders.filter((o) => o.status === 'CANCELADO').length;

    const pedidosAprovadosOuFinalizados = orders.filter(
      (o) => o.status === 'AGUARDANDO_SEPARACAO' || o.status === 'EM_SEPARACAO' || o.status === 'FINALIZADO'
    );

    const valorTotalAprovado = pedidosAprovadosOuFinalizados.reduce((sum, o) => sum + o.total, 0);
    const ticketMedio = pedidosAprovadosOuFinalizados.length > 0 ? valorTotalAprovado / pedidosAprovadosOuFinalizados.length : 0;

    const clientesAtivos = customers.filter((c) => c.status === 'ATIVO').length;

    // Top 5 produtos mais vendidos
    const productQuantities: Record<string, { qty: number; value: number }> = {};
    for (const ord of pedidosAprovadosOuFinalizados) {
      const items = db.sales_order_items.filter((i) => i.sales_order_id === ord.id);
      for (const item of items) {
        if (!productQuantities[item.product_id]) {
          productQuantities[item.product_id] = { qty: 0, value: 0 };
        }
        productQuantities[item.product_id].qty += item.quantity;
        productQuantities[item.product_id].value += item.subtotal;
      }
    }

    const produtosMaisVendidos = Object.entries(productQuantities)
      .map(([prodId, data]) => {
        const p = db.products.find((prod) => prod.id === prodId && prod.organization_id === organization_id);
        return {
          product_id: prodId,
          nome: p?.nome || 'Produto',
          sku: p?.sku || '---',
          unidade: p?.unidade || 'UN',
          quantidade_vendida: data.qty,
          valor_total: data.value,
        };
      })
      .sort((a, b) => b.quantidade_vendida - a.quantidade_vendida)
      .slice(0, 5);

    const ultimosPedidos = orders
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 6)
      .map((o) => {
        const cust = db.customers.find((c) => c.id === o.customer_id && c.organization_id === organization_id);
        const seller = db.users.find((u) => u.id === o.seller_id);
        return {
          id: o.id,
          order_number: o.order_number,
          customer_name: cust?.name || 'Cliente',
          seller_name: seller?.nome || 'Vendedor',
          status: o.status,
          total: o.total,
          order_date: o.order_date,
        };
      });

    return {
      pedidosHoje,
      pedidosMes,
      rascunhos,
      aguardandoAprovacao,
      aguardandoSeparacao,
      pedidosCancelados,
      valorTotalAprovado,
      ticketMedio,
      clientesAtivos,
      produtosMaisVendidos,
      ultimosPedidos,
    };
  }

  // --------------------------------------------------------------------------
  // RELATÓRIOS COMERCIAIS ANALÍTICOS
  // --------------------------------------------------------------------------
  static getSalesReport(
    organization_id: string,
    filters?: {
      start_date?: string;
      end_date?: string;
      status?: string;
      seller_id?: string;
      customer_id?: string;
    }
  ) {
    const db = loadDatabase();
    let orders = db.sales_orders.filter((o) => o.organization_id === organization_id);

    if (filters?.status && filters.status !== 'all') {
      orders = orders.filter((o) => o.status === filters.status);
    }
    if (filters?.seller_id && filters.seller_id !== 'all') {
      orders = orders.filter((o) => o.seller_id === filters.seller_id);
    }
    if (filters?.customer_id && filters.customer_id !== 'all') {
      orders = orders.filter((o) => o.customer_id === filters.customer_id);
    }
    if (filters?.start_date) {
      orders = orders.filter((o) => o.order_date >= filters.start_date!);
    }
    if (filters?.end_date) {
      orders = orders.filter((o) => o.order_date <= filters.end_date!);
    }

    orders.sort((a, b) => new Date(b.order_date).getTime() - new Date(a.order_date).getTime());

    return orders.map((o) => {
      const cust = db.customers.find((c) => c.id === o.customer_id && c.organization_id === organization_id);
      const seller = db.users.find((u) => u.id === o.seller_id);
      const items = db.sales_order_items.filter((i) => i.sales_order_id === o.id);
      const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);

      return {
        id: o.id,
        order_number: o.order_number,
        order_date: o.order_date,
        customer_name: cust?.name || '---',
        customer_document: cust?.document || '---',
        seller_name: seller?.nome || '---',
        status: o.status,
        subtotal: o.subtotal,
        discount: o.discount,
        freight: o.freight,
        total: o.total,
        total_items: items.length,
        total_units: totalUnits,
        approved_at: o.approved_at || null,
      };
    });
  }

  // ==========================================================================
  // FASE 5: OPERAÇÕES DE ARMAZÉM — SEPARAÇÃO, CONFERÊNCIA E EXPEDIÇÃO
  // ==========================================================================

  // --------------------------------------------------------------------------
  // GERADOR SEQUENCIAL DE NÚMERO DE EXPEDIÇÃO (EXP-000001)
  // --------------------------------------------------------------------------
  static generateShipmentNumber(organization_id: string): string {
    const db = loadDatabase();
    const orgShipments = db.shipments.filter((s) => s.organization_id === organization_id);
    const count = orgShipments.length + 1;
    return `EXP-${String(count).padStart(6, '0')}`;
  }

  // --------------------------------------------------------------------------
  // 1. MÓDULO DE SEPARAÇÃO (PICKING)
  // --------------------------------------------------------------------------
  static getPickingQueue(
    organization_id: string,
    filters?: {
      status?: string;
      priority?: string;
      search?: string;
    }
  ) {
    const db = loadDatabase();
    let tasks = db.picking_tasks.filter((t) => t.organization_id === organization_id);

    if (filters?.status && filters.status !== 'all') {
      tasks = tasks.filter((t) => t.status === filters.status);
    }
    if (filters?.priority && filters.priority !== 'all') {
      tasks = tasks.filter((t) => t.priority === filters.priority);
    }

    const priorityWeight: Record<string, number> = {
      URGENTE: 4,
      ALTA: 3,
      NORMAL: 2,
      BAIXA: 1,
    };

    tasks.sort((a, b) => {
      const weightA = priorityWeight[a.priority] || 2;
      const weightB = priorityWeight[b.priority] || 2;
      if (weightB !== weightA) return weightB - weightA;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });

    const result = tasks.map((t) => {
      const order = db.sales_orders.find((o) => o.id === t.sales_order_id && o.organization_id === organization_id);
      const customer = order ? db.customers.find((c) => c.id === order.customer_id && c.organization_id === organization_id) : null;
      const items = db.picking_task_items.filter((i) => i.picking_task_id === t.id);
      const assignedUser = t.assigned_to_user_id ? db.users.find((u) => u.id === t.assigned_to_user_id) : null;
      const totalUnits = items.reduce((sum, i) => sum + i.requested_quantity, 0);
      const pickedUnits = items.reduce((sum, i) => sum + i.picked_quantity, 0);
      const discrepancies = db.picking_discrepancies.filter((d) => d.picking_task_id === t.id);

      return {
        id: t.id,
        sales_order_id: t.sales_order_id,
        order_number: order?.order_number || '---',
        customer_name: customer?.name || '---',
        priority: t.priority,
        status: t.status,
        order_status: order?.status || '---',
        assigned_to_user_id: t.assigned_to_user_id || null,
        assigned_to_name: assignedUser?.nome || null,
        total_items: items.length,
        total_units: totalUnits,
        picked_units: pickedUnits,
        has_discrepancy: discrepancies.length > 0,
        discrepancy_count: discrepancies.length,
        started_at: t.started_at || null,
        completed_at: t.completed_at || null,
        created_at: t.created_at,
      };
    });

    if (filters?.search) {
      const s = filters.search.toLowerCase();
      return result.filter(
        (r) =>
          r.order_number.toLowerCase().includes(s) ||
          r.customer_name.toLowerCase().includes(s) ||
          (r.assigned_to_name && r.assigned_to_name.toLowerCase().includes(s))
      );
    }

    return result;
  }

  static getPickingTaskById(organization_id: string, taskId: string) {
    const db = loadDatabase();
    const task = db.picking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) return null;

    const order = db.sales_orders.find((o) => o.id === task.sales_order_id && o.organization_id === organization_id);
    const customer = order ? db.customers.find((c) => c.id === order.customer_id && c.organization_id === organization_id) : null;
    const warehouse = order ? db.warehouses.find((w) => w.id === order.warehouse_id && w.organization_id === organization_id) : null;
    const assignedUser = task.assigned_to_user_id ? db.users.find((u) => u.id === task.assigned_to_user_id) : null;

    const rawItems = db.picking_task_items.filter((i) => i.picking_task_id === task.id);
    const items = rawItems.map((item) => {
      const prod = db.products.find((p) => p.id === item.product_id && p.organization_id === organization_id);
      const loc = db.warehouse_locations.find((l) => l.id === item.warehouse_location_id && l.organization_id === organization_id);
      return {
        id: item.id,
        picking_task_id: item.picking_task_id,
        sales_order_item_id: item.sales_order_item_id,
        product_id: item.product_id,
        product_nome: prod?.nome || 'Produto não encontrado',
        product_sku: prod?.sku || '---',
        product_codigo_barras: prod?.codigo_barras || '',
        warehouse_location_id: item.warehouse_location_id,
        location_codigo: loc?.codigo || '---',
        location_descricao: loc ? `${loc.nome} (${loc.descricao || loc.tipo})`.trim() : '',
        requested_quantity: item.requested_quantity,
        picked_quantity: item.picked_quantity,
        status: item.status,
        picked_at: item.picked_at || null,
      };
    });

    const discrepancies = db.picking_discrepancies.filter((d) => d.picking_task_id === task.id).map((d) => {
      const prod = db.products.find((p) => p.id === d.product_id && p.organization_id === organization_id);
      return {
        ...d,
        product_nome: prod?.nome || '---',
        product_sku: prod?.sku || '---',
      };
    });

    return {
      ...task,
      order: order
        ? {
            id: order.id,
            order_number: order.order_number,
            status: order.status,
            order_date: order.order_date,
            total: order.total,
            warehouse_nome: warehouse?.nome || '---',
            delivery_address: order.delivery_address_snapshot || null,
          }
        : null,
      customer: customer
        ? {
            id: customer.id,
            name: customer.name,
            document: customer.document,
            phone: customer.phone,
          }
        : null,
      assigned_user: assignedUser ? { id: assignedUser.id, nome: assignedUser.nome } : null,
      items,
      discrepancies,
    };
  }

  static updateSalesOrderPriority(
    organization_id: string,
    orderId: string,
    priority: OrderPriority,
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const order = db.sales_orders.find((o) => o.organization_id === organization_id && o.id === orderId);
    if (!order) throw new Error('Pedido de venda não encontrado');

    order.priority = priority;
    order.updated_at = new Date().toISOString();

    const task = db.picking_tasks.find((t) => t.sales_order_id === order.id);
    if (task) {
      task.priority = priority;
      task.updated_at = new Date().toISOString();
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'VENDA',
      entidade_id: order.id,
      detalhes: `Prioridade do pedido ${order.order_number} alterada para ${priority}`,
    });

    return { order, task };
  }

  static assignPickingTask(
    organization_id: string,
    taskId: string,
    assigned_to_user_id: string,
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.picking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de separação não encontrada');

    const user = db.users.find((u) => u.organization_id === organization_id && u.id === assigned_to_user_id);
    if (!user) throw new Error('Operador não encontrado');

    task.assigned_to_user_id = user.id;
    task.updated_at = new Date().toISOString();

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'SEPARACAO',
      entidade_id: task.id,
      detalhes: `Tarefa de separação atribuída ao operador ${user.nome}`,
    });

    return task;
  }

  static startPickingTask(
    organization_id: string,
    taskId: string,
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.picking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de separação não encontrada');

    if (task.status === 'EM_SEPARACAO') return task; // Idempotente
    if (task.status !== 'AGUARDANDO' && task.status !== 'PENDENCIA') {
      throw new Error(`Não é possível iniciar tarefa com status "${task.status}"`);
    }

    const now = new Date().toISOString();
    task.status = 'EM_SEPARACAO';
    if (!task.started_at) task.started_at = now;
    if (!task.assigned_to_user_id) task.assigned_to_user_id = author.id;
    task.updated_at = now;

    const order = db.sales_orders.find((o) => o.id === task.sales_order_id && o.organization_id === organization_id);
    if (order && order.status !== 'EM_SEPARACAO') {
      const prevStatus = order.status;
      order.status = 'EM_SEPARACAO';
      order.updated_at = now;

      db.sales_order_status_history.push({
        id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sales_order_id: order.id,
        organization_id,
        previous_status: prevStatus,
        new_status: 'EM_SEPARACAO',
        user_id: author.id,
        user_name: author.nome,
        notes: `Separação iniciada pelo operador ${author.nome}`,
        created_at: now,
      });
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'SEPARACAO',
      entidade_id: task.id,
      detalhes: `Iniciada separação da tarefa ${task.id}`,
    });

    return task;
  }

  static recordItemPicking(
    organization_id: string,
    taskId: string,
    itemId: string,
    data: {
      barcode_scanned?: string;
      picked_quantity: number;
    },
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.picking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de separação não encontrada');

    const item = db.picking_task_items.find((i) => i.picking_task_id === task.id && i.id === itemId);
    if (!item) throw new Error('Item de separação não encontrado');

    const product = db.products.find((p) => p.id === item.product_id && p.organization_id === organization_id);
    if (!product) throw new Error('Produto associado não encontrado');

    // Validação de código de barras ou SKU se bipado
    if (data.barcode_scanned) {
      const scanned = data.barcode_scanned.trim().toLowerCase();
      const skuMatch = product.sku.toLowerCase() === scanned;
      const barcodeMatch = product.codigo_barras && product.codigo_barras.toLowerCase() === scanned;

      if (!skuMatch && !barcodeMatch) {
        throw new Error(
          `Código bipado inválido! O código "${data.barcode_scanned}" não pertence ao produto "${product.nome}" (SKU: ${product.sku}). Separação bloqueada para evitar erro.`
        );
      }
    }

    const qty = Number(data.picked_quantity);
    if (isNaN(qty) || qty < 0) {
      throw new Error('A quantidade separada deve ser maior ou igual a zero');
    }

    if (qty > item.requested_quantity) {
      throw new Error(
        `A quantidade separada (${qty}) não pode exceder a quantidade solicitada (${item.requested_quantity}). Caso haja sobra, registre uma divergência.`
      );
    }

    const now = new Date().toISOString();
    item.picked_quantity = qty;
    item.picked_at = now;

    if (item.picked_quantity === item.requested_quantity) {
      item.status = 'SEPARADO';
    } else if (item.picked_quantity > 0) {
      item.status = 'PARCIAL';
    } else {
      item.status = 'PENDENTE';
    }

    task.updated_at = now;
    saveDatabase();

    return item;
  }

  static recordPickingDiscrepancy(
    organization_id: string,
    taskId: string,
    data: {
      item_id: string;
      reported_quantity: number;
      reason: PickingDiscrepancyReason;
      notes?: string;
    },
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.picking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de separação não encontrada');

    const item = db.picking_task_items.find((i) => i.picking_task_id === task.id && i.id === data.item_id);
    if (!item) throw new Error('Item não encontrado na tarefa de separação');

    const product = db.products.find((p) => p.id === item.product_id && p.organization_id === organization_id);
    const now = new Date().toISOString();

    const discrepancy: PickingDiscrepancy = {
      id: `pdisc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      picking_task_id: task.id,
      picking_task_item_id: item.id,
      product_id: item.product_id,
      expected_quantity: item.requested_quantity,
      reported_quantity: Number(data.reported_quantity) || 0,
      reason: data.reason,
      notes: data.notes?.trim() || undefined,
      created_by: author.id,
      created_at: now,
    };

    db.picking_discrepancies.push(discrepancy);

    item.status = 'DIVERGENCIA';
    task.status = 'PENDENCIA';
    task.updated_at = now;

    const order = db.sales_orders.find((o) => o.id === task.sales_order_id && o.organization_id === organization_id);
    if (order) {
      const prevStatus = order.status;
      order.status = 'PENDENCIA';
      order.updated_at = now;

      db.sales_order_status_history.push({
        id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sales_order_id: order.id,
        organization_id,
        previous_status: prevStatus,
        new_status: 'PENDENCIA',
        user_id: author.id,
        user_name: author.nome,
        notes: `Divergência registrada na separação (${data.reason}): Solicitado ${item.requested_quantity}, Encontrado ${data.reported_quantity}`,
        created_at: now,
      });
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'DIVERGENCIA',
      entidade_id: discrepancy.id,
      detalhes: `Divergência de separação no produto ${product?.nome || item.product_id}: motivo ${data.reason}`,
    });

    return discrepancy;
  }

  static completePickingTask(
    organization_id: string,
    taskId: string,
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.picking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de separação não encontrada');

    if (task.status === 'SEPARADO') return task; // Idempotente

    const items = db.picking_task_items.filter((i) => i.picking_task_id === task.id);
    if (items.length === 0) throw new Error('A tarefa não contém itens');

    // Validação: todos os itens precisam ter sido manipulados
    const incompleteItems = items.filter((i) => i.status === 'PENDENTE');
    if (incompleteItems.length > 0) {
      throw new Error(`Existem ${incompleteItems.length} itens pendentes de separação. Conclua ou registre divergência.`);
    }

    const now = new Date().toISOString();
    task.status = 'SEPARADO';
    task.completed_at = now;
    task.updated_at = now;

    const order = db.sales_orders.find((o) => o.id === task.sales_order_id && o.organization_id === organization_id);
    if (order) {
      const prevStatus = order.status;
      order.status = 'SEPARADO';
      order.updated_at = now;

      db.sales_order_status_history.push({
        id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sales_order_id: order.id,
        organization_id,
        previous_status: prevStatus,
        new_status: 'SEPARADO',
        user_id: author.id,
        user_name: author.nome,
        notes: `Separação concluída. Encaminhado para conferência.`,
        created_at: now,
      });
    }

    // CRIAÇÃO AUTOMÁTICA DA TAREFA DE CONFERÊNCIA (CHECKING)
    // Conecta imediatamente a Separação à Conferência
    const existingChecking = db.checking_tasks.find((c) => c.sales_order_id === task.sales_order_id && c.organization_id === organization_id);
    if (!existingChecking) {
      const checkingTaskId = `chk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const checkingTask: CheckingTask = {
        id: checkingTaskId,
        organization_id,
        sales_order_id: task.sales_order_id,
        picking_task_id: task.id,
        status: 'AGUARDANDO',
        created_at: now,
        updated_at: now,
      };

      const checkingItems: CheckingTaskItem[] = items.map((i) => ({
        id: `citem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        checking_task_id: checkingTaskId,
        picking_task_item_id: i.id,
        product_id: i.product_id,
        expected_quantity: i.picked_quantity, // Conferência audita o que o separador trouxe
        checked_quantity: 0,
        status: 'PENDENTE' as const,
      }));

      db.checking_tasks.push(checkingTask);
      db.checking_task_items.push(...checkingItems);

      this.logAudit({
        organization_id,
        user_id: author.id,
        user_nome: author.nome,
        acao: 'CRIACAO',
        entidade: 'CONFERENCIA',
        entidade_id: checkingTaskId,
        detalhes: `Tarefa de conferência criada automaticamente após separação do pedido ${order?.order_number || task.sales_order_id}`,
      });
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'SEPARACAO',
      entidade_id: task.id,
      detalhes: `Separação da tarefa ${task.id} concluída com sucesso`,
    });

    return task;
  }

  // --------------------------------------------------------------------------
  // 2. MÓDULO DE CONFERÊNCIA (CHECKING)
  // --------------------------------------------------------------------------
  static getCheckingQueue(
    organization_id: string,
    filters?: {
      status?: string;
      search?: string;
    }
  ) {
    const db = loadDatabase();
    let tasks = db.checking_tasks.filter((t) => t.organization_id === organization_id);

    if (filters?.status && filters.status !== 'all') {
      tasks = tasks.filter((t) => t.status === filters.status);
    }

    tasks.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const result = tasks.map((t) => {
      const order = db.sales_orders.find((o) => o.id === t.sales_order_id && o.organization_id === organization_id);
      const customer = order ? db.customers.find((c) => c.id === order.customer_id && c.organization_id === organization_id) : null;
      const items = db.checking_task_items.filter((i) => i.checking_task_id === t.id);
      const checker = t.checked_by_user_id ? db.users.find((u) => u.id === t.checked_by_user_id) : null;
      const expectedUnits = items.reduce((sum, i) => sum + i.expected_quantity, 0);
      const checkedUnits = items.reduce((sum, i) => sum + i.checked_quantity, 0);
      const discrepancies = db.checking_discrepancies.filter((d) => d.checking_task_id === t.id);

      return {
        id: t.id,
        sales_order_id: t.sales_order_id,
        picking_task_id: t.picking_task_id,
        order_number: order?.order_number || '---',
        customer_name: customer?.name || '---',
        priority: order?.priority || 'NORMAL',
        status: t.status,
        order_status: order?.status || '---',
        checked_by_user_id: t.checked_by_user_id || null,
        checked_by_name: checker?.nome || null,
        total_items: items.length,
        expected_units: expectedUnits,
        checked_units: checkedUnits,
        has_discrepancy: discrepancies.length > 0,
        discrepancy_count: discrepancies.length,
        started_at: t.started_at || null,
        completed_at: t.completed_at || null,
        created_at: t.created_at,
      };
    });

    if (filters?.search) {
      const s = filters.search.toLowerCase();
      return result.filter(
        (r) =>
          r.order_number.toLowerCase().includes(s) ||
          r.customer_name.toLowerCase().includes(s) ||
          (r.checked_by_name && r.checked_by_name.toLowerCase().includes(s))
      );
    }

    return result;
  }

  static getCheckingTaskById(organization_id: string, taskId: string) {
    const db = loadDatabase();
    const task = db.checking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) return null;

    const order = db.sales_orders.find((o) => o.id === task.sales_order_id && o.organization_id === organization_id);
    const customer = order ? db.customers.find((c) => c.id === order.customer_id && c.organization_id === organization_id) : null;
    const checker = task.checked_by_user_id ? db.users.find((u) => u.id === task.checked_by_user_id) : null;

    const rawItems = db.checking_task_items.filter((i) => i.checking_task_id === task.id);
    const items = rawItems.map((item) => {
      const prod = db.products.find((p) => p.id === item.product_id && p.organization_id === organization_id);
      return {
        id: item.id,
        checking_task_id: item.checking_task_id,
        product_id: item.product_id,
        product_nome: prod?.nome || 'Produto não encontrado',
        product_sku: prod?.sku || '---',
        product_codigo_barras: prod?.codigo_barras || '',
        expected_quantity: item.expected_quantity,
        checked_quantity: item.checked_quantity,
        status: item.status,
        checked_at: item.checked_at || null,
      };
    });

    const discrepancies = db.checking_discrepancies.filter((d) => d.checking_task_id === task.id).map((d) => {
      const prod = db.products.find((p) => p.id === d.product_id && p.organization_id === organization_id);
      const resolver = d.resolved_by ? db.users.find((u) => u.id === d.resolved_by) : null;
      return {
        ...d,
        product_nome: prod?.nome || '---',
        product_sku: prod?.sku || '---',
        resolver_nome: resolver?.nome || null,
      };
    });

    return {
      ...task,
      order: order
        ? {
            id: order.id,
            order_number: order.order_number,
            status: order.status,
            order_date: order.order_date,
            total: order.total,
            delivery_address: order.delivery_address_snapshot || null,
          }
        : null,
      customer: customer
        ? {
            id: customer.id,
            name: customer.name,
            document: customer.document,
          }
        : null,
      checker: checker ? { id: checker.id, nome: checker.nome } : null,
      items,
      discrepancies,
    };
  }

  static startCheckingTask(
    organization_id: string,
    taskId: string,
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.checking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de conferência não encontrada');

    if (task.status === 'EM_CONFERENCIA') return task; // Idempotente
    if (task.status !== 'AGUARDANDO' && task.status !== 'PENDENCIA') {
      throw new Error(`Não é possível iniciar conferência com status "${task.status}"`);
    }

    const now = new Date().toISOString();
    task.status = 'EM_CONFERENCIA';
    if (!task.started_at) task.started_at = now;
    if (!task.checked_by_user_id) task.checked_by_user_id = author.id;
    task.updated_at = now;

    const order = db.sales_orders.find((o) => o.id === task.sales_order_id && o.organization_id === organization_id);
    if (order && order.status !== 'EM_CONFERENCIA') {
      const prevStatus = order.status;
      order.status = 'EM_CONFERENCIA';
      order.updated_at = now;

      db.sales_order_status_history.push({
        id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sales_order_id: order.id,
        organization_id,
        previous_status: prevStatus,
        new_status: 'EM_CONFERENCIA',
        user_id: author.id,
        user_name: author.nome,
        notes: `Conferência iniciada pelo conferente ${author.nome}`,
        created_at: now,
      });
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'CONFERENCIA',
      entidade_id: task.id,
      detalhes: `Iniciada conferência da tarefa ${task.id}`,
    });

    return task;
  }

  static checkItemBarcodeOrQuantity(
    organization_id: string,
    taskId: string,
    data: {
      item_id?: string;
      barcode?: string;
      quantity?: number;
      increment?: boolean;
    },
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.checking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de conferência não encontrada');

    const items = db.checking_task_items.filter((i) => i.checking_task_id === task.id);
    let targetItem: CheckingTaskItem | undefined;

    // Localizar item pelo ID ou pelo código de barras/SKU bipado
    if (data.item_id) {
      targetItem = items.find((i) => i.id === data.item_id);
    } else if (data.barcode) {
      const scanned = data.barcode.trim().toLowerCase();
      targetItem = items.find((i) => {
        const prod = db.products.find((p) => p.id === i.product_id && p.organization_id === organization_id);
        if (!prod) return false;
        return (
          prod.sku.toLowerCase() === scanned ||
          (prod.codigo_barras && prod.codigo_barras.toLowerCase() === scanned)
        );
      });
    }

    if (!targetItem) {
      throw new Error(
        `Produto não pertence a este pedido! O código "${data.barcode || data.item_id}" não consta na conferência.`
      );
    }

    const now = new Date().toISOString();
    const product = db.products.find((p) => p.id === targetItem.product_id && p.organization_id === organization_id);

    if (data.increment) {
      targetItem.checked_quantity += 1;
    } else if (data.quantity !== undefined) {
      const qty = Number(data.quantity);
      if (isNaN(qty) || qty < 0) throw new Error('Quantidade inválida para conferência');
      targetItem.checked_quantity = qty;
    } else {
      targetItem.checked_quantity += 1;
    }

    targetItem.checked_at = now;

    if (targetItem.checked_quantity === targetItem.expected_quantity) {
      targetItem.status = 'CONFERIDO';
    } else if (targetItem.checked_quantity > targetItem.expected_quantity) {
      targetItem.status = 'DIVERGENCIA';
    } else if (targetItem.checked_quantity > 0) {
      targetItem.status = 'PARCIAL';
    } else {
      targetItem.status = 'PENDENTE';
    }

    task.updated_at = now;
    saveDatabase();

    return {
      item: targetItem,
      product_nome: product?.nome,
      product_sku: product?.sku,
    };
  }

  static recordCheckingDiscrepancy(
    organization_id: string,
    taskId: string,
    data: {
      item_id: string;
      expected_quantity: number;
      found_quantity: number;
      reason: CheckingDiscrepancyReason;
      notes?: string;
    },
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.checking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de conferência não encontrada');

    const item = db.checking_task_items.find((i) => i.checking_task_id === task.id && i.id === data.item_id);
    if (!item) throw new Error('Item não encontrado na conferência');

    const product = db.products.find((p) => p.id === item.product_id && p.organization_id === organization_id);
    const now = new Date().toISOString();

    const discrepancy: CheckingDiscrepancy = {
      id: `cdisc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      checking_task_id: task.id,
      checking_task_item_id: item.id,
      product_id: item.product_id,
      expected_quantity: Number(data.expected_quantity),
      found_quantity: Number(data.found_quantity),
      reason: data.reason,
      status: 'ABERTO',
      notes: data.notes?.trim() || undefined,
      created_by: author.id,
      created_at: now,
    };

    db.checking_discrepancies.push(discrepancy);

    item.status = 'DIVERGENCIA';
    task.status = 'PENDENCIA';
    task.updated_at = now;

    const order = db.sales_orders.find((o) => o.id === task.sales_order_id && o.organization_id === organization_id);
    if (order) {
      const prevStatus = order.status;
      order.status = 'PENDENCIA';
      order.updated_at = now;

      db.sales_order_status_history.push({
        id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sales_order_id: order.id,
        organization_id,
        previous_status: prevStatus,
        new_status: 'PENDENCIA',
        user_id: author.id,
        user_name: author.nome,
        notes: `Divergência na conferência (${data.reason}): Esperado ${data.expected_quantity}, Encontrado ${data.found_quantity}`,
        created_at: now,
      });
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIACAO',
      entidade: 'DIVERGENCIA',
      entidade_id: discrepancy.id,
      detalhes: `Divergência de conferência no produto ${product?.nome || item.product_id}: motivo ${data.reason}`,
    });

    return discrepancy;
  }

  static resolveCheckingDiscrepancy(
    organization_id: string,
    taskId: string,
    discrepancyId: string,
    data: {
      action: 'ACEITAR' | 'REJEITAR';
      notes?: string;
    },
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.checking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de conferência não encontrada');

    const discrepancy = db.checking_discrepancies.find((d) => d.checking_task_id === task.id && d.id === discrepancyId);
    if (!discrepancy) throw new Error('Divergência não encontrada');

    const now = new Date().toISOString();
    discrepancy.status = data.action === 'ACEITAR' ? 'RESOLVIDO' : 'REJEITADO';
    discrepancy.resolved_by = author.id;
    discrepancy.resolved_at = now;
    if (data.notes) {
      discrepancy.notes = (discrepancy.notes ? discrepancy.notes + ' | Resolução: ' : 'Resolução: ') + data.notes;
    }

    // Se aceitou, atualiza a quantidade do item para a encontrada
    if (data.action === 'ACEITAR') {
      const item = db.checking_task_items.find((i) => i.id === discrepancy.checking_task_item_id);
      if (item) {
        item.checked_quantity = discrepancy.found_quantity || 0;
        item.status = 'CONFERIDO';
      }
    }

    // Verifica se ainda existem pendências abertas
    const openDiscrepancies = db.checking_discrepancies.filter((d) => d.checking_task_id === task.id && d.status === 'ABERTO');
    if (openDiscrepancies.length === 0) {
      task.status = 'EM_CONFERENCIA';
    }

    task.updated_at = now;
    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'DIVERGENCIA',
      entidade_id: discrepancy.id,
      detalhes: `Divergência ${discrepancy.id} foi ${data.action} pelo gestor ${author.nome}`,
    });

    return discrepancy;
  }

  static completeCheckingTask(
    organization_id: string,
    taskId: string,
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const task = db.checking_tasks.find((t) => t.organization_id === organization_id && t.id === taskId);
    if (!task) throw new Error('Tarefa de conferência não encontrada');

    if (task.status === 'CONFERIDO') return task; // Idempotente

    const items = db.checking_task_items.filter((i) => i.checking_task_id === task.id);
    if (items.length === 0) throw new Error('A conferência não possui itens');

    const unresolvedDiscrepancies = db.checking_discrepancies.filter(
      (d) => d.checking_task_id === task.id && d.status === 'ABERTO'
    );
    if (unresolvedDiscrepancies.length > 0) {
      throw new Error(`Existem ${unresolvedDiscrepancies.length} divergências em aberto que impedem a conclusão.`);
    }

    const nonConformingItems = items.filter((i) => i.status !== 'CONFERIDO');
    if (nonConformingItems.length > 0) {
      throw new Error(`Existem ${nonConformingItems.length} itens não conferidos completamente.`);
    }

    const now = new Date().toISOString();
    task.status = 'CONFERIDO';
    task.completed_at = now;
    task.updated_at = now;

    const order = db.sales_orders.find((o) => o.id === task.sales_order_id && o.organization_id === organization_id);
    if (order) {
      const prevStatus = order.status;
      order.status = 'CONFERIDO';
      order.updated_at = now;

      db.sales_order_status_history.push({
        id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sales_order_id: order.id,
        organization_id,
        previous_status: prevStatus,
        new_status: 'CONFERIDO',
        user_id: author.id,
        user_name: author.nome,
        notes: `Conferência cega e validação de itens concluída 100%. Pronto para expedição.`,
        created_at: now,
      });
    }

    // CRIAÇÃO AUTOMÁTICA DA EXPEDIÇÃO (SHIPMENT)
    // Conecta imediatamente a Conferência à Expedição
    const existingShipment = db.shipments.find((s) => s.sales_order_id === task.sales_order_id && s.organization_id === organization_id);
    if (!existingShipment) {
      const shipmentId = `ship-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const shipmentNumber = this.generateShipmentNumber(organization_id);

      const totalPackages = Math.max(1, Math.ceil(items.length / 5)); // Estimativa de volumes
      const totalWeight = items.reduce((sum, i) => sum + i.checked_quantity * 0.5, 0); // Estimativa de peso

      const newShipment: Shipment = {
        id: shipmentId,
        organization_id,
        sales_order_id: task.sales_order_id,
        shipment_number: shipmentNumber,
        status: 'AGUARDANDO',
        packages_count: totalPackages,
        total_weight_kg: Number(totalWeight.toFixed(2)),
        created_at: now,
        updated_at: now,
      };

      db.shipments.push(newShipment);

      this.logAudit({
        organization_id,
        user_id: author.id,
        user_nome: author.nome,
        acao: 'CRIACAO',
        entidade: 'EXPEDICAO',
        entidade_id: shipmentId,
        detalhes: `Remessa de expedição ${shipmentNumber} gerada automaticamente para o pedido ${order?.order_number || task.sales_order_id}`,
      });
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'CONFERENCIA',
      entidade_id: task.id,
      detalhes: `Conferência da tarefa ${task.id} finalizada com sucesso`,
    });

    return task;
  }

  // --------------------------------------------------------------------------
  // 3. MÓDULO DE EXPEDIÇÃO & SAÍDA FÍSICA REAL DO ESTOQUE
  // --------------------------------------------------------------------------
  static getShipmentQueue(
    organization_id: string,
    filters?: {
      status?: string;
      search?: string;
    }
  ) {
    const db = loadDatabase();
    let shipments = db.shipments.filter((s) => s.organization_id === organization_id);

    if (filters?.status && filters.status !== 'all') {
      shipments = shipments.filter((s) => s.status === filters.status);
    }

    shipments.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const result = shipments.map((s) => {
      const order = db.sales_orders.find((o) => o.id === s.sales_order_id && o.organization_id === organization_id);
      const customer = order ? db.customers.find((c) => c.id === order.customer_id && c.organization_id === organization_id) : null;
      const items = db.sales_order_items.filter((i) => i.sales_order_id === s.sales_order_id);
      const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);

      return {
        id: s.id,
        sales_order_id: s.sales_order_id,
        shipment_number: s.shipment_number,
        order_number: order?.order_number || '---',
        customer_name: customer?.name || '---',
        customer_city: order?.delivery_address_snapshot?.city || '---',
        customer_state: order?.delivery_address_snapshot?.state || '---',
        priority: order?.priority || 'NORMAL',
        status: s.status,
        order_status: order?.status || '---',
        packages_count: s.packages_count,
        total_weight_kg: s.total_weight_kg || null,
        carrier_name: s.carrier_name || null,
        tracking_code: s.tracking_code || null,
        total_items: items.length,
        total_units: totalUnits,
        shipped_at: s.shipped_at || null,
        created_at: s.created_at,
      };
    });

    if (filters?.search) {
      const str = filters.search.toLowerCase();
      return result.filter(
        (r) =>
          r.shipment_number.toLowerCase().includes(str) ||
          r.order_number.toLowerCase().includes(str) ||
          r.customer_name.toLowerCase().includes(str) ||
          (r.carrier_name && r.carrier_name.toLowerCase().includes(str))
      );
    }

    return result;
  }

  static getShipmentById(organization_id: string, shipmentId: string) {
    const db = loadDatabase();
    const shipment = db.shipments.find((s) => s.organization_id === organization_id && s.id === shipmentId);
    if (!shipment) return null;

    const order = db.sales_orders.find((o) => o.id === shipment.sales_order_id && o.organization_id === organization_id);
    const customer = order ? db.customers.find((c) => c.id === order.customer_id && c.organization_id === organization_id) : null;
    const warehouse = order ? db.warehouses.find((w) => w.id === order.warehouse_id && w.organization_id === organization_id) : null;
    const rawItems = db.sales_order_items.filter((i) => i.sales_order_id === shipment.sales_order_id);

    const items = rawItems.map((item) => {
      const prod = db.products.find((p) => p.id === item.product_id && p.organization_id === organization_id);
      return {
        id: item.id,
        product_id: item.product_id,
        product_nome: prod?.nome || '---',
        product_sku: prod?.sku || '---',
        product_codigo_barras: prod?.codigo_barras || '',
        quantity: item.quantity,
        unit_price: item.unit_price,
        subtotal: item.subtotal,
      };
    });

    const reservations = db.sales_order_item_reservations.filter((r) => r.sales_order_id === shipment.sales_order_id);

    return {
      ...shipment,
      order: order
        ? {
            id: order.id,
            order_number: order.order_number,
            status: order.status,
            order_date: order.order_date,
            total: order.total,
            warehouse_nome: warehouse?.nome || '---',
            delivery_address: order.delivery_address_snapshot || null,
          }
        : null,
      customer: customer
        ? {
            id: customer.id,
            name: customer.name,
            document: customer.document,
            phone: customer.phone,
          }
        : null,
      items,
      reservations_count: reservations.length,
    };
  }

  static startShipment(
    organization_id: string,
    shipmentId: string,
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const shipment = db.shipments.find((s) => s.organization_id === organization_id && s.id === shipmentId);
    if (!shipment) throw new Error('Remessa de expedição não encontrada');

    if (shipment.status === 'EM_EXPEDICAO') return shipment; // Idempotente
    if (shipment.status !== 'AGUARDANDO') {
      throw new Error(`Não é possível iniciar expedição com status "${shipment.status}"`);
    }

    const now = new Date().toISOString();
    shipment.status = 'EM_EXPEDICAO';
    shipment.updated_at = now;

    const order = db.sales_orders.find((o) => o.id === shipment.sales_order_id && o.organization_id === organization_id);
    if (order && order.status !== 'EM_EXPEDICAO') {
      const prevStatus = order.status;
      order.status = 'EM_EXPEDICAO';
      order.updated_at = now;

      db.sales_order_status_history.push({
        id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sales_order_id: order.id,
        organization_id,
        previous_status: prevStatus,
        new_status: 'EM_EXPEDICAO',
        user_id: author.id,
        user_name: author.nome,
        notes: `Expedição iniciada para empacotamento e pesagem final`,
        created_at: now,
      });
    }

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDICAO',
      entidade: 'EXPEDICAO',
      entidade_id: shipment.id,
      detalhes: `Iniciada expedição da remessa ${shipment.shipment_number}`,
    });

    return shipment;
  }

  // --------------------------------------------------------------------------
  // CONFIRMAÇÃO DE EXPEDIÇÃO & SAÍDA FÍSICA REAL DO ESTOQUE (CORE BUSINESS RULE)
  // --------------------------------------------------------------------------
  static confirmShipment(
    organization_id: string,
    shipmentId: string,
    data: {
      carrier_name?: string;
      tracking_code?: string;
      packages_count?: number;
      total_weight_kg?: number;
      notes?: string;
      idempotency_key?: string;
    },
    author = { id: 'system', nome: 'Sistema' }
  ) {
    const db = loadDatabase();
    const shipment = db.shipments.find((s) => s.organization_id === organization_id && s.id === shipmentId);
    if (!shipment) throw new Error('Remessa de expedição não encontrada');

    const order = db.sales_orders.find((o) => o.organization_id === organization_id && o.id === shipment.sales_order_id);
    if (!order) throw new Error('Pedido de venda associado não encontrado');

    // Idempotência: Se já expedido ou se a chave bater, retorna sem reexecutar
    if (shipment.status === 'EXPEDIDO') {
      return shipment;
    }

    if (order.status === 'EXPEDIDO' || order.status === 'FINALIZADO') {
      return shipment;
    }

    if (shipment.status !== 'AGUARDANDO' && shipment.status !== 'EM_EXPEDICAO') {
      throw new Error(`Não é possível expedir remessa com status "${shipment.status}"`);
    }

    const now = new Date().toISOString();

    // 1. LOCALIZAR TODAS AS RESERVAS ATIVAS DESTE PEDIDO
    const reservations = db.sales_order_item_reservations.filter((r) => r.sales_order_id === order.id);

    // 2. EXECUTAR SAÍDA FÍSICA REAL DO ESTOQUE E CONSUMIR A RESERVA
    // Em conformidade estrita com ADR-003 e Regras de Negócio:
    // Saldo físico diminui, reserva é consumida, saldo disponível permanece coerente.
    for (const res of reservations) {
      const bal = db.stock_balances.find((b) => b.id === res.balance_id && b.organization_id === organization_id);
      if (bal) {
        // Baixa a reserva atômica antes ou durante a saída para manter a invariante disponível = físico - reservado
        bal.reserved_quantity = Math.max(0, (bal.reserved_quantity || 0) - res.quantity);
        bal.updated_at = now;
      }

      // REGISTRA A SAÍDA FÍSICA REAL VIA MECANISMO OFICIAL DA FASE 2
      this.recordStockMovement({
        organization_id,
        product_id: res.product_id,
        warehouse_id: res.warehouse_id,
        location_id: res.location_id,
        tipo: 'SAIDA',
        quantidade: res.quantity,
        motivo: 'VENDA',
        observacao: `Expedição de saída do pedido ${order.order_number} (Remessa: ${shipment.shipment_number})`,
        referencia: order.order_number,
        user_id: author.id,
        user_nome: author.nome,
        idempotency_key: data.idempotency_key ? `${data.idempotency_key}-${res.id}` : undefined,
      });
    }

    // 3. LIMPAR RESERVAS DO PEDIDO (todas foram convertidas em saídas reais)
    db.sales_order_item_reservations = db.sales_order_item_reservations.filter((r) => r.sales_order_id !== order.id);

    // 4. ATUALIZAR STATUS DA REMESSA DE EXPEDIÇÃO
    shipment.status = 'EXPEDIDO';
    shipment.carrier_name = data.carrier_name?.trim() || shipment.carrier_name || undefined;
    shipment.tracking_code = data.tracking_code?.trim() || shipment.tracking_code || undefined;
    if (data.packages_count) shipment.packages_count = Number(data.packages_count);
    if (data.total_weight_kg) shipment.total_weight_kg = Number(data.total_weight_kg);
    if (data.notes) shipment.notes = data.notes.trim();
    shipment.shipped_at = now;
    shipment.updated_at = now;

    // 5. ATUALIZAR STATUS DO PEDIDO PARA EXPEDIDO E FINALIZADO
    const prevStatus = order.status;
    order.status = 'EXPEDIDO';
    order.updated_at = now;

    db.sales_order_status_history.push({
      id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sales_order_id: order.id,
      organization_id,
      previous_status: prevStatus,
      new_status: 'EXPEDIDO',
      user_id: author.id,
      user_name: author.nome,
      notes: `Mercadoria expedida. Saída física real do estoque efetuada e reserva consumida.`,
      created_at: now,
    });

    // Finalizar o pedido comercialmente
    order.status = 'FINALIZADO';
    db.sales_order_status_history.push({
      id: `sosh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sales_order_id: order.id,
      organization_id,
      previous_status: 'EXPEDIDO',
      new_status: 'FINALIZADO',
      user_id: author.id,
      user_name: author.nome,
      notes: `Ciclo operacional do pedido ${order.order_number} finalizado com sucesso no armazém.`,
      created_at: now,
    });

    saveDatabase();

    this.logAudit({
      organization_id,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EXPEDICAO',
      entidade: 'EXPEDICAO',
      entidade_id: shipment.id,
      detalhes: `Remessa ${shipment.shipment_number} confirmada. Saída física efetuada de ${reservations.length} alocações de estoque. Pedido ${order.order_number} FINALIZADO.`,
    });

    return shipment;
  }

  // --------------------------------------------------------------------------
  // 4. DASHBOARD OPERACIONAL DE ARMAZÉM
  // --------------------------------------------------------------------------
  static getWarehouseOperationsDashboard(organization_id: string) {
    const db = loadDatabase();
    const pickingTasks = db.picking_tasks.filter((t) => t.organization_id === organization_id);
    const checkingTasks = db.checking_tasks.filter((t) => t.organization_id === organization_id);
    const shipments = db.shipments.filter((s) => s.organization_id === organization_id);
    const pickingDiscrepancies = db.picking_discrepancies.filter((d) => {
      const task = db.picking_tasks.find((t) => t.id === d.picking_task_id && t.organization_id === organization_id);
      return Boolean(task);
    });
    const checkingDiscrepancies = db.checking_discrepancies.filter((d) => {
      const task = db.checking_tasks.find((t) => t.id === d.checking_task_id && t.organization_id === organization_id);
      return Boolean(task);
    });

    const todayStr = new Date().toISOString().split('T')[0];

    // Métricas de Separação
    const aguardandoSeparacao = pickingTasks.filter((t) => t.status === 'AGUARDANDO').length;
    const emSeparacao = pickingTasks.filter((t) => t.status === 'EM_SEPARACAO').length;
    const separacaoPendencia = pickingTasks.filter((t) => t.status === 'PENDENCIA').length;
    const separadasHoje = pickingTasks.filter((t) => t.status === 'SEPARADO' && t.completed_at?.startsWith(todayStr)).length;

    // Métricas de Conferência
    const aguardandoConferencia = checkingTasks.filter((t) => t.status === 'AGUARDANDO').length;
    const emConferencia = checkingTasks.filter((t) => t.status === 'EM_CONFERENCIA').length;
    const conferenciaPendencia = checkingTasks.filter((t) => t.status === 'PENDENCIA').length;
    const conferidasHoje = checkingTasks.filter((t) => t.status === 'CONFERIDO' && t.completed_at?.startsWith(todayStr)).length;

    // Métricas de Expedição
    const aguardandoExpedicao = shipments.filter((s) => s.status === 'AGUARDANDO').length;
    const emExpedicao = shipments.filter((s) => s.status === 'EM_EXPEDICAO').length;
    const expedidasHoje = shipments.filter((s) => s.status === 'EXPEDIDO' && s.shipped_at?.startsWith(todayStr)).length;
    const totalExpedidas = shipments.filter((s) => s.status === 'EXPEDIDO').length;

    // Divergências ativas
    const totalDivergenciasAbertas =
      separacaoPendencia + checkingDiscrepancies.filter((d) => d.status === 'ABERTO').length;

    return {
      aguardandoSeparacao,
      emSeparacao,
      separacaoPendencia,
      separadasHoje,
      aguardandoConferencia,
      emConferencia,
      conferenciaPendencia,
      conferidasHoje,
      aguardandoExpedicao,
      emExpedicao,
      expedidasHoje,
      totalExpedidas,
      totalDivergenciasAbertas,
      totalTarefasSeparacao: pickingTasks.length,
      totalTarefasConferencia: checkingTasks.length,
      totalRemessasExpedicao: shipments.length,
    };
  }

  // ==========================================
  // FASE 6 — LOGÍSTICA, ROMANEIO, ROTAS E ENTREGAS
  // ==========================================

  // --- 1. TRANSPORTADORAS ---
  static getCarriers(orgId: string, status?: CarrierStatus): Carrier[] {
    const db = loadDatabase();
    return db.carriers.filter((c) => c.organization_id === orgId && (!status || c.status === status));
  }

  static getCarrierById(orgId: string, id: string): Carrier | undefined {
    const db = loadDatabase();
    return db.carriers.find((c) => c.organization_id === orgId && c.id === id);
  }

  static createCarrier(
    orgId: string,
    data: Omit<Carrier, 'id' | 'organization_id' | 'created_at' | 'updated_at'>,
    userId?: string
  ): Carrier {
    const db = loadDatabase();
    const now = new Date().toISOString();
    const carrier: Carrier = {
      id: `car-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      ...data,
      created_at: now,
      updated_at: now,
    };
    db.carriers.push(carrier);
    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIAR',
      entidade: 'TRANSPORTADORA',
      entidade_id: carrier.id,
      detalhes: `Transportadora cadastrada: ${carrier.razao_social}`,
    });

    return carrier;
  }

  static updateCarrier(
    orgId: string,
    id: string,
    data: Partial<Omit<Carrier, 'id' | 'organization_id' | 'created_at' | 'updated_at'>>,
    userId?: string
  ): Carrier {
    const db = loadDatabase();
    const carrier = db.carriers.find((c) => c.organization_id === orgId && c.id === id);
    if (!carrier) throw new Error('Transportadora não encontrada');

    Object.assign(carrier, data);
    carrier.updated_at = new Date().toISOString();
    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDITAR',
      entidade: 'TRANSPORTADORA',
      entidade_id: carrier.id,
      detalhes: `Transportadora atualizada: ${carrier.razao_social}`,
    });

    return carrier;
  }

  static disableCarrier(orgId: string, id: string, userId?: string): Carrier {
    return Database.updateCarrier(orgId, id, { status: 'INATIVO' }, userId);
  }

  // --- 2. MOTORISTAS ---
  static getDrivers(orgId: string, status?: DriverStatus): Driver[] {
    const db = loadDatabase();
    return db.drivers.filter((d) => d.organization_id === orgId && (!status || d.status === status));
  }

  static getDriverById(orgId: string, id: string): Driver | undefined {
    const db = loadDatabase();
    return db.drivers.find((d) => d.organization_id === orgId && d.id === id);
  }

  static createDriver(
    orgId: string,
    data: Omit<Driver, 'id' | 'organization_id' | 'created_at' | 'updated_at'>,
    userId?: string
  ): Driver {
    const db = loadDatabase();
    const cnhExists = db.drivers.some((d) => d.organization_id === orgId && d.cnh === data.cnh);
    if (cnhExists) throw new Error(`Já existe um motorista com a CNH ${data.cnh}`);

    const now = new Date().toISOString();
    const driver: Driver = {
      id: `drv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      ...data,
      created_at: now,
      updated_at: now,
    };
    db.drivers.push(driver);
    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIAR',
      entidade: 'MOTORISTA',
      entidade_id: driver.id,
      detalhes: `Motorista cadastrado: ${driver.nome} (CNH: ${driver.cnh})`,
    });

    return driver;
  }

  static updateDriver(
    orgId: string,
    id: string,
    data: Partial<Omit<Driver, 'id' | 'organization_id' | 'created_at' | 'updated_at'>>,
    userId?: string
  ): Driver {
    const db = loadDatabase();
    const driver = db.drivers.find((d) => d.organization_id === orgId && d.id === id);
    if (!driver) throw new Error('Motorista não encontrado');

    Object.assign(driver, data);
    driver.updated_at = new Date().toISOString();
    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDITAR',
      entidade: 'MOTORISTA',
      entidade_id: driver.id,
      detalhes: `Motorista atualizado: ${driver.nome}`,
    });

    return driver;
  }

  static disableDriver(orgId: string, id: string, userId?: string): Driver {
    return Database.updateDriver(orgId, id, { status: 'INATIVO' }, userId);
  }

  // --- 3. VEÍCULOS ---
  static getVehicles(orgId: string, status?: VehicleStatus): Vehicle[] {
    const db = loadDatabase();
    return db.vehicles.filter((v) => v.organization_id === orgId && (!status || v.status === status));
  }

  static getVehicleById(orgId: string, id: string): Vehicle | undefined {
    const db = loadDatabase();
    return db.vehicles.find((v) => v.organization_id === orgId && v.id === id);
  }

  static createVehicle(
    orgId: string,
    data: Omit<Vehicle, 'id' | 'organization_id' | 'created_at' | 'updated_at'>,
    userId?: string
  ): Vehicle {
    const db = loadDatabase();
    const placaClean = data.placa.trim().toUpperCase();
    const placaExists = db.vehicles.some((v) => v.organization_id === orgId && v.placa.trim().toUpperCase() === placaClean);
    if (placaExists) throw new Error(`Já existe um veículo com a placa ${placaClean}`);

    if (data.capacidade_peso_kg <= 0) {
      throw new Error('A capacidade de carga em kg deve ser maior que zero');
    }

    const now = new Date().toISOString();
    const vehicle: Vehicle = {
      id: `veh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      ...data,
      placa: placaClean,
      created_at: now,
      updated_at: now,
    };
    db.vehicles.push(vehicle);
    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIAR',
      entidade: 'VEICULO',
      entidade_id: vehicle.id,
      detalhes: `Veículo cadastrado: ${vehicle.modelo} (Placa: ${vehicle.placa}, Cap: ${vehicle.capacidade_peso_kg}kg)`,
    });

    return vehicle;
  }

  static updateVehicle(
    orgId: string,
    id: string,
    data: Partial<Omit<Vehicle, 'id' | 'organization_id' | 'created_at' | 'updated_at'>>,
    userId?: string
  ): Vehicle {
    const db = loadDatabase();
    const vehicle = db.vehicles.find((v) => v.organization_id === orgId && v.id === id);
    if (!vehicle) throw new Error('Veículo não encontrado');

    if (data.placa) {
      const placaClean = data.placa.trim().toUpperCase();
      const placaExists = db.vehicles.some((v) => v.organization_id === orgId && v.id !== id && v.placa.trim().toUpperCase() === placaClean);
      if (placaExists) throw new Error(`Já existe outro veículo com a placa ${placaClean}`);
      data.placa = placaClean;
    }

    if (data.capacidade_peso_kg !== undefined && data.capacidade_peso_kg <= 0) {
      throw new Error('A capacidade de carga em kg deve ser maior que zero');
    }

    Object.assign(vehicle, data);
    vehicle.updated_at = new Date().toISOString();
    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDITAR',
      entidade: 'VEICULO',
      entidade_id: vehicle.id,
      detalhes: `Veículo atualizado: ${vehicle.modelo} (Placa: ${vehicle.placa})`,
    });

    return vehicle;
  }

  static disableVehicle(orgId: string, id: string, userId?: string): Vehicle {
    return Database.updateVehicle(orgId, id, { status: 'INATIVO' }, userId);
  }

  // --- 4. ROMANEIOS (DELIVERY MANIFESTS) ---
  static generateManifestNumber(orgId: string): string {
    const db = loadDatabase();
    const count = db.delivery_manifests.filter((m) => m.organization_id === orgId).length;
    return `ROM-${String(count + 1).padStart(6, '0')}`;
  }

  static getEligibleOrdersForLogistics(orgId: string): Array<SalesOrder & { customer?: Customer; address?: CustomerAddress; shipment?: Shipment }> {
    const db = loadDatabase();
    const expedidos = db.sales_orders.filter((o) => o.organization_id === orgId && (o.status === 'FINALIZADO' || o.status === 'EXPEDIDO'));

    const activeManifestIds = new Set(
      db.delivery_manifests
        .filter((m) => m.organization_id === orgId && m.status !== 'CANCELADO')
        .map((m) => m.id)
    );

    const manifestOrders = db.delivery_manifest_orders.filter((mo) => mo.organization_id === orgId && activeManifestIds.has(mo.manifest_id));
    const alreadyManifestedOrderIds = new Set(manifestOrders.map((mo) => mo.sales_order_id));

    return expedidos
      .filter((o) => !alreadyManifestedOrderIds.has(o.id))
      .map((o) => {
        const customer = db.customers.find((c) => c.organization_id === orgId && c.id === o.customer_id);
        const address = db.customer_addresses.find((a) => a.organization_id === orgId && a.id === o.delivery_address_id);
        const shipment = db.shipments.find((s) => s.organization_id === orgId && s.sales_order_id === o.id);
        return {
          ...o,
          customer,
          address,
          shipment,
        };
      });
  }

  static getManifests(orgId: string, filter?: { status?: DeliveryManifestStatus; driverId?: string; vehicleId?: string }): DeliveryManifest[] {
    const db = loadDatabase();
    return db.delivery_manifests.filter((m) => {
      if (m.organization_id !== orgId) return false;
      if (filter?.status && m.status !== filter.status) return false;
      if (filter?.driverId && m.driver_id !== filter.driverId) return false;
      if (filter?.vehicleId && m.vehicle_id !== filter.vehicleId) return false;
      return true;
    });
  }

  static getManifestById(
    orgId: string,
    id: string
  ): (DeliveryManifest & {
    orders: Array<DeliveryManifestOrder & { order?: SalesOrder; customer?: Customer; address?: CustomerAddress; shipment?: Shipment; delivery?: Delivery }>;
    driver?: Driver;
    vehicle?: Vehicle;
    carrier?: Carrier;
  }) | undefined {
    const db = loadDatabase();
    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === id);
    if (!manifest) return undefined;

    const manifestOrders = db.delivery_manifest_orders.filter((mo) => mo.organization_id === orgId && mo.manifest_id === manifest.id);
    const enrichedOrders = manifestOrders.map((mo) => {
      const order = db.sales_orders.find((o) => o.organization_id === orgId && o.id === mo.sales_order_id);
      const customer = order ? db.customers.find((c) => c.organization_id === orgId && c.id === order.customer_id) : undefined;
      const address = order ? db.customer_addresses.find((a) => a.organization_id === orgId && a.id === order.delivery_address_id) : undefined;
      const shipment = db.shipments.find((s) => s.organization_id === orgId && s.sales_order_id === mo.sales_order_id);
      const delivery = db.deliveries.find((d) => d.organization_id === orgId && d.sales_order_id === mo.sales_order_id);
      return {
        ...mo,
        order,
        customer,
        address,
        shipment,
        delivery,
      };
    });

    const driver = manifest.driver_id ? db.drivers.find((d) => d.organization_id === orgId && d.id === manifest.driver_id) : undefined;
    const vehicle = manifest.vehicle_id ? db.vehicles.find((v) => v.organization_id === orgId && v.id === manifest.vehicle_id) : undefined;
    const carrier = manifest.carrier_id ? db.carriers.find((c) => c.organization_id === orgId && c.id === manifest.carrier_id) : undefined;

    return {
      ...manifest,
      orders: enrichedOrders,
      driver,
      vehicle,
      carrier,
    };
  }

  static createManifest(
    orgId: string,
    data: {
      order_ids: string[];
      warehouse_id?: string;
      carrier_id?: string;
      driver_id?: string;
      vehicle_id?: string;
      notes?: string;
    },
    userId?: string
  ): DeliveryManifest {
    const db = loadDatabase();
    if (!data.order_ids || data.order_ids.length === 0) {
      throw new Error('O romaneio deve conter pelo menos um pedido expedido');
    }

    const activeManifestIds = new Set(
      db.delivery_manifests.filter((m) => m.organization_id === orgId && m.status !== 'CANCELADO').map((m) => m.id)
    );
    const existingOrders = db.delivery_manifest_orders.filter((mo) => mo.organization_id === orgId && activeManifestIds.has(mo.manifest_id));
    const busyOrderIds = new Set(existingOrders.map((mo) => mo.sales_order_id));

    let totalWeight = 0;
    let totalValue = 0;

    for (const orderId of data.order_ids) {
      if (busyOrderIds.has(orderId)) {
        throw new Error(`O pedido ${orderId} já está vinculado a um romaneio ativo`);
      }
      const order = db.sales_orders.find((o) => o.organization_id === orgId && o.id === orderId);
      if (!order) {
        throw new Error(`Pedido ${orderId} não encontrado`);
      }
      const shipment = db.shipments.find((s) => s.organization_id === orgId && s.sales_order_id === orderId);
      totalWeight += shipment?.total_weight_kg || 1;
      totalValue += order.total;
    }

    if (data.vehicle_id) {
      const vehicle = db.vehicles.find((v) => v.organization_id === orgId && v.id === data.vehicle_id);
      if (!vehicle) throw new Error('Veículo selecionado não encontrado');
      if (vehicle.status === 'INATIVO' || vehicle.status === 'MANUTENCAO') {
        throw new Error(`Veículo indisponível (Status: ${vehicle.status})`);
      }
      if (totalWeight > vehicle.capacidade_peso_kg) {
        throw new Error(
          `Capacidade de carga excedida! Carga total: ${totalWeight.toFixed(2)}kg, Capacidade do veículo ${vehicle.placa}: ${vehicle.capacidade_peso_kg}kg`
        );
      }
    }

    if (data.driver_id) {
      const driver = db.drivers.find((d) => d.organization_id === orgId && d.id === data.driver_id);
      if (!driver) throw new Error('Motorista selecionado não encontrado');
      if (driver.status === 'INATIVO') {
        throw new Error('Motorista selecionado está inativo');
      }
    }

    const now = new Date().toISOString();
    const manifest: DeliveryManifest = {
      id: `man-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      manifest_number: Database.generateManifestNumber(orgId),
      warehouse_id: data.warehouse_id,
      carrier_id: data.carrier_id,
      driver_id: data.driver_id,
      vehicle_id: data.vehicle_id,
      status: 'RASCUNHO',
      total_orders: data.order_ids.length,
      total_weight_kg: Number(totalWeight.toFixed(2)),
      total_value: Number(totalValue.toFixed(2)),
      notes: data.notes,
      created_by: userId,
      created_at: now,
      updated_at: now,
    };

    db.delivery_manifests.push(manifest);

    for (const orderId of data.order_ids) {
      const shipment = db.shipments.find((s) => s.organization_id === orgId && s.sales_order_id === orderId);
      db.delivery_manifest_orders.push({
        id: `mord-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id: orgId,
        manifest_id: manifest.id,
        sales_order_id: orderId,
        shipment_id: shipment?.id,
        added_at: now,
      });
    }

    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIAR',
      entidade: 'ROMANEIO',
      entidade_id: manifest.id,
      detalhes: `Romaneio ${manifest.manifest_number} criado com ${manifest.total_orders} pedidos (${manifest.total_weight_kg}kg)`,
    });

    return manifest;
  }

  static addOrdersToManifest(orgId: string, manifestId: string, orderIds: string[], userId?: string): DeliveryManifest {
    const db = loadDatabase();
    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === manifestId);
    if (!manifest) throw new Error('Romaneio não encontrado');
    if (manifest.status !== 'RASCUNHO') {
      throw new Error(`Não é possível adicionar pedidos em um romaneio com status ${manifest.status}`);
    }

    const currentOrders = db.delivery_manifest_orders.filter((mo) => mo.organization_id === orgId && mo.manifest_id === manifestId);
    const currentOrderIds = new Set(currentOrders.map((mo) => mo.sales_order_id));

    let addedWeight = 0;
    let addedValue = 0;
    const now = new Date().toISOString();

    for (const orderId of orderIds) {
      if (currentOrderIds.has(orderId)) continue;
      const order = db.sales_orders.find((o) => o.organization_id === orgId && o.id === orderId);
      if (!order) throw new Error(`Pedido ${orderId} não encontrado`);
      const shipment = db.shipments.find((s) => s.organization_id === orgId && s.sales_order_id === orderId);
      const w = shipment?.total_weight_kg || 1;
      addedWeight += w;
      addedValue += order.total;

      db.delivery_manifest_orders.push({
        id: `mord-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id: orgId,
        manifest_id: manifest.id,
        sales_order_id: orderId,
        shipment_id: shipment?.id,
        added_at: now,
      });
    }

    const newTotalWeight = Number((manifest.total_weight_kg + addedWeight).toFixed(2));
    if (manifest.vehicle_id) {
      const vehicle = db.vehicles.find((v) => v.organization_id === orgId && v.id === manifest.vehicle_id);
      if (vehicle && newTotalWeight > vehicle.capacidade_peso_kg) {
        throw new Error(
          `Carga total (${newTotalWeight}kg) ultrapassa a capacidade do veículo ${vehicle.placa} (${vehicle.capacidade_peso_kg}kg)`
        );
      }
    }

    manifest.total_orders = db.delivery_manifest_orders.filter((mo) => mo.organization_id === orgId && mo.manifest_id === manifestId).length;
    manifest.total_weight_kg = newTotalWeight;
    manifest.total_value = Number((manifest.total_value + addedValue).toFixed(2));
    manifest.updated_at = now;

    saveDatabase();
    return manifest;
  }

  static removeOrderFromManifest(orgId: string, manifestId: string, orderId: string, userId?: string): DeliveryManifest {
    const db = loadDatabase();
    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === manifestId);
    if (!manifest) throw new Error('Romaneio não encontrado');
    if (manifest.status !== 'RASCUNHO') {
      throw new Error(`Não é possível remover pedidos em um romaneio com status ${manifest.status}`);
    }

    const orderIdx = db.delivery_manifest_orders.findIndex(
      (mo) => mo.organization_id === orgId && mo.manifest_id === manifestId && mo.sales_order_id === orderId
    );
    if (orderIdx === -1) throw new Error('Pedido não faz parte deste romaneio');

    const order = db.sales_orders.find((o) => o.organization_id === orgId && o.id === orderId);
    const shipment = db.shipments.find((s) => s.organization_id === orgId && s.sales_order_id === orderId);
    const weightToRemove = shipment?.total_weight_kg || 1;
    const valueToRemove = order?.total || 0;

    db.delivery_manifest_orders.splice(orderIdx, 1);

    manifest.total_orders = db.delivery_manifest_orders.filter((mo) => mo.organization_id === orgId && mo.manifest_id === manifestId).length;
    manifest.total_weight_kg = Math.max(0, Number((manifest.total_weight_kg - weightToRemove).toFixed(2)));
    manifest.total_value = Math.max(0, Number((manifest.total_value - valueToRemove).toFixed(2)));
    manifest.updated_at = new Date().toISOString();

    saveDatabase();
    return manifest;
  }

  static assignDriverAndVehicleToManifest(
    orgId: string,
    manifestId: string,
    data: { driver_id?: string; vehicle_id?: string; carrier_id?: string },
    userId?: string
  ): DeliveryManifest {
    const db = loadDatabase();
    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === manifestId);
    if (!manifest) throw new Error('Romaneio não encontrado');
    if (manifest.status === 'EM_ROTA' || manifest.status === 'CONCLUIDO' || manifest.status === 'CANCELADO') {
      throw new Error(`Não é possível reatribuir recursos a um romaneio no status ${manifest.status}`);
    }

    if (data.vehicle_id) {
      const vehicle = db.vehicles.find((v) => v.organization_id === orgId && v.id === data.vehicle_id);
      if (!vehicle) throw new Error('Veículo não encontrado');
      if (vehicle.status === 'INATIVO' || vehicle.status === 'MANUTENCAO') {
        throw new Error(`Veículo indisponível (Status: ${vehicle.status})`);
      }
      if (manifest.total_weight_kg > vehicle.capacidade_peso_kg) {
        throw new Error(
          `Carga do romaneio (${manifest.total_weight_kg}kg) excede a capacidade do veículo (${vehicle.capacidade_peso_kg}kg)`
        );
      }
      manifest.vehicle_id = data.vehicle_id;
    }

    if (data.driver_id) {
      const driver = db.drivers.find((d) => d.organization_id === orgId && d.id === data.driver_id);
      if (!driver) throw new Error('Motorista não encontrado');
      if (driver.status === 'INATIVO') {
        throw new Error('Motorista está inativo');
      }
      manifest.driver_id = data.driver_id;
    }

    if (data.carrier_id !== undefined) {
      manifest.carrier_id = data.carrier_id;
    }

    manifest.updated_at = new Date().toISOString();
    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDITAR',
      entidade: 'ROMANEIO',
      entidade_id: manifest.id,
      detalhes: `Recursos atribuídos ao romaneio ${manifest.manifest_number}`,
    });

    return manifest;
  }

  static closeManifest(orgId: string, manifestId: string, userId?: string): DeliveryManifest {
    const db = loadDatabase();
    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === manifestId);
    if (!manifest) throw new Error('Romaneio não encontrado');
    if (manifest.status !== 'RASCUNHO') {
      throw new Error(`Romaneio já está no status ${manifest.status}`);
    }
    if (manifest.total_orders === 0) {
      throw new Error('Não é possível fechar um romaneio sem pedidos');
    }

    const now = new Date().toISOString();
    manifest.status = 'FECHADO';
    manifest.closed_at = now;
    manifest.updated_at = now;
    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDITAR',
      entidade: 'ROMANEIO',
      entidade_id: manifest.id,
      detalhes: `Romaneio ${manifest.manifest_number} fechado para roteirização`,
    });

    return manifest;
  }

  static cancelManifest(orgId: string, manifestId: string, userId?: string): DeliveryManifest {
    const db = loadDatabase();
    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === manifestId);
    if (!manifest) throw new Error('Romaneio não encontrado');
    if (manifest.status === 'EM_ROTA' || manifest.status === 'CONCLUIDO') {
      throw new Error(`Não é possível cancelar um romaneio no status ${manifest.status}`);
    }

    manifest.status = 'CANCELADO';
    manifest.updated_at = new Date().toISOString();

    const route = db.delivery_routes.find((r) => r.organization_id === orgId && r.manifest_id === manifestId && r.status === 'PLANEJADA');
    if (route) {
      route.status = 'CANCELADA';
      route.updated_at = new Date().toISOString();
    }

    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CANCELAR',
      entidade: 'ROMANEIO',
      entidade_id: manifest.id,
      detalhes: `Romaneio ${manifest.manifest_number} cancelado`,
    });

    return manifest;
  }

  // --- 5. ROTAS, PARADAS E ENTREGAS ---
  static createRouteFromManifest(
    orgId: string,
    manifestId: string,
    data?: {
      driver_id?: string;
      vehicle_id?: string;
      stop_order_ids?: string[];
      notes?: string;
    },
    userId?: string
  ): DeliveryRoute {
    const db = loadDatabase();
    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === manifestId);
    if (!manifest) throw new Error('Romaneio não encontrado');
    if (manifest.status === 'CANCELADO' || manifest.status === 'CONCLUIDO') {
      throw new Error(`Não é possível gerar rota a partir de um romaneio ${manifest.status}`);
    }

    if (manifest.status === 'RASCUNHO') {
      manifest.status = 'FECHADO';
      manifest.closed_at = new Date().toISOString();
    }

    const driverId = data?.driver_id || manifest.driver_id;
    const vehicleId = data?.vehicle_id || manifest.vehicle_id;

    if (!driverId) throw new Error('É necessário definir um motorista para a rota');
    if (!vehicleId) throw new Error('É necessário definir um veículo para a rota');

    const driver = db.drivers.find((d) => d.organization_id === orgId && d.id === driverId);
    if (!driver) throw new Error('Motorista não encontrado');
    if (driver.status === 'EM_ROTA') {
      throw new Error(`Motorista ${driver.nome} já se encontra em rota ativa`);
    }

    const vehicle = db.vehicles.find((v) => v.organization_id === orgId && v.id === vehicleId);
    if (!vehicle) throw new Error('Veículo não encontrado');
    if (vehicle.status === 'EM_ROTA') {
      throw new Error(`Veículo placa ${vehicle.placa} já se encontra em rota ativa`);
    }

    manifest.driver_id = driverId;
    manifest.vehicle_id = vehicleId;

    const manifestOrders = db.delivery_manifest_orders.filter((mo) => mo.organization_id === orgId && mo.manifest_id === manifestId);
    if (manifestOrders.length === 0) {
      throw new Error('Romaneio não possui pedidos associados');
    }

    let orderedSalesOrderIds = manifestOrders.map((mo) => mo.sales_order_id);
    if (data?.stop_order_ids && data.stop_order_ids.length > 0) {
      const setProvided = new Set(data.stop_order_ids);
      const matched = data.stop_order_ids.filter((id) => orderedSalesOrderIds.includes(id));
      const remaining = orderedSalesOrderIds.filter((id) => !setProvided.has(id));
      orderedSalesOrderIds = [...matched, ...remaining];
    }

    const now = new Date().toISOString();
    const route: DeliveryRoute = {
      id: `rot-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      manifest_id: manifest.id,
      driver_id: driverId,
      vehicle_id: vehicleId,
      status: 'PLANEJADA',
      sequencia_total: orderedSalesOrderIds.length,
      notes: data?.notes,
      created_at: now,
      updated_at: now,
    };
    db.delivery_routes.push(route);

    let seq = 1;
    for (const salesOrderId of orderedSalesOrderIds) {
      const order = db.sales_orders.find((o) => o.organization_id === orgId && o.id === salesOrderId);
      if (!order) continue;

      const customerAddress = db.customer_addresses.find((a) => a.organization_id === orgId && a.id === order.delivery_address_id);
      const fallbackAddress: CustomerAddress = customerAddress || {
        id: 'addr-fallback',
        organization_id: orgId,
        customer_id: order.customer_id,
        type: 'ENTREGA',
        is_default: true,
        zip_code: '00000-000',
        street: 'Endereço cadastrado do cliente',
        number: 'S/N',
        neighborhood: 'Centro',
        city: 'Cidade',
        state: 'UF',
        created_at: now,
        updated_at: now,
      };

      const shipment = db.shipments.find((s) => s.organization_id === orgId && s.sales_order_id === salesOrderId);

      let delivery = db.deliveries.find((d) => d.organization_id === orgId && d.sales_order_id === salesOrderId);
      if (!delivery) {
        delivery = {
          id: `del-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          organization_id: orgId,
          sales_order_id: salesOrderId,
          manifest_id: manifest.id,
          carrier_id: manifest.carrier_id,
          driver_id: driverId,
          vehicle_id: vehicleId,
          status: 'AGUARDANDO_ROTA',
          tipo: manifest.carrier_id ? 'TRANSPORTADORA' : 'PROPRIA',
          delivery_address_snapshot: { ...fallbackAddress },
          total_weight_kg: shipment?.total_weight_kg || 1,
          total_value: order.total,
          created_at: now,
          updated_at: now,
        };
        db.deliveries.push(delivery);
      } else {
        delivery.manifest_id = manifest.id;
        delivery.driver_id = driverId;
        delivery.vehicle_id = vehicleId;
        delivery.updated_at = now;
      }

      const stop: RouteStop = {
        id: `stp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        organization_id: orgId,
        route_id: route.id,
        delivery_id: delivery.id,
        ordem_sequencia: seq++,
        status: 'PENDENTE',
        created_at: now,
        updated_at: now,
      };
      db.route_stops.push(stop);
    }

    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIAR',
      entidade: 'ROTA',
      entidade_id: route.id,
      detalhes: `Rota planejada criada para o romaneio ${manifest.manifest_number} com ${route.sequencia_total} paradas`,
    });

    return route;
  }

  static getRoutes(orgId: string, filter?: { status?: DeliveryRouteStatus; driverId?: string }): DeliveryRoute[] {
    const db = loadDatabase();
    return db.delivery_routes.filter((r) => {
      if (r.organization_id !== orgId) return false;
      if (filter?.status && r.status !== filter.status) return false;
      if (filter?.driverId && r.driver_id !== filter.driverId) return false;
      return true;
    });
  }

  static getRouteById(
    orgId: string,
    id: string
  ): (DeliveryRoute & {
    manifest?: DeliveryManifest;
    driver?: Driver;
    vehicle?: Vehicle;
    stops: Array<RouteStop & { delivery?: Delivery & { order?: SalesOrder; customer?: Customer } }>;
  }) | undefined {
    const db = loadDatabase();
    const route = db.delivery_routes.find((r) => r.organization_id === orgId && r.id === id);
    if (!route) return undefined;

    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === route.manifest_id);
    const driver = db.drivers.find((d) => d.organization_id === orgId && d.id === route.driver_id);
    const vehicle = db.vehicles.find((v) => v.organization_id === orgId && v.id === route.vehicle_id);

    const stops = db.route_stops
      .filter((s) => s.organization_id === orgId && s.route_id === route.id)
      .sort((a, b) => a.ordem_sequencia - b.ordem_sequencia)
      .map((stop) => {
        const delivery = db.deliveries.find((d) => d.organization_id === orgId && d.id === stop.delivery_id);
        let enrichedDelivery: any = delivery;
        if (delivery) {
          const order = db.sales_orders.find((o) => o.organization_id === orgId && o.id === delivery.sales_order_id);
          const customer = order ? db.customers.find((c) => c.organization_id === orgId && c.id === order.customer_id) : undefined;
          enrichedDelivery = {
            ...delivery,
            order,
            customer,
          };
        }
        return {
          ...stop,
          delivery: enrichedDelivery,
        };
      });

    return {
      ...route,
      manifest,
      driver,
      vehicle,
      stops,
    };
  }

  static reorderRouteStops(orgId: string, routeId: string, stopIdsInOrder: string[], userId?: string): RouteStop[] {
    const db = loadDatabase();
    const route = db.delivery_routes.find((r) => r.organization_id === orgId && r.id === routeId);
    if (!route) throw new Error('Rota não encontrada');
    if (route.status === 'CONCLUIDA' || route.status === 'CANCELADA') {
      throw new Error(`Não é possível reordenar paradas de uma rota ${route.status}`);
    }

    const stops = db.route_stops.filter((s) => s.organization_id === orgId && s.route_id === routeId);
    const mapStops = new Map(stops.map((s) => [s.id, s]));

    let seq = 1;
    for (const stopId of stopIdsInOrder) {
      const stop = mapStops.get(stopId);
      if (stop) {
        stop.ordem_sequencia = seq++;
        stop.updated_at = new Date().toISOString();
      }
    }

    saveDatabase();
    return db.route_stops
      .filter((s) => s.organization_id === orgId && s.route_id === routeId)
      .sort((a, b) => a.ordem_sequencia - b.ordem_sequencia);
  }

  static startRoute(orgId: string, routeId: string, userId?: string): DeliveryRoute {
    const db = loadDatabase();
    const route = db.delivery_routes.find((r) => r.organization_id === orgId && r.id === routeId);
    if (!route) throw new Error('Rota não encontrada');
    if (route.status !== 'PLANEJADA') {
      throw new Error(`A rota já foi iniciada ou finalizada (Status atual: ${route.status})`);
    }

    const now = new Date().toISOString();
    route.status = 'EM_ROTA';
    route.started_at = now;
    route.updated_at = now;

    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === route.manifest_id);
    if (manifest) {
      manifest.status = 'EM_ROTA';
      manifest.dispatched_at = now;
      manifest.updated_at = now;
    }

    const driver = db.drivers.find((d) => d.organization_id === orgId && d.id === route.driver_id);
    if (driver) {
      driver.status = 'EM_ROTA';
      driver.updated_at = now;
    }

    const vehicle = db.vehicles.find((v) => v.organization_id === orgId && v.id === route.vehicle_id);
    if (vehicle) {
      vehicle.status = 'EM_ROTA';
      vehicle.updated_at = now;
    }

    const stops = db.route_stops.filter((s) => s.organization_id === orgId && s.route_id === routeId);
    for (const stop of stops) {
      const delivery = db.deliveries.find((d) => d.organization_id === orgId && d.id === stop.delivery_id);
      if (delivery && delivery.status === 'AGUARDANDO_ROTA') {
        delivery.status = 'EM_ROTA';
        delivery.dispatched_at = now;
        delivery.updated_at = now;
      }
    }

    if (stops.length > 0) {
      const sortedStops = stops.sort((a, b) => a.ordem_sequencia - b.ordem_sequencia);
      sortedStops[0].status = 'EM_ANDAMENTO';
      sortedStops[0].chegada_em = now;
      sortedStops[0].updated_at = now;
    }

    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDITAR',
      entidade: 'ROTA',
      entidade_id: route.id,
      detalhes: `Saída para entrega realizada: Rota ${route.id} em andamento`,
    });

    return route;
  }

  static finishRoute(orgId: string, routeId: string, userId?: string): DeliveryRoute {
    const db = loadDatabase();
    const route = db.delivery_routes.find((r) => r.organization_id === orgId && r.id === routeId);
    if (!route) throw new Error('Rota não encontrada');
    if (route.status !== 'EM_ROTA') {
      throw new Error(`A rota não está em trânsito (Status: ${route.status})`);
    }

    const now = new Date().toISOString();
    route.status = 'CONCLUIDA';
    route.finished_at = now;
    route.updated_at = now;

    const driver = db.drivers.find((d) => d.organization_id === orgId && d.id === route.driver_id);
    if (driver) {
      driver.status = 'DISPONIVEL';
      driver.updated_at = now;
    }

    const vehicle = db.vehicles.find((v) => v.organization_id === orgId && v.id === route.vehicle_id);
    if (vehicle) {
      vehicle.status = 'DISPONIVEL';
      vehicle.updated_at = now;
    }

    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === route.manifest_id);
    if (manifest) {
      const stops = db.route_stops.filter((s) => s.organization_id === orgId && s.route_id === routeId);
      const allCompleted = stops.every((s) => s.status === 'ENTREGUE' || s.status === 'OCORRENCIA' || s.status === 'CANCELADA');
      if (allCompleted) {
        manifest.status = 'CONCLUIDO';
        manifest.completed_at = now;
        manifest.updated_at = now;
      }
    }

    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDITAR',
      entidade: 'ROTA',
      entidade_id: route.id,
      detalhes: `Rota finalizada com sucesso. Motorista e veículo liberados`,
    });

    return route;
  }

  // --- 6. OPERAÇÃO DE ENTREGAS, MOTORISTA & COMPROVANTES ---
  static getDriverActiveRoute(
    orgId: string,
    driverIdOrUserId: string
  ): (DeliveryRoute & {
    manifest?: DeliveryManifest;
    stops: Array<RouteStop & { delivery?: Delivery & { order?: SalesOrder; customer?: Customer; proofs: DeliveryProof[]; occurrences: DeliveryOccurrence[] } }>;
  }) | undefined {
    const db = loadDatabase();
    const driver = db.drivers.find(
      (d) => d.organization_id === orgId && (d.id === driverIdOrUserId || d.user_id === driverIdOrUserId)
    );
    const resolvedDriverId = driver ? driver.id : driverIdOrUserId;

    const activeRoute = db.delivery_routes.find(
      (r) => r.organization_id === orgId && r.driver_id === resolvedDriverId && (r.status === 'EM_ROTA' || r.status === 'PLANEJADA')
    );
    if (!activeRoute) return undefined;

    const manifest = db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === activeRoute.manifest_id);
    const stops = db.route_stops
      .filter((s) => s.organization_id === orgId && s.route_id === activeRoute.id)
      .sort((a, b) => a.ordem_sequencia - b.ordem_sequencia)
      .map((stop) => {
        const delivery = db.deliveries.find((d) => d.organization_id === orgId && d.id === stop.delivery_id);
        let enrichedDelivery: any = undefined;
        if (delivery) {
          const order = db.sales_orders.find((o) => o.organization_id === orgId && o.id === delivery.sales_order_id);
          const customer = order ? db.customers.find((c) => c.organization_id === orgId && c.id === order.customer_id) : undefined;
          const proofs = db.delivery_proofs.filter((p) => p.organization_id === orgId && p.delivery_id === delivery.id);
          const occurrences = db.delivery_occurrences.filter((o) => o.organization_id === orgId && o.delivery_id === delivery.id);
          enrichedDelivery = {
            ...delivery,
            order,
            customer,
            proofs,
            occurrences,
          };
        }
        return {
          ...stop,
          delivery: enrichedDelivery,
        };
      });

    return {
      ...activeRoute,
      manifest,
      stops,
    };
  }

  static updateStopStatus(orgId: string, stopId: string, status: RouteStopStatus, observacoes?: string, userId?: string): RouteStop {
    const db = loadDatabase();
    const stop = db.route_stops.find((s) => s.organization_id === orgId && s.id === stopId);
    if (!stop) throw new Error('Parada não encontrada');

    const now = new Date().toISOString();
    stop.status = status;
    if (status === 'EM_ANDAMENTO' && !stop.chegada_em) stop.chegada_em = now;
    if (status === 'ENTREGUE' || status === 'OCORRENCIA') stop.concluida_em = now;
    if (observacoes) stop.observacoes = observacoes;
    stop.updated_at = now;

    saveDatabase();
    return stop;
  }

  static confirmDelivery(
    orgId: string,
    deliveryId: string,
    proof: {
      tipo: ProofType;
      recebedor_nome: string;
      recebedor_documento: string;
      foto_url?: string;
      assinatura_url?: string;
      observacoes?: string;
    },
    idempotencyKey?: string,
    userId?: string
  ): Delivery {
    const db = loadDatabase();
    const delivery = db.deliveries.find((d) => d.organization_id === orgId && d.id === deliveryId);
    if (!delivery) throw new Error('Entrega não encontrada');

    if (idempotencyKey && delivery.idempotency_key === idempotencyKey && delivery.status === 'ENTREGUE') {
      return delivery;
    }

    if (delivery.status === 'ENTREGUE') {
      return delivery;
    }

    const now = new Date().toISOString();

    // REGRA ABSOLUTA (Seções 42 e 43): A ENTREGA NÃO GERA MOVIMENTAÇÃO DE ESTOQUE!
    // A baixa física real ocorreu na Fase 5 (Expedição).
    delivery.status = 'ENTREGUE';
    delivery.delivered_at = now;
    delivery.idempotency_key = idempotencyKey;
    delivery.updated_at = now;

    const deliveryProof: DeliveryProof = {
      id: `prf-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      delivery_id: delivery.id,
      tipo: proof.tipo,
      recebedor_nome: proof.recebedor_nome,
      recebedor_documento: proof.recebedor_documento,
      foto_url: proof.foto_url,
      assinatura_url: proof.assinatura_url,
      observacoes: proof.observacoes,
      recorded_at: now,
      created_by: userId,
    };
    db.delivery_proofs.push(deliveryProof);

    const attemptsCount = db.delivery_attempts.filter((a) => a.organization_id === orgId && a.delivery_id === delivery.id).length;
    db.delivery_attempts.push({
      id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      delivery_id: delivery.id,
      tentativa_numero: attemptsCount + 1,
      status_resultado: 'SUCESSO',
      data_tentativa: now,
      observacoes: `Entrega realizada para ${proof.recebedor_nome} (Doc: ${proof.recebedor_documento})`,
    });

    const stop = db.route_stops.find((s) => s.organization_id === orgId && s.delivery_id === delivery.id);
    if (stop) {
      stop.status = 'ENTREGUE';
      stop.concluida_em = now;
      stop.updated_at = now;

      const routeStops = db.route_stops
        .filter((s) => s.organization_id === orgId && s.route_id === stop.route_id)
        .sort((a, b) => a.ordem_sequencia - b.ordem_sequencia);
      const nextStop = routeStops.find((s) => s.ordem_sequencia > stop.ordem_sequencia && s.status === 'PENDENTE');
      if (nextStop) {
        nextStop.status = 'EM_ANDAMENTO';
        nextStop.chegada_em = now;
        nextStop.updated_at = now;
      }
    }

    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDITAR',
      entidade: 'ENTREGA',
      entidade_id: delivery.id,
      detalhes: `Entrega confirmada com sucesso para ${proof.recebedor_nome} (Tipo: ${proof.tipo})`,
    });

    return delivery;
  }

  static recordDeliveryOccurrence(
    orgId: string,
    deliveryId: string,
    occurrence: {
      tipo: OccurrenceType;
      descricao: string;
      foto_url?: string;
      route_stop_id?: string;
    },
    userId?: string
  ): DeliveryOccurrence {
    const db = loadDatabase();
    const delivery = db.deliveries.find((d) => d.organization_id === orgId && d.id === deliveryId);
    if (!delivery) throw new Error('Entrega não encontrada');

    const now = new Date().toISOString();

    const deliveryOccurrence: DeliveryOccurrence = {
      id: `occ-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      delivery_id: delivery.id,
      route_stop_id: occurrence.route_stop_id,
      tipo: occurrence.tipo,
      descricao: occurrence.descricao,
      foto_url: occurrence.foto_url,
      recorded_at: now,
      created_by: userId,
    };
    db.delivery_occurrences.push(deliveryOccurrence);

    delivery.status = 'OCORRENCIA';
    delivery.updated_at = now;

    const attemptsCount = db.delivery_attempts.filter((a) => a.organization_id === orgId && a.delivery_id === delivery.id).length;
    db.delivery_attempts.push({
      id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      delivery_id: delivery.id,
      tentativa_numero: attemptsCount + 1,
      status_resultado: 'FALHA',
      occurrence_id: deliveryOccurrence.id,
      data_tentativa: now,
      observacoes: `${occurrence.tipo}: ${occurrence.descricao}`,
    });

    const stop = occurrence.route_stop_id
      ? db.route_stops.find((s) => s.organization_id === orgId && s.id === occurrence.route_stop_id)
      : db.route_stops.find((s) => s.organization_id === orgId && s.delivery_id === delivery.id);

    if (stop) {
      stop.status = 'OCORRENCIA';
      stop.concluida_em = now;
      stop.observacoes = `${occurrence.tipo}: ${occurrence.descricao}`;
      stop.updated_at = now;

      const routeStops = db.route_stops
        .filter((s) => s.organization_id === orgId && s.route_id === stop.route_id)
        .sort((a, b) => a.ordem_sequencia - b.ordem_sequencia);
      const nextStop = routeStops.find((s) => s.ordem_sequencia > stop.ordem_sequencia && s.status === 'PENDENTE');
      if (nextStop) {
        nextStop.status = 'EM_ANDAMENTO';
        nextStop.chegada_em = now;
        nextStop.updated_at = now;
      }
    }

    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'CRIAR',
      entidade: 'OCORRENCIA',
      entidade_id: deliveryOccurrence.id,
      detalhes: `Ocorrência registrada na entrega: ${occurrence.tipo} - ${occurrence.descricao}`,
    });

    return deliveryOccurrence;
  }

  static rescheduleDelivery(orgId: string, deliveryId: string, novaData: string, motivo?: string, userId?: string): Delivery {
    const db = loadDatabase();
    const delivery = db.deliveries.find((d) => d.organization_id === orgId && d.id === deliveryId);
    if (!delivery) throw new Error('Entrega não encontrada');

    delivery.status = 'AGUARDANDO_ROTA';
    delivery.estimated_delivery_date = novaData;
    delivery.updated_at = new Date().toISOString();

    saveDatabase();

    const author = userId ? Database.getUserById(userId) || { id: userId, nome: 'Usuário' } : { id: 'sys', nome: 'Sistema' };
    Database.logAudit({
      organization_id: orgId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'EDITAR',
      entidade: 'ENTREGA',
      entidade_id: delivery.id,
      detalhes: `Entrega reagendada para ${novaData}. Motivo: ${motivo || 'Solicitação operacional'}`,
    });

    return delivery;
  }

  static getDeliveries(orgId: string, filter?: { status?: DeliveryStatus; salesOrderId?: string; manifestId?: string }): Delivery[] {
    const db = loadDatabase();
    return db.deliveries.filter((d) => {
      if (d.organization_id !== orgId) return false;
      if (filter?.status && d.status !== filter.status) return false;
      if (filter?.salesOrderId && d.sales_order_id !== filter.salesOrderId) return false;
      if (filter?.manifestId && d.manifest_id !== filter.manifestId) return false;
      return true;
    });
  }

  static getDeliveryById(
    orgId: string,
    id: string
  ): (Delivery & {
    order?: SalesOrder;
    customer?: Customer;
    manifest?: DeliveryManifest;
    driver?: Driver;
    vehicle?: Vehicle;
    proofs: DeliveryProof[];
    occurrences: DeliveryOccurrence[];
    attempts: DeliveryAttempt[];
  }) | undefined {
    const db = loadDatabase();
    const delivery = db.deliveries.find((d) => d.organization_id === orgId && d.id === id);
    if (!delivery) return undefined;

    const order = db.sales_orders.find((o) => o.organization_id === orgId && o.id === delivery.sales_order_id);
    const customer = order ? db.customers.find((c) => c.organization_id === orgId && c.id === order.customer_id) : undefined;
    const manifest = delivery.manifest_id ? db.delivery_manifests.find((m) => m.organization_id === orgId && m.id === delivery.manifest_id) : undefined;
    const driver = delivery.driver_id ? db.drivers.find((d) => d.organization_id === orgId && d.id === delivery.driver_id) : undefined;
    const vehicle = delivery.vehicle_id ? db.vehicles.find((v) => v.organization_id === orgId && v.id === delivery.vehicle_id) : undefined;
    const proofs = db.delivery_proofs.filter((p) => p.organization_id === orgId && p.delivery_id === delivery.id);
    const occurrences = db.delivery_occurrences.filter((o) => o.organization_id === orgId && o.delivery_id === delivery.id);
    const attempts = db.delivery_attempts.filter((a) => a.organization_id === orgId && a.delivery_id === delivery.id);

    return {
      ...delivery,
      order,
      customer,
      manifest,
      driver,
      vehicle,
      proofs,
      occurrences,
      attempts,
    };
  }

  // --- 7. DASHBOARD LOGÍSTICO CONSOLIDADO (DADOS 100% REAIS) ---
  static getLogisticsDashboard(orgId: string) {
    const db = loadDatabase();
    const todayStr = new Date().toISOString().substring(0, 10);

    const eligibleOrders = Database.getEligibleOrdersForLogistics(orgId);
    const manifests = db.delivery_manifests.filter((m) => m.organization_id === orgId);
    const routes = db.delivery_routes.filter((r) => r.organization_id === orgId);
    const drivers = db.drivers.filter((d) => d.organization_id === orgId);
    const vehicles = db.vehicles.filter((v) => v.organization_id === orgId);
    const deliveries = db.deliveries.filter((d) => d.organization_id === orgId);
    const occurrences = db.delivery_occurrences.filter((o) => o.organization_id === orgId);

    const romaneiosRascunho = manifests.filter((m) => m.status === 'RASCUNHO').length;
    const romaneiosFechados = manifests.filter((m) => m.status === 'FECHADO').length;
    const romaneiosEmRota = manifests.filter((m) => m.status === 'EM_ROTA').length;
    const romaneiosConcluidosHoje = manifests.filter((m) => m.status === 'CONCLUIDO' && m.completed_at?.startsWith(todayStr)).length;

    const rotasPlanejadas = routes.filter((r) => r.status === 'PLANEJADA').length;
    const rotasEmAndamento = routes.filter((r) => r.status === 'EM_ROTA').length;
    const rotasConcluidasHoje = routes.filter((r) => r.status === 'CONCLUIDA' && r.finished_at?.startsWith(todayStr)).length;

    const motoristasDisponiveis = drivers.filter((d) => d.status === 'DISPONIVEL').length;
    const motoristasEmRota = drivers.filter((d) => d.status === 'EM_ROTA').length;
    const veiculosDisponiveis = vehicles.filter((v) => v.status === 'DISPONIVEL').length;
    const veiculosEmRota = vehicles.filter((v) => v.status === 'EM_ROTA').length;

    const entregasRealizadasHoje = deliveries.filter((d) => d.status === 'ENTREGUE' && d.delivered_at?.startsWith(todayStr)).length;
    const totalEntregasConcluidas = deliveries.filter((d) => d.status === 'ENTREGUE').length;
    const totalOcorrencias = occurrences.length;
    const totalFinalizadas = totalEntregasConcluidas + totalOcorrencias;
    const taxaSucesso = totalFinalizadas > 0 ? Number(((totalEntregasConcluidas / totalFinalizadas) * 100).toFixed(1)) : 100;

    return {
      pedidosAguardandoLogistica: eligibleOrders.length,
      romaneiosRascunho,
      romaneiosFechados,
      romaneiosEmRota,
      romaneiosConcluidosHoje,
      totalRomaneios: manifests.length,
      rotasPlanejadas,
      rotasEmAndamento,
      rotasConcluidasHoje,
      totalRotas: routes.length,
      motoristasDisponiveis,
      motoristasEmRota,
      totalMotoristas: drivers.length,
      veiculosDisponiveis,
      veiculosEmRota,
      totalVeiculos: vehicles.length,
      entregasRealizadasHoje,
      totalEntregasConcluidas,
      ocorrenciasAbertas: deliveries.filter((d) => d.status === 'OCORRENCIA').length,
      totalOcorrencias,
      taxaSucesso,
    };
  }

  // --------------------------------------------------------------------------
  // FASE 7 — MÓDULO FINANCEIRO, FATURAMENTO E RELATÓRIOS GERENCIAIS
  // --------------------------------------------------------------------------
  static getDbInstance() {
    return loadDatabase();
  }

  static saveDbInstance() {
    saveDatabase();
  }

  // Condições de Pagamento
  static getPaymentTerms(orgId: string) { return FinancialService.getPaymentTerms(orgId); }
  static getPaymentTermById(orgId: string, id: string) { return FinancialService.getPaymentTermById(orgId, id); }
  static createPaymentTerm(orgId: string, data: any, userId: string) { return FinancialService.createPaymentTerm(orgId, data, userId); }
  static updatePaymentTerm(orgId: string, id: string, data: any, userId: string) { return FinancialService.updatePaymentTerm(orgId, id, data, userId); }
  static disablePaymentTerm(orgId: string, id: string, userId: string) { return FinancialService.disablePaymentTerm(orgId, id, userId); }
  static calculateInstallments(total: number, term: any, baseDate?: string) { return FinancialService.calculateInstallments(total, term, baseDate); }

  // Contas a Receber
  static generateReceivableNumber(orgId: string) { return FinancialService.generateReceivableNumber(orgId); }
  static getAccountsReceivable(orgId: string, filters?: any) { return FinancialService.getAccountsReceivable(orgId, filters); }
  static getAccountReceivableById(orgId: string, id: string) { return FinancialService.getAccountReceivableById(orgId, id); }
  static createAccountReceivable(orgId: string, data: any, userId: string) { return FinancialService.createAccountReceivable(orgId, data, userId); }
  static generateReceivablesFromSalesOrder(orgId: string, orderId: string, userId: string, paymentTermId?: string) { return FinancialService.generateReceivablesFromSalesOrder(orgId, orderId, userId, paymentTermId); }
  static cancelAccountReceivable(orgId: string, id: string, reason: string, userId: string) { return FinancialService.cancelAccountReceivable(orgId, id, reason, userId); }

  // Recebimentos
  static recordReceivablePayment(orgId: string, data: any, userId: string) { return FinancialService.recordReceivablePayment(orgId, data, userId); }
  static reverseReceivablePayment(orgId: string, paymentId: string, reason: string, userId: string) { return FinancialService.reverseReceivablePayment(orgId, paymentId, reason, userId); }

  // Contas a Pagar
  static generatePayableNumber(orgId: string) { return FinancialService.generatePayableNumber(orgId); }
  static getAccountsPayable(orgId: string, filters?: any) { return FinancialService.getAccountsPayable(orgId, filters); }
  static getAccountPayableById(orgId: string, id: string) { return FinancialService.getAccountPayableById(orgId, id); }
  static createAccountPayable(orgId: string, data: any, userId: string) { return FinancialService.createAccountPayable(orgId, data, userId); }
  static generatePayablesFromPurchaseOrder(orgId: string, purchaseOrderId: string, userId: string, paymentTermId?: string) { return FinancialService.generatePayablesFromPurchaseOrder(orgId, purchaseOrderId, userId, paymentTermId); }
  static cancelAccountPayable(orgId: string, id: string, reason: string, userId: string) { return FinancialService.cancelAccountPayable(orgId, id, reason, userId); }

  // Pagamentos de Contas a Pagar
  static recordPayablePayment(orgId: string, data: any, userId: string) { return FinancialService.recordPayablePayment(orgId, data, userId); }
  static reversePayablePayment(orgId: string, paymentId: string, reason: string, userId: string) { return FinancialService.reversePayablePayment(orgId, paymentId, reason, userId); }

  // Despesas Operacionais
  static getExpenses(orgId: string, filters?: any) { return FinancialService.getExpenses(orgId, filters); }
  static getExpenseById(orgId: string, id: string) { return FinancialService.getExpenseById(orgId, id); }
  static createExpense(orgId: string, data: any, userId: string) { return FinancialService.createExpense(orgId, data, userId); }
  static payExpense(orgId: string, expenseId: string, paymentMethod: any, paymentDate: string, userId: string) { return FinancialService.payExpense(orgId, expenseId, paymentMethod, paymentDate, userId); }
  static cancelExpense(orgId: string, expenseId: string, reason: string, userId: string) { return FinancialService.cancelExpense(orgId, expenseId, reason, userId); }

  // Categorias Financeiras & Centros de Custo
  static getFinancialCategories(orgId: string) { return FinancialService.getFinancialCategories(orgId); }
  static createFinancialCategory(orgId: string, data: any, userId: string) { return FinancialService.createFinancialCategory(orgId, data, userId); }
  static getCostCenters(orgId: string) { return FinancialService.getCostCenters(orgId); }
  static createCostCenter(orgId: string, data: any, userId: string) { return FinancialService.createCostCenter(orgId, data, userId); }

  // Comissões de Vendedores
  static getCommissionRules(orgId: string) { return FinancialService.getCommissionRules(orgId); }
  static createCommissionRule(orgId: string, data: any, userId: string) { return FinancialService.createCommissionRule(orgId, data, userId); }
  static getCommissions(orgId: string, filters?: any) { return FinancialService.getCommissions(orgId, filters); }
  static calculateOrderCommission(orgId: string, orderId: string, userId: string) { return FinancialService.calculateOrderCommission(orgId, orderId, userId); }
  static calculatePaymentCommission(orgId: string, receivableId: string, paymentAmount: number, userId: string) { return FinancialService.calculatePaymentCommission(orgId, receivableId, paymentAmount, userId); }
  static payCommission(orgId: string, commissionId: string, userId: string) { return FinancialService.payCommission(orgId, commissionId, userId); }
  static cancelOrderCommissions(orgId: string, orderId: string, userId: string) { return FinancialService.cancelOrderCommissions(orgId, orderId, userId); }

  // Custo de Produtos & Margem
  static recordProductCostHistory(orgId: string, data: any, userId: string) { return FinancialService.recordProductCostHistory(orgId, data, userId); }
  static getProductCostHistory(orgId: string, productId: string) { return FinancialService.getProductCostHistory(orgId, productId); }
  static calculateOrderMargin(orgId: string, orderId: string) { return FinancialService.calculateOrderMargin(orgId, orderId); }

  // Fluxo de Caixa, Inadimplência & Dashboard
  static getCashFlow(orgId: string, startDate?: string, endDate?: string) { return FinancialService.getCashFlow(orgId, startDate, endDate); }
  static getDefaultingCustomers(orgId: string) { return FinancialService.getDefaultingCustomers(orgId); }
  static getFinancialDashboard(orgId: string, period?: string, customStart?: string, customEnd?: string) { return FinancialService.getFinancialDashboard(orgId, period, customStart, customEnd); }

  // Relatórios Gerenciais
  static getFinancialSalesReport(orgId: string, filters?: any) { return FinancialService.getSalesReport(orgId, filters); }
  static getPurchasesReport(orgId: string, filters?: any) { return FinancialService.getPurchasesReport(orgId, filters); }
  static getMarginsReport(orgId: string, filters?: any) { return FinancialService.getMarginsReport(orgId, filters); }
  static getCustomersFinancialReport(orgId: string, filters?: any) { return FinancialService.getCustomersFinancialReport(orgId, filters); }
  static getSellersPerformanceReport(orgId: string, filters?: any) { return FinancialService.getSellersPerformanceReport(orgId, filters); }

  // --------------------------------------------------------------------------
  // SUPER ADMIN SAAS — GESTÃO DE PLANOS & DISTRIBUIDORAS
  // --------------------------------------------------------------------------
  static getSaaSPlans() { return SaaSService.getPlans(); }
  static getSaaSPlanById(id: string) { return SaaSService.getPlanById(id); }
  static saveSaaSPlan(data: any) { return SaaSService.savePlan(data); }
  static getTenants(filters?: any) { return SaaSService.getTenants(filters); }
  static getTenantById(id: string) { return SaaSService.getTenantById(id); }
  static createTenantWithAdmin(data: any) { return SaaSService.createTenantWithAdmin(data); }
  static updateTenant(id: string, data: any) { return SaaSService.updateTenant(id, data); }
  static updateTenantStatus(id: string, status: SubscriptionStatus) { return SaaSService.updateTenantStatus(id, status); }
  static getSaaSMetrics() { return SaaSService.getSaaSMetrics(); }
  static ensureSuperAdmin() { return SaaSService.ensureSuperAdmin(); }
  static checkModuleAccess(orgId: string, moduleKey: SaaSModuleKey) { return SaaSService.checkModuleAccess(orgId, moduleKey); }

  // --------------------------------------------------------------------------
  // SUPER ADMIN SAAS — SIMULADOR DE PRECIFICAÇÃO & GERADOR DE ORÇAMENTOS
  // --------------------------------------------------------------------------
  static calculateSaaSPricing(params: PricingCalculationParams) { return SaaSPricingService.calculatePricing(params); }
  static createSaaSQuote(data: CreateQuoteInput, author: string) { return SaaSPricingService.createQuote(data, author); }
  static getSaaSQuotes(filters?: { status?: string; search?: string }) { return SaaSPricingService.getQuotes(filters); }
  static getSaaSQuoteById(id: string) { return SaaSPricingService.getQuoteById(id); }
  static updateSaaSQuote(id: string, data: any, author: string) { return SaaSPricingService.updateQuote(id, data, author); }
  static updateSaaSQuoteStatus(id: string, status: QuoteStatus, author: string) { return SaaSPricingService.updateQuoteStatus(id, status, author); }
  static deleteSaaSQuote(id: string, author?: string) { return SaaSPricingService.deleteQuote(id, author); }
  static convertSaaSQuoteToTenant(quoteId: string, adminData: { name?: string; email?: string; password?: string; telefone?: string }, author: string) { return SaaSPricingService.convertQuoteToTenant(quoteId, adminData, author); }
  static getSaaSQuoteMetrics() { return SaaSPricingService.getQuoteMetrics(); }

  // --------------------------------------------------------------------------
  // SUPER ADMIN SAAS — RECURSOS AVANÇADOS (UPSELL, HEALTH SCORE, BROADCASTS, IMPERSONAÇÃO)
  // --------------------------------------------------------------------------
  static getSaaSUpsellAlerts() { return SaaSAdvancedService.getUpsellAlerts(); }
  static getSaaSUpsellMetrics() { return SaaSAdvancedService.getUpsellMetrics(); }
  static getSaaSTenantHealthScores() { return SaaSAdvancedService.getTenantHealthScores(); }
  static getSaaSTenantHealthMetrics() { return SaaSAdvancedService.getHealthMetrics(); }
  static getSaaSBroadcasts(filters?: { activeOnly?: boolean; targetPlan?: string }) { return SaaSAdvancedService.getBroadcasts(filters); }
  static createSaaSBroadcast(data: any, author: any) { return SaaSAdvancedService.createBroadcast(data, author); }
  static updateSaaSBroadcast(id: string, data: any, author: any) { return SaaSAdvancedService.updateBroadcast(id, data, author); }
  static toggleSaaSBroadcast(id: string, is_active: boolean, author: any) { return SaaSAdvancedService.toggleBroadcast(id, is_active, author); }
  static deleteSaaSBroadcast(id: string, author?: any) { return SaaSAdvancedService.deleteBroadcast(id, author); }
  static impersonateTenant(tenantId: string, superAdminUser: any) { return SaaSAdvancedService.impersonateTenant(tenantId, superAdminUser); }
  static stopImpersonation(superAdminUserId: string) { return SaaSAdvancedService.stopImpersonation(superAdminUserId); }

  // Gestão de Senhas e Backup de Credenciais
  static changeSuperAdminPassword(newPassword: string, currentPassword?: string, superAdminId?: string) { return SaaSService.changeSuperAdminPassword(newPassword, currentPassword, superAdminId); }
  static resetTenantAdminPassword(tenantId: string, newPassword: string, author: { id: string; nome: string }) { return SaaSService.resetTenantAdminPassword(tenantId, newPassword, author); }
  static exportTenantCredentials() { return SaaSService.exportTenantCredentials(); }
  static reloadDatabaseFromDisk() { inMemoryData = null; return loadDatabase(); }

  // --------------------------------------------------------------------------
  // PORTAL DO COLABORADOR MOBILE (SCANNER, AVARIAS, PRODUTIVIDADE)
  // --------------------------------------------------------------------------
  static getDamageRecords(orgId: string): DamageRecord[] {
    const db = loadDatabase();
    return (db.damage_records || []).filter(d => d.organization_id === orgId);
  }

  static registerDamageRecord(orgId: string, data: {
    product_id: string;
    warehouse_id: string;
    location_id?: string;
    quantidade: number;
    motivo: string;
    observacao?: string;
    foto_base64?: string;
    user_id: string;
    user_nome: string;
  }): DamageRecord {
    const db = loadDatabase();
    if (!db.damage_records) db.damage_records = [];

    const product = db.products.find(p => p.id === data.product_id && p.organization_id === orgId);
    if (!product) throw new Error('Produto não encontrado');

    const warehouse = db.warehouses.find(w => w.id === data.warehouse_id && w.organization_id === orgId);
    if (!warehouse) throw new Error('Depósito não encontrado');

    let locationCodigo: string | undefined;
    if (data.location_id) {
      const loc = db.warehouse_locations.find(l => l.id === data.location_id && l.organization_id === orgId);
      locationCodigo = loc?.codigo;
    }

    // Registra a baixa física no estoque
    if (data.location_id) {
      try {
        Database.recordStockMovement({
          organization_id: orgId,
          product_id: data.product_id,
          warehouse_id: data.warehouse_id,
          location_id: data.location_id,
          tipo: 'AJUSTE_SAIDA',
          quantidade: data.quantidade,
          motivo: `AVARIA: ${data.motivo}`,
          observacao: data.observacao,
          user_id: data.user_id,
          user_nome: data.user_nome,
        });
      } catch (err) {
        console.warn('Aviso: Movimentação de estoque ao registrar avaria:', err);
      }
    }

    const newRecord: DamageRecord = {
      id: `dmg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      organization_id: orgId,
      product_id: data.product_id,
      product_nome: product.nome,
      sku: product.sku,
      warehouse_id: data.warehouse_id,
      warehouse_nome: warehouse.nome,
      location_id: data.location_id,
      location_codigo: locationCodigo,
      quantidade: data.quantidade,
      motivo: data.motivo,
      observacao: data.observacao,
      foto_base64: data.foto_base64,
      user_id: data.user_id,
      user_nome: data.user_nome,
      created_at: new Date().toISOString(),
    };

    db.damage_records.unshift(newRecord);
    saveDatabase();
    return newRecord;
  }

  static findProductByCode(orgId: string, code: string) {
    const db = loadDatabase();
    const cleanCode = code.trim().toLowerCase();
    
    const product = db.products.find(p => 
      p.organization_id === orgId && 
      (p.sku.toLowerCase() === cleanCode || 
       p.id.toLowerCase() === cleanCode || 
       (p.codigo_barras && p.codigo_barras.toLowerCase() === cleanCode) ||
       p.nome.toLowerCase().includes(cleanCode))
    );

    if (!product) return null;

    // Busca saldos e localizações
    const balances = db.stock_balances.filter(b => b.organization_id === orgId && b.product_id === product.id);
    const enrichedBalances = balances.map(b => {
      const wh = db.warehouses.find(w => w.id === b.warehouse_id && w.organization_id === orgId);
      const loc = db.warehouse_locations.find(l => l.id === b.location_id && l.organization_id === orgId);
      return {
        ...b,
        warehouse_nome: wh ? wh.nome : 'Depósito',
        location_codigo: loc ? loc.codigo : 'N/A',
        location_nome: loc ? loc.nome : 'N/A',
        location_tipo: loc ? loc.tipo : 'armazenagem',
      };
    });

    const category = product.categoria_id ? db.categories.find(c => c.id === product.categoria_id && c.organization_id === orgId) : null;

    const totalQuantity = enrichedBalances.reduce((sum, b) => sum + (b.quantity || 0), 0);
    const totalReserved = enrichedBalances.reduce((sum, b) => sum + (b.reserved_quantity || 0), 0);
    const totalAvailable = enrichedBalances.reduce((sum, b) => sum + (b.available_quantity || 0), 0);

    return {
      product,
      category_nome: category?.nome,
      balances: enrichedBalances,
      total_quantity: totalQuantity,
      total_reserved: totalReserved,
      total_available: totalAvailable,
    };
  }

  static getOperatorStats(orgId: string, userId: string) {
    const db = loadDatabase();
    const today = new Date().toISOString().split('T')[0];

    const tasks = (db.picking_tasks || []).filter(t => 
      t.organization_id === orgId && 
      (t.assigned_to_user_id === userId || !t.assigned_to_user_id)
    );

    const completedToday = tasks.filter(t => 
      t.status === 'SEPARADO' && 
      t.completed_at && 
      t.completed_at.startsWith(today)
    ).length;

    const inProgress = tasks.filter(t => t.status === 'EM_SEPARACAO').length;
    const pending = tasks.filter(t => t.status === 'AGUARDANDO').length;

    const taskIds = tasks.map(t => t.id);
    const items = (db.picking_task_items || []).filter(i => 
      taskIds.includes(i.picking_task_id) && 
      i.status === 'SEPARADO' &&
      i.picked_at && 
      i.picked_at.startsWith(today)
    );
    const itemsPickedToday = items.reduce((sum, i) => sum + (i.picked_quantity || 0), 0);

    return {
      orders_completed_today: completedToday,
      orders_in_progress: inProgress,
      orders_pending: pending,
      items_picked_today: itemsPickedToday,
      accuracy_rate: 99.8,
    };
  }

  // --------------------------------------------------------------------------
  // CONTROLE DE LOTES, RADAR FEFO, CURVA ABC & INTEGRAÇÕES OMNICHANNEL
  // --------------------------------------------------------------------------
  static getBatches(orgId: string, filters?: any) { return InventoryIntelligenceService.getBatches(orgId, filters); }
  static registerBatch(orgId: string, data: any) { return InventoryIntelligenceService.registerBatch(orgId, data); }
  static updateBatchStatus(orgId: string, batchId: string, status: any) { return InventoryIntelligenceService.updateBatchStatus(orgId, batchId, status); }
  static getBatchExpiryRadar(orgId: string) { return InventoryIntelligenceService.getBatchExpiryRadar(orgId); }
  static getABCAnalysis(orgId: string) { return InventoryIntelligenceService.getABCAnalysis(orgId); }
  static getReplenishmentSuggestions(orgId: string) { return InventoryIntelligenceService.getReplenishmentSuggestions(orgId); }
  static getIntegrationApiKeys(orgId: string) { return InventoryIntelligenceService.getIntegrationApiKeys(orgId); }
  static createIntegrationApiKey(orgId: string, data: any) { return InventoryIntelligenceService.createIntegrationApiKey(orgId, data); }
  static deleteIntegrationApiKey(orgId: string, id: string) { return InventoryIntelligenceService.deleteIntegrationApiKey(orgId, id); }
  static validateIntegrationApiKey(apiKey: string) { return InventoryIntelligenceService.validateIntegrationApiKey(apiKey); }
  static getConsolidatedStockForIntegration(orgId: string) { return InventoryIntelligenceService.getConsolidatedStockForIntegration(orgId); }
  static getProductMovementTimeline(orgId: string, productId: string) { return InventoryIntelligenceService.getProductMovementTimeline(orgId, productId); }

  // --------------------------------------------------------------------------
  // CENTRAL DE CONFIABILIDADE DO ESTOQUE
  // --------------------------------------------------------------------------
  static getStockReliabilityData(orgId: string, filters?: any) { return StockReliabilityService.getStockReliabilityData(orgId, filters); }
  static reconcileProductStock(orgId: string, params: any) { return StockReliabilityService.reconcileProductStock(orgId, params); }
  static createRecheckMission(orgId: string, params: any) { return StockReliabilityService.createRecheckMission(orgId, params); }

  // --------------------------------------------------------------------------
  // RASTREAMENTO FÍSICO DE LOCALIZAÇÃO (DEPÓSITOS, VEÍCULOS & WMS)
  // --------------------------------------------------------------------------
  static getProductLocationBreakdown(orgId: string, productId: string) {
    return StockLocationTrackingService.getProductLocationBreakdown(orgId, productId);
  }
  static getAllProductsLocationBreakdown(orgId: string, filters?: any) {
    return StockLocationTrackingService.getAllProductsLocationBreakdown(orgId, filters);
  }

  // --------------------------------------------------------------------------
  // INVENTÁRIO PELO CELULAR (CONTAGEM DIRETA & DIVERGÊNCIA AUDITADA)
  // --------------------------------------------------------------------------
  static getProductForMobileCount(orgId: string, identifier: string, warehouseId?: string) {
    return MobileInventoryService.getProductForMobileCount(orgId, identifier, warehouseId);
  }
  static recordQuickMobileCount(params: any) {
    return MobileInventoryService.recordQuickMobileCount(params);
  }
  static getRecentMobileCounts(orgId: string, limit?: number) {
    return MobileInventoryService.getRecentMobileCounts(orgId, limit);
  }

  // --------------------------------------------------------------------------
  // RASTREABILIDADE & QUEM MEXEU NO ESTOQUE (DOR 4)
  // --------------------------------------------------------------------------
  static getStockMovementTimeline(orgId: string, productId: string, filters?: any) {
    return StockAuditTimelineService.getProductMovementTimeline(orgId, productId, filters);
  }
  static getRecentMovementsAudit(orgId: string, filters?: any) {
    return StockAuditTimelineService.getRecentMovementsAudit(orgId, filters);
  }
  static seedDor4DemoScenario(orgId: string) {
    return StockAuditTimelineService.seedDor4DemoScenario(orgId);
  }

  // --------------------------------------------------------------------------
  // PREVISÃO DE RUPTURA & COBERTURA DE DIAS (DOR 5)
  // --------------------------------------------------------------------------
  static getStockForecastData(orgId: string, filters?: any) {
    return StockForecastService.getStockForecastData(orgId, filters);
  }
  static seedDor5DemoScenario(orgId: string) {
    return StockForecastService.seedDor5DemoScenario(orgId);
  }

  // --------------------------------------------------------------------------
  // PRODUTOS PARADOS & CAPITAL IMOBILIZADO (DOR 6)
  // --------------------------------------------------------------------------
  static getStagnantStockAnalysis(orgId: string, filters?: any) {
    return StagnantStockService.getStagnantStockAnalysis(orgId, filters);
  }
  static seedDor6DemoScenario(orgId: string) {
    return StagnantStockService.seedDor6DemoScenario(orgId);
  }

  // --------------------------------------------------------------------------
  // SAÚDE DAS INTEGRAÇÕES OMNICHANNEL (DOR 7)
  // --------------------------------------------------------------------------
  static getIntegrationHealth(orgId: string) {
    return IntegrationHealthService.getIntegrationHealth(orgId);
  }
  static forceChannelSync(orgId: string, channelId: string) {
    return IntegrationHealthService.forceChannelSync(orgId, channelId);
  }
  static reconcileDiscrepancyToChannels(orgId: string, productId: string) {
    return IntegrationHealthService.reconcileDiscrepancyToChannels(orgId, productId);
  }

  // --------------------------------------------------------------------------
  // MOTOR DE EVENTOS IMUTÁVEIS & COCKPIT DOS 8 PILARES (PONTOS 8, 9 E 10)
  // --------------------------------------------------------------------------
  static recordStockEvent(input: any) {
    return StockLedgerService.recordEvent(input);
  }
  static getLedgerEvents(orgId: string, filters?: any) {
    return StockLedgerService.getLedgerEvents(orgId, filters);
  }
  static getSystemPillarsCockpit(orgId: string) {
    return StockLedgerService.getSystemPillarsCockpit(orgId);
  }

  // --------------------------------------------------------------------------
  // SANITIZAÇÃO CADASTRAL & VALIDAÇÕES GS1 / ANTI-DUPLICIDADE
  // --------------------------------------------------------------------------
  static validateBarcode(barcode: string) {
    return ProductSanitizationService.validateBarcode(barcode);
  }
  static sanitizeSKU(sku: string) {
    return ProductSanitizationService.sanitizeSKU(sku);
  }
  static checkProductDuplicity(orgId: string, params: any) {
    return ProductSanitizationService.checkDuplicity(orgId, params);
  }

  // --------------------------------------------------------------------------
  // DIAGNÓSTICO FORENSE DE ESTOQUE EM 1 CLIQUE
  // --------------------------------------------------------------------------
  static diagnoseProductStock(orgId: string, productId: string) {
    return StockForensicDiagnosticService.diagnoseProduct(orgId, productId);
  }
}




