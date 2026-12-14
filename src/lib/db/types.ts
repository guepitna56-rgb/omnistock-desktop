export type UserRole = 
  | 'SUPER_ADMIN'
  | 'ADMIN' 
  | 'GESTOR' 
  | 'ESTOQUISTA' 
  | 'OPERADOR'
  | 'VENDEDOR' 
  | 'CONFERENTE' 
  | 'EXPEDICAO'
  | 'MOTORISTA'
  | 'FINANCEIRO';

export type SaaSModuleKey = 
  | 'cadastros' 
  | 'estoque' 
  | 'compras' 
  | 'vendas' 
  | 'wms' 
  | 'logistica' 
  | 'financeiro' 
  | 'relatorios';

export type SubscriptionStatus = 'ATIVO' | 'TRIAL' | 'SUSPENSO' | 'BLOQUEADO' | 'CANCELADO';

export interface SaaSPlan {
  id: string;
  name: string;
  description: string;
  price_monthly: number;
  max_users: number;
  max_warehouses: number;
  max_products: number;
  modules: SaaSModuleKey[];
  active: boolean;
  created_at: string;
  updated_at: string;
}

export type QuoteStatus = 'RASCUNHO' | 'ENVIADO' | 'APROVADO' | 'EXPIRADO' | 'RECUSADO';
export type BillingCycle = 'MENSAL' | 'ANUAL';

export interface SaaSQuote {
  id: string;
  quote_number: string; // Ex: ORC-2026-0001
  client_name: string; // Razão Social / Nome da Distribuidora
  client_trade_name?: string;
  client_document?: string; // CNPJ / CPF
  client_email: string;
  client_phone?: string;
  city?: string;
  state?: string;
  skus_count: number; // Volume de itens cadastrados
  users_count: number; // Quantidade de usuários/operadores
  warehouses_count: number; // Quantidade de galpões/depósitos
  selected_modules: SaaSModuleKey[]; // Módulos contratados
  billing_cycle: BillingCycle;
  // Componentes de preço
  base_skus_price: number;
  extra_users_price: number;
  extra_warehouses_price: number;
  modules_price: number;
  discount_percent: number;
  monthly_price: number; // Preço final mensal
  annual_price: number; // Preço anual
  setup_fee: number; // Taxa de implantação/treinamento
  status: QuoteStatus;
  valid_until: string; // Data de validade (default +15 dias)
  converted_to_tenant_id?: string;
  notes?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type BroadcastType = 'INFO' | 'WARNING' | 'ALERT' | 'PROMO';
export type HealthStatus = 'HEALTHY' | 'WARNING' | 'AT_RISK';

export interface SaaSBroadcastBanner {
  id: string;
  title: string;
  message: string;
  type: BroadcastType;
  target_plans?: string[]; // se vazio, todos os planos
  link_url?: string;
  link_text?: string;
  is_active: boolean;
  expires_at?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TenantHealthScore {
  tenant_id: string;
  tenant_name: string;
  trade_name: string;
  plan_id: string;
  subscription_status: string;
  score: number; // 0 a 100
  status: HealthStatus;
  last_login_at?: string;
  last_order_at?: string;
  last_movement_at?: string;
  days_inactive_login: number;
  days_inactive_orders: number;
  orders_count_30d: number;
  risk_factors: string[];
}

export interface TenantUpsellAlert {
  tenant_id: string;
  tenant_name: string;
  trade_name: string;
  plan_id: string;
  skus_current: number;
  skus_limit: number;
  skus_usage_percent: number;
  users_current: number;
  users_limit: number;
  users_usage_percent: number;
  warehouses_current: number;
  warehouses_limit: number;
  warehouses_usage_percent: number;
  is_skus_alert: boolean; // >= 80% do limite
  is_users_alert: boolean;
  is_warehouses_alert: boolean;
  recommended_plan?: string;
  estimated_additional_mrr?: number;
}

export type UserStatus = 'ATIVO' | 'INATIVO';
export type ProductStatus = 'ATIVO' | 'INATIVO';
export type CategoryStatus = 'ATIVO' | 'INATIVO';
export type WarehouseStatus = 'ATIVO' | 'INATIVO';
export type LocationStatus = 'ATIVO' | 'INATIVO';

export type ProductUnit = 'UN' | 'CX' | 'PCT' | 'FD' | 'KG' | 'G' | 'L' | 'ML';

export type RoleType = UserRole;
export type UnitType = ProductUnit;


// Permissões do Sistema (Fase 1 e Fase 2)
export type Permission = 
  // Fase 1
  | 'DASHBOARD_VIEW'
  | 'COMPANY_VIEW'
  | 'COMPANY_EDIT'
  | 'USERS_VIEW'
  | 'USERS_CREATE'
  | 'USERS_EDIT'
  | 'USERS_DISABLE'
  | 'CATEGORIES_VIEW'
  | 'CATEGORIES_CREATE'
  | 'CATEGORIES_EDIT'
  | 'CATEGORIES_DELETE'
  | 'PRODUCTS_VIEW'
  | 'PRODUCTS_CREATE'
  | 'PRODUCTS_EDIT'
  | 'PRODUCTS_DELETE'
  | 'PRODUCTS_ACTIVATE'
  // Fase 2 - Depósitos
  | 'WAREHOUSE_VIEW'
  | 'WAREHOUSE_CREATE'
  | 'WAREHOUSE_EDIT'
  | 'WAREHOUSE_DISABLE'
  // Fase 2 - Localizações
  | 'LOCATION_VIEW'
  | 'LOCATION_CREATE'
  | 'LOCATION_EDIT'
  | 'LOCATION_DISABLE'
  // Fase 2 - Estoque & Movimentações
  | 'STOCK_VIEW'
  | 'STOCK_ENTRY'
  | 'STOCK_EXIT'
  | 'STOCK_ADJUST'
  | 'STOCK_TRANSFER'
  | 'STOCK_HISTORY_VIEW'
  // Fase 2 - Inventário
  | 'INVENTORY_VIEW'
  | 'INVENTORY_CREATE'
  | 'INVENTORY_COUNT'
  | 'INVENTORY_APPROVE'
  | 'INVENTORY_CANCEL'
  // Fase 3 - Fornecedores
  | 'SUPPLIERS_VIEW'
  | 'SUPPLIERS_CREATE'
  | 'SUPPLIERS_EDIT'
  | 'SUPPLIERS_DISABLE'
  // Fase 3 - Compras
  | 'PURCHASES_VIEW'
  | 'PURCHASES_CREATE'
  | 'PURCHASES_EDIT'
  | 'PURCHASES_APPROVE'
  | 'PURCHASES_CANCEL'
  // Fase 3 - Recebimento
  | 'RECEIPTS_VIEW'
  | 'RECEIPTS_CREATE'
  | 'RECEIPTS_CHECK'
  | 'RECEIPTS_FINALIZE'
  | 'RECEIPTS_ADJUST'
  // Fase 4 - Clientes
  | 'CUSTOMERS_VIEW'
  | 'CUSTOMERS_CREATE'
  | 'CUSTOMERS_EDIT'
  | 'CUSTOMERS_DISABLE'
  // Fase 4 - Vendas / Pedidos de Venda
  | 'SALES_VIEW'
  | 'SALES_CREATE'
  | 'SALES_EDIT'
  | 'SALES_APPROVE'
  | 'SALES_CANCEL'
  | 'SALES_CHANGE_PRICE'
  | 'SALES_APPLY_DISCOUNT'
  // Fase 4 - Vendedores
  | 'SELLERS_VIEW'
  | 'SELLERS_CONFIG'
  // Fase 5 - Separação
  | 'PICKING_VIEW'
  | 'PICKING_START'
  | 'PICKING_EXECUTE'
  | 'PICKING_ASSIGN'
  | 'PICKING_CANCEL'
  // Fase 5 - Conferência
  | 'CHECKING_VIEW'
  | 'CHECKING_START'
  | 'CHECKING_EXECUTE'
  | 'CHECKING_APPROVE_DISCREPANCY'
  | 'CHECKING_CANCEL'
  // Fase 5 - Expedição
  | 'SHIPPING_VIEW'
  | 'SHIPPING_START'
  | 'SHIPPING_CONFIRM'
  | 'SHIPPING_CANCEL'
  // Fase 5 - Operação
  | 'OPERATION_HISTORY_VIEW'
  // Fase 6 - Transportadoras
  | 'CARRIERS_VIEW'
  | 'CARRIERS_CREATE'
  | 'CARRIERS_EDIT'
  | 'CARRIERS_DISABLE'
  // Fase 6 - Motoristas
  | 'DRIVERS_VIEW'
  | 'DRIVERS_CREATE'
  | 'DRIVERS_EDIT'
  | 'DRIVERS_DISABLE'
  // Fase 6 - Veículos
  | 'VEHICLES_VIEW'
  | 'VEHICLES_CREATE'
  | 'VEHICLES_EDIT'
  | 'VEHICLES_DISABLE'
  // Fase 6 - Romaneios
  | 'MANIFESTS_VIEW'
  | 'MANIFESTS_CREATE'
  | 'MANIFESTS_EDIT'
  | 'MANIFESTS_START'
  | 'MANIFESTS_CANCEL'
  // Fase 6 - Rotas
  | 'ROUTES_VIEW'
  | 'ROUTES_CREATE'
  | 'ROUTES_EDIT'
  | 'ROUTES_START'
  | 'ROUTES_FINISH'
  // Fase 6 - Entregas
  | 'DELIVERIES_VIEW'
  | 'DELIVERIES_EXECUTE'
  | 'DELIVERIES_CONFIRM'
  | 'DELIVERIES_OCCURRENCE'
  | 'DELIVERIES_RESCHEDULE'
  // Fase 7 - Financeiro
  | 'FINANCE_VIEW'
  | 'FINANCE_CREATE'
  | 'FINANCE_EDIT'
  | 'FINANCE_CANCEL'
  | 'FINANCE_RECEIVE'
  | 'FINANCE_PAY'
  | 'FINANCE_REFUND'
  | 'FINANCE_EXPORT'
  // Fase 7 - Relatórios
  | 'REPORTS_VIEW'
  | 'REPORTS_EXPORT'
  // Fase 7 - Comissões
  | 'COMMISSIONS_VIEW'
  | 'COMMISSIONS_MANAGE'
  // Super Admin SaaS
  | 'SAAS_VIEW'
  | 'SAAS_MANAGE';

export interface Organization {
  id: string;
  nome_fantasia: string;
  razao_social: string;
  cnpj: string;
  email: string;
  telefone: string;
  logo?: string;
  endereco: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  status: 'ATIVO' | 'INATIVO';
  plan_id?: string;
  subscription_status?: SubscriptionStatus;
  modules?: SaaSModuleKey[];
  max_users?: number;
  max_warehouses?: number;
  max_products?: number;
  trial_ends_at?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  organization_id: string;
  nome: string;
  email: string;
  telefone?: string;
  cargo: string;
  perfil: UserRole;
  status: UserStatus;
  senha_hash?: string;
  password_hash?: string;
  pin?: string;
  is_super_admin?: boolean;
  ultimo_acesso?: string;
  created_at: string;
  updated_at: string;
}

export interface DamageRecord {
  id: string;
  organization_id: string;
  product_id: string;
  product_nome: string;
  sku: string;
  warehouse_id: string;
  warehouse_nome: string;
  location_id?: string;
  location_codigo?: string;
  quantidade: number;
  motivo: string;
  observacao?: string;
  foto_base64?: string;
  user_id: string;
  user_nome: string;
  created_at: string;
}

export interface Category {
  id: string;
  organization_id: string;
  nome: string;
  descricao?: string;
  status: CategoryStatus;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  organization_id: string;
  sku: string;
  codigo_barras?: string;
  nome: string;
  descricao?: string;
  categoria_id?: string;
  marca?: string;
  unidade: ProductUnit;
  custo: number;
  preco_venda: number;
  preco_minimo?: number;
  estoque_minimo: number;
  estoque_maximo?: number;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

// -------------------------------------------------------------
// ENTIDADES DA FASE 2: ESTOQUE E ARMAZENAGEM
// -------------------------------------------------------------

export type WarehouseType = 'FISICO' | 'VEICULO' | 'TRANSITO' | 'TERCEIRO';

export interface Warehouse {
  id: string;
  organization_id: string;
  nome: string;
  codigo: string;
  tipo_deposito?: WarehouseType; // FISICO (galpão fixo), VEICULO (van/caminhão de entrega), etc.
  vehicle_id?: string; // Se vinculado a um veículo da frota
  descricao?: string;
  endereco?: string;
  responsavel?: string;
  status: WarehouseStatus;
  created_at: string;
  updated_at: string;
}

export type LocationType = 
  | 'armazenagem' 
  | 'recebimento' 
  | 'separacao' 
  | 'expedicao' 
  | 'quarentena' 
  | 'avaria';

export interface WarehouseLocation {
  id: string;
  organization_id: string;
  warehouse_id: string;
  codigo: string;
  nome: string;
  tipo: LocationType;
  descricao?: string;
  status: LocationStatus;
  created_at: string;
  updated_at: string;
}

export interface StockBalance {
  id: string;
  organization_id: string;
  product_id: string;
  warehouse_id: string;
  location_id: string;
  quantity: number;
  available_quantity: number; // Na Fase 2: igual à quantity
  reserved_quantity: number;  // Na Fase 2: 0 (preparado para pedidos)
  updated_at: string;
}

export type MovementType = 
  | 'ENTRADA' 
  | 'SAIDA' 
  | 'AJUSTE_ENTRADA' 
  | 'AJUSTE_SAIDA' 
  | 'TRANSFERENCIA' 
  | 'INVENTARIO';

export interface StockMovement {
  id: string;
  organization_id: string;
  product_id: string;
  warehouse_id: string;
  location_id: string;
  tipo: MovementType;
  quantidade: number;
  saldo_anterior: number;
  saldo_posterior: number;
  referencia?: string;
  motivo: string;
  observacao?: string;
  user_id: string;
  user_nome: string;
  idempotency_key?: string;
  created_at: string;
}

export type TransferStatus = 
  | 'SOLICITADA' 
  | 'EM_TRANSFERENCIA' 
  | 'RECEBIDA' 
  | 'FINALIZADA' 
  | 'CANCELADA';

export interface StockTransfer {
  id: string;
  organization_id: string;
  origin_warehouse_id: string;
  destination_warehouse_id: string;
  origin_location_id: string;
  destination_location_id: string;
  product_id: string;
  quantidade: number;
  status: TransferStatus;
  motivo: string;
  observacao?: string;
  user_id: string;
  user_nome: string;
  created_at: string;
  updated_at: string;
}

export type InventoryStatus = 
  | 'RASCUNHO' 
  | 'EM_CONTAGEM' 
  | 'EM_ANALISE' 
  | 'APROVADO' 
  | 'FINALIZADO' 
  | 'CANCELADO';

export interface InventorySession {
  id: string;
  organization_id: string;
  nome: string;
  warehouse_id: string;
  location_id?: string;
  categoria_id?: string;
  responsavel_id: string;
  responsavel_nome: string;
  tipo: 'COMPLETO' | 'PARCIAL';
  status: InventoryStatus;
  observacao?: string;
  created_at: string;
  updated_at: string;
}

export type InventoryDivergenceReason = 
  | 'PERDA' 
  | 'AVARIA' 
  | 'ERRO_ENTRADA' 
  | 'ERRO_SAIDA' 
  | 'NAO_IDENTIFICADO';

export const INVENTORY_REASON_LABELS: Record<InventoryDivergenceReason, string> = {
  PERDA: 'Perda',
  AVARIA: 'Avaria',
  ERRO_ENTRADA: 'Erro de entrada',
  ERRO_SAIDA: 'Erro de saída',
  NAO_IDENTIFICADO: 'Não identificado'
};

export const INVENTORY_REASON_DETAILS: Record<InventoryDivergenceReason, string> = {
  PERDA: 'Extravio, furto ou perda física do item',
  AVARIA: 'Produto danificado, quebrado, vazado ou amassado',
  ERRO_ENTRADA: 'Fornecedor entregou a menos ou nota fiscal com divergência',
  ERRO_SAIDA: 'Cliente levou a mais ou baixa de venda foi duplicada',
  NAO_IDENTIFICADO: 'Diferença não apurada de imediato (ajuste de balanço)'
};

export interface InventoryItem {
  id: string;
  session_id: string;
  organization_id: string;
  product_id: string;
  warehouse_id: string;
  location_id: string;
  quantidade_sistema: number;
  quantidade_contada?: number;
  diferenca?: number;
  status_contagem: 'PENDENTE' | 'CONTADO' | 'RECONTAGEM';
  motivo_divergencia?: InventoryDivergenceReason;
  observacao?: string;
  contado_por_id?: string;
  contado_por_nome?: string;
  contado_em?: string;
  ajuste_movimento_id?: string;
  updated_at: string;
}

export interface StockAlert {
  id: string;
  organization_id: string;
  product_id: string;
  tipo: 'ESTOQUE_BAIXO' | 'SEM_ESTOQUE';
  estoque_atual: number;
  estoque_minimo: number;
  created_at: string;
}

export interface AuditLog {
  id: string;
  organization_id: string;
  user_id: string;
  user_nome: string;
  acao: string;
  entidade: 
    | 'ORGANIZACAO' 
    | 'USUARIO' 
    | 'CATEGORIA' 
    | 'PRODUTO' 
    | 'AUTENTICACAO'
    | 'DEPOSITO'
    | 'LOCALIZACAO'
    | 'MOVIMENTACAO'
    | 'TRANSFERENCIA'
    | 'INVENTARIO'
    | 'FORNECEDOR'
    | 'PRODUTO_FORNECEDOR'
    | 'COMPRA'
    | 'RECEBIMENTO'
    | 'CLIENTE'
    | 'ENDERECO_CLIENTE'
    | 'VENDA'
    | 'RESERVA'
    | 'VENDEDOR'
    | 'SEPARACAO'
    | 'CONFERENCIA'
    | 'EXPEDICAO'
    | 'DIVERGENCIA'
    | 'TRANSPORTADORA'
    | 'MOTORISTA'
    | 'VEICULO'
    | 'ROMANEIO'
    | 'ROTA'
    | 'ENTREGA'
    | 'OCORRENCIA'
    | 'COMPROVANTE'
    | 'FINANCEIRO'
    | 'CONTA_RECEBER'
    | 'CONTA_PAGAR'
    | 'RECEBIMENTO_FINANCEIRO'
    | 'PAGAMENTO_FINANCEIRO'
    | 'ESTORNO'
    | 'DESPESA'
    | 'COMISSAO'
    | 'CONDICAO_PAGAMENTO'
    | 'CATEGORIA_FINANCEIRA'
    | 'CENTRO_CUSTO'
    | 'SAAS'
    | 'SAAS_BROADCAST';
  entidade_id: string;
  detalhes: string;
  created_at: string;
}

// --------------------------------------------------------------------------
// FASE 3: FORNECEDORES, COMPRAS E RECEBIMENTO
// --------------------------------------------------------------------------
export type SupplierStatus = 'ATIVO' | 'INATIVO';

export interface Supplier {
  id: string;
  organization_id: string;
  razao_social: string;
  nome_fantasia: string;
  cnpj_cpf: string;
  inscricao_estadual?: string;
  codigo_interno?: string;
  telefone?: string;
  celular?: string;
  email: string;
  site?: string;
  contato_principal?: string;
  observacoes?: string;
  status: SupplierStatus;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  pais?: string;
  created_at: string;
  updated_at: string;
}

export interface ProductSupplier {
  id: string;
  organization_id: string;
  supplier_id: string;
  product_id: string;
  supplier_product_code?: string;
  last_cost: number;
  default_cost?: number;
  minimum_purchase_quantity?: number;
  lead_time_days?: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export type PurchaseOrderStatus = 
  | 'RASCUNHO'
  | 'AGUARDANDO_APROVACAO'
  | 'APROVADO'
  | 'PEDIDO_ENVIADO'
  | 'RECEBIMENTO_PARCIAL'
  | 'RECEBIDO'
  | 'FINALIZADO'
  | 'CANCELADO';

export interface PurchaseOrder {
  id: string;
  organization_id: string;
  supplier_id: string;
  warehouse_id: string;
  order_number: string;
  status: PurchaseOrderStatus;
  order_date: string;
  expected_delivery_date?: string;
  notes?: string;
  subtotal: number;
  discount: number;
  freight: number;
  other_costs: number;
  total: number;
  created_by: string;
  approved_by?: string;
  approved_at?: string;
  created_at: string;
  updated_at: string;
}

export interface PurchaseOrderItem {
  id: string;
  purchase_order_id: string;
  organization_id: string;
  product_id: string;
  quantity: number;
  unit_cost: number;
  discount: number;
  subtotal: number;
  received_quantity: number;
  pending_quantity: number;
  notes?: string;
}

export type PurchaseReceiptStatus = 'CONCLUIDO' | 'CANCELADO';

export interface PurchaseReceipt {
  id: string;
  organization_id: string;
  purchase_order_id: string;
  warehouse_id: string;
  receipt_number: string;
  received_at: string;
  received_by: string;
  supplier_document?: string;
  supplier_document_date?: string;
  notes?: string;
  status: PurchaseReceiptStatus;
  idempotency_key?: string;
  created_at: string;
}

export interface PurchaseReceiptItem {
  id: string;
  receipt_id: string;
  purchase_order_item_id: string;
  product_id: string;
  quantity_received: number;
  unit_cost: number;
  location_id: string;
  notes?: string;
}

// --------------------------------------------------------------------------
// FASE 4: CLIENTES, VENDEDORES E PEDIDOS DE VENDA
// --------------------------------------------------------------------------

export type CustomerStatus = 'ATIVO' | 'INATIVO' | 'BLOQUEADO';
export type CustomerDocumentType = 'CPF' | 'CNPJ';
export type AddressType = 'PRINCIPAL' | 'ENTREGA' | 'COBRANCA' | 'OUTRO';

export interface Customer {
  id: string;
  organization_id: string;
  code: string; // Ex: CLI-000001
  name: string;
  trade_name?: string;
  document_type: CustomerDocumentType;
  document: string;
  state_registration?: string;
  email: string;
  phone: string;
  mobile?: string;
  status: CustomerStatus;
  credit_limit?: number;
  payment_terms?: string;
  assigned_seller_id?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerAddress {
  id: string;
  organization_id: string;
  customer_id: string;
  type: AddressType;
  is_default: boolean;
  recipient_name?: string;
  zip_code: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  reference?: string;
  created_at: string;
  updated_at: string;
}

export interface UserSalesProfile {
  id: string;
  organization_id: string;
  user_id: string;
  commission_rate: number;
  max_discount_rate: number;
  status: 'ATIVO' | 'INATIVO';
  created_at: string;
  updated_at: string;
}

export type OrderPriority = 'NORMAL' | 'ALTA' | 'URGENTE';

export type SalesOrderStatus = 
  | 'RASCUNHO'
  | 'AGUARDANDO_APROVACAO'
  | 'AGUARDANDO_SEPARACAO'
  | 'EM_SEPARACAO'
  | 'SEPARADO'
  | 'EM_CONFERENCIA'
  | 'CONFERIDO'
  | 'EM_EXPEDICAO'
  | 'EXPEDIDO'
  | 'FINALIZADO'
  | 'CANCELADO'
  | 'PENDENCIA';

export interface SalesOrderItemReservation {
  id: string;
  sales_order_id: string;
  sales_order_item_id: string;
  balance_id: string;
  warehouse_id: string;
  location_id: string;
  product_id: string;
  quantity: number;
}

export interface SalesOrderItem {
  id: string;
  sales_order_id: string;
  organization_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  discount: number;
  subtotal: number;
  reserved_quantity: number;
  notes?: string;
}

export interface SalesOrder {
  id: string;
  organization_id: string;
  order_number: string; // Ex: PV-000001
  customer_id: string;
  seller_id: string;
  warehouse_id: string;
  delivery_address_id?: string;
  delivery_address_snapshot?: CustomerAddress;
  status: SalesOrderStatus;
  priority: OrderPriority;
  order_date: string;
  expected_delivery_date?: string;
  subtotal: number;
  discount: number;
  freight: number;
  total: number;
  payment_method?: string;
  payment_terms?: string;
  notes?: string;
  created_by: string;
  approved_by?: string;
  approved_at?: string;
  cancelled_by?: string;
  cancelled_at?: string;
  cancel_reason?: string;
  idempotency_key?: string;
  created_at: string;
  updated_at: string;
}

export interface SalesOrderStatusHistory {
  id: string;
  sales_order_id: string;
  organization_id: string;
  previous_status?: SalesOrderStatus;
  new_status: SalesOrderStatus;
  user_id: string;
  user_name?: string;
  notes?: string;
  created_at: string;
}

// --------------------------------------------------------------------------
// FASE 5: SEPARAÇÃO, CONFERÊNCIA E EXPEDIÇÃO
// --------------------------------------------------------------------------

export type PickingTaskStatus = 
  | 'AGUARDANDO' 
  | 'EM_SEPARACAO' 
  | 'PAUSADA' 
  | 'SEPARADO' 
  | 'PENDENCIA' 
  | 'CANCELADA';

export type PickingTaskItemStatus = 
  | 'PENDENTE' 
  | 'PARCIAL' 
  | 'SEPARADO' 
  | 'DIVERGENCIA';

export type PickingDiscrepancyReason = 
  | 'ESTOQUE_INCORRETO' 
  | 'PRODUTO_NAO_LOCALIZADO' 
  | 'AVARIA' 
  | 'DIFERENCA_FISICA' 
  | 'OUTRO';

export type DiscrepancyReason = PickingDiscrepancyReason | CheckingDiscrepancyReason;

export interface PickingTask {
  id: string;
  organization_id: string;
  sales_order_id: string;
  warehouse_id?: string;
  assigned_to_user_id?: string;
  status: PickingTaskStatus;
  priority: OrderPriority;
  started_at?: string;
  completed_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface PickingTaskItem {
  id: string;
  organization_id?: string;
  picking_task_id: string;
  sales_order_item_id: string;
  product_id: string;
  warehouse_location_id: string;
  requested_quantity: number;
  picked_quantity: number;
  pending_quantity?: number;
  status: PickingTaskItemStatus;
  picked_at?: string;
  notes?: string;
}

export interface PickingDiscrepancy {
  id: string;
  organization_id?: string;
  picking_task_id: string;
  picking_task_item_id?: string;
  sales_order_item_id?: string;
  product_id: string;
  warehouse_location_id?: string;
  expected_quantity: number;
  reported_quantity: number;
  found_quantity?: number;
  missing_quantity?: number;
  reason: PickingDiscrepancyReason;
  created_by?: string;
  notes?: string;
  created_at: string;
}

export type CheckingTaskStatus = 
  | 'AGUARDANDO' 
  | 'EM_CONFERENCIA' 
  | 'CONFERIDO' 
  | 'PENDENCIA' 
  | 'CANCELADA';

export type CheckingDiscrepancyReason = 
  | 'QUANTIDADE_INCORRETA' 
  | 'PRODUTO_INCORRETO' 
  | 'AVARIA' 
  | 'FALTA' 
  | 'SOBRA' 
  | 'OUTRO';

export interface CheckingTask {
  id: string;
  organization_id: string;
  sales_order_id: string;
  picking_task_id: string;
  checked_by_user_id?: string;
  status: CheckingTaskStatus;
  started_at?: string;
  completed_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CheckingTaskItem {
  id: string;
  organization_id?: string;
  checking_task_id: string;
  picking_task_item_id?: string;
  sales_order_item_id?: string;
  product_id: string;
  expected_quantity: number;
  checked_quantity: number;
  status: 'PENDENTE' | 'PARCIAL' | 'CONFERIDO' | 'CORRETO' | 'DIVERGENCIA';
  checked_at?: string;
}

export interface CheckingDiscrepancy {
  id: string;
  organization_id?: string;
  checking_task_id: string;
  checking_task_item_id?: string;
  sales_order_item_id?: string;
  product_id: string;
  expected_quantity: number;
  counted_quantity?: number;
  found_quantity?: number;
  difference?: number;
  reason: CheckingDiscrepancyReason;
  status: 'ABERTO' | 'RESOLVIDO' | 'REJEITADO' | 'PENDENTE' | 'APROVADA' | 'REJEITADA';
  resolved_by?: string;
  resolved_at?: string;
  approved_by?: string;
  approved_at?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
}

export type ShipmentStatus = 
  | 'AGUARDANDO' 
  | 'EM_EXPEDICAO' 
  | 'EXPEDIDO' 
  | 'CANCELADO';

export interface Shipment {
  id: string;
  organization_id: string;
  sales_order_id: string;
  warehouse_id?: string;
  shipment_number: string; // Ex: EXP-000001
  status: ShipmentStatus;
  packages_count?: number;
  total_weight_kg?: number;
  carrier_name?: string;
  tracking_code?: string;
  shipped_at?: string;
  shipped_by?: string;
  idempotency_key?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface SessionData {
  user_id: string;
  organization_id: string;
  org_name?: string;
  nome: string;
  email: string;
  perfil: UserRole;
  is_super_admin?: boolean;
  modules?: SaaSModuleKey[];
  plan_id?: string;
  subscription_status?: string;
  is_impersonating?: boolean;
  original_user_id?: string;
  original_user_name?: string;
  exp: number;
}

// ==========================================
// FASE 6 — LOGÍSTICA, ROMANEIO, ROTAS E ENTREGAS
// ==========================================

export type CarrierStatus = 'ATIVO' | 'INATIVO';

export interface Carrier {
  id: string;
  organization_id: string;
  razao_social: string;
  nome_fantasia?: string;
  cnpj?: string;
  inscricao_estadual?: string;
  telefone?: string;
  email?: string;
  responsavel?: string;
  endereco?: string;
  status: CarrierStatus;
  created_at: string;
  updated_at: string;
}

export type DriverStatus = 'DISPONIVEL' | 'EM_ROTA' | 'INATIVO';

export interface Driver {
  id: string;
  organization_id: string;
  user_id?: string; // Vinculado a login de usuário do sistema se houver
  carrier_id?: string; // Se terceirizado
  nome: string;
  cpf: string;
  cnh: string;
  cnh_categoria: string; // Ex: B, C, D, E
  cnh_validade: string;
  telefone: string;
  status: DriverStatus;
  observacoes?: string;
  created_at: string;
  updated_at: string;
}

export type VehicleType = 'MOTO' | 'UTILITARIO' | 'VAN' | 'CAMINHAO_TOCO' | 'CAMINHAO_TRUCK' | 'CARRETA' | 'OUTRO';
export type VehicleStatus = 'DISPONIVEL' | 'EM_ROTA' | 'MANUTENCAO' | 'INATIVO';

export interface Vehicle {
  id: string;
  organization_id: string;
  carrier_id?: string; // Se de transportadora terceira
  placa: string;
  modelo: string;
  marca: string;
  ano?: number;
  tipo: VehicleType;
  capacidade_peso_kg: number;
  capacidade_volume_m3?: number;
  status: VehicleStatus;
  observacoes?: string;
  created_at: string;
  updated_at: string;
}

export type DeliveryManifestStatus = 
  | 'RASCUNHO' 
  | 'FECHADO' 
  | 'EM_ROTA' 
  | 'CONCLUIDO' 
  | 'CANCELADO';

export interface DeliveryManifest {
  id: string;
  organization_id: string;
  manifest_number: string; // Ex: ROM-000001
  warehouse_id?: string;
  carrier_id?: string;
  driver_id?: string;
  vehicle_id?: string;
  status: DeliveryManifestStatus;
  total_orders: number;
  total_weight_kg: number;
  total_volume_m3?: number;
  total_value: number;
  notes?: string;
  created_by?: string;
  closed_at?: string;
  dispatched_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface DeliveryManifestOrder {
  id: string;
  organization_id: string;
  manifest_id: string;
  sales_order_id: string;
  shipment_id?: string;
  added_at: string;
}

export type DeliveryRouteStatus = 
  | 'PLANEJADA' 
  | 'EM_ROTA' 
  | 'CONCLUIDA' 
  | 'CANCELADA';

export interface DeliveryRoute {
  id: string;
  organization_id: string;
  manifest_id: string;
  driver_id: string;
  vehicle_id: string;
  status: DeliveryRouteStatus;
  sequencia_total: number;
  started_at?: string;
  finished_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export type RouteStopStatus = 
  | 'PENDENTE' 
  | 'EM_ANDAMENTO' 
  | 'ENTREGUE' 
  | 'OCORRENCIA' 
  | 'CANCELADA';

export interface RouteStop {
  id: string;
  organization_id: string;
  route_id: string;
  delivery_id: string;
  ordem_sequencia: number;
  status: RouteStopStatus;
  chegada_em?: string;
  concluida_em?: string;
  observacoes?: string;
  created_at: string;
  updated_at: string;
}

export type DeliveryStatus = 
  | 'AGUARDANDO_ROTA' 
  | 'EM_ROTA' 
  | 'ENTREGUE' 
  | 'OCORRENCIA' 
  | 'CANCELADA';

export type DeliveryType = 'PROPRIA' | 'TRANSPORTADORA';

export interface Delivery {
  id: string;
  organization_id: string;
  sales_order_id: string;
  manifest_id?: string;
  carrier_id?: string;
  driver_id?: string;
  vehicle_id?: string;
  status: DeliveryStatus;
  tipo: DeliveryType;
  delivery_address_snapshot: CustomerAddress; // Snapshot imutável do endereço da entrega
  estimated_delivery_date?: string;
  dispatched_at?: string;
  delivered_at?: string;
  total_weight_kg: number;
  total_value: number;
  idempotency_key?: string;
  created_at: string;
  updated_at: string;
}

export type ProofType = 'ASSINATURA' | 'FOTO_CANHOTO' | 'NOME_DOCUMENTO';

export interface DeliveryProof {
  id: string;
  organization_id: string;
  delivery_id: string;
  tipo: ProofType;
  recebedor_nome: string;
  recebedor_documento: string;
  foto_url?: string;
  assinatura_url?: string;
  observacoes?: string;
  recorded_at: string;
  created_by?: string;
}

export type OccurrenceType = 
  | 'CLIENTE_AUSENTE' 
  | 'ENDERECO_NAO_ENCONTRADO' 
  | 'RECUSA_MERCADORIA' 
  | 'ESTABELECIMENTO_FECHADO' 
  | 'FALHA_VEICULO' 
  | 'OUTRO';

export interface DeliveryOccurrence {
  id: string;
  organization_id: string;
  delivery_id: string;
  route_stop_id?: string;
  tipo: OccurrenceType;
  descricao: string;
  foto_url?: string;
  recorded_at: string;
  created_by?: string;
}

export interface DeliveryAttempt {
  id: string;
  organization_id: string;
  delivery_id: string;
  tentativa_numero: number;
  route_id?: string;
  status_resultado: 'SUCESSO' | 'FALHA';
  occurrence_id?: string;
  data_tentativa: string;
  observacoes?: string;
}


// ==========================================
// FASE 7 — FINANCEIRO, FATURAMENTO E RELATÓRIOS
// ==========================================

export type PaymentTermType = 'A_VISTA' | 'PRAZO' | 'PARCELADO' | 'PERSONALIZADO';

export interface PaymentTerm {
  id: string;
  organization_id: string;
  name: string;
  description?: string;
  type: PaymentTermType;
  installments: number;
  interval_days: number;
  first_due_days: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export type ReceivableStatus = 'ABERTA' | 'PARCIAL' | 'PAGA' | 'VENCIDA' | 'CANCELADA';

export interface AccountReceivable {
  id: string;
  organization_id: string;
  customer_id: string;
  sales_order_id: string;
  installment_number: number;
  total_installments: number;
  document_number: string;
  description: string;
  original_amount: number;
  discount_amount: number;
  interest_amount: number;
  fine_amount: number;
  final_amount: number;
  due_date: string;
  status: ReceivableStatus;
  payment_method?: string;
  received_at?: string;
  received_amount: number;
  notes?: string;
  idempotency_key?: string;
  created_at: string;
  updated_at: string;
}

export type PaymentMethodType = 'DINHEIRO' | 'PIX' | 'TRANSFERENCIA' | 'DEPOSITO' | 'BOLETO' | 'CARTAO' | 'CHEQUE' | 'OUTRO';

export interface ReceivablePayment {
  id: string;
  organization_id: string;
  account_receivable_id: string;
  amount: number;
  payment_method: PaymentMethodType;
  payment_date: string;
  reference?: string;
  notes?: string;
  is_reversal: boolean;
  reversal_of?: string;
  reversal_reason?: string;
  idempotency_key?: string;
  created_by: string;
  created_at: string;
}

export type PayableStatus = 'ABERTA' | 'PARCIAL' | 'PAGA' | 'VENCIDA' | 'CANCELADA';

export interface AccountPayable {
  id: string;
  organization_id: string;
  supplier_id?: string;
  purchase_order_id?: string;
  expense_id?: string;
  installment_number: number;
  total_installments: number;
  document_number: string;
  description: string;
  original_amount: number;
  discount_amount: number;
  interest_amount: number;
  fine_amount: number;
  final_amount: number;
  due_date: string;
  status: PayableStatus;
  payment_method?: string;
  paid_at?: string;
  paid_amount: number;
  notes?: string;
  cost_center_id?: string;
  financial_category_id?: string;
  idempotency_key?: string;
  created_at: string;
  updated_at: string;
}

export interface PayablePayment {
  id: string;
  organization_id: string;
  account_payable_id: string;
  amount: number;
  payment_method: PaymentMethodType;
  payment_date: string;
  reference?: string;
  notes?: string;
  is_reversal: boolean;
  reversal_of?: string;
  reversal_reason?: string;
  idempotency_key?: string;
  created_by: string;
  created_at: string;
}

export type FinancialCategoryType = 'RECEITA' | 'DESPESA';

export interface FinancialCategory {
  id: string;
  organization_id: string;
  name: string;
  type: FinancialCategoryType;
  parent_id?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CostCenter {
  id: string;
  organization_id: string;
  name: string;
  code: string;
  description?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export type ExpenseStatus = 'PENDENTE' | 'PAGA' | 'CANCELADA';

export interface Expense {
  id: string;
  organization_id: string;
  financial_category_id?: string;
  cost_center_id?: string;
  description: string;
  amount: number;
  due_date: string;
  payment_date?: string;
  status: ExpenseStatus;
  payment_method?: PaymentMethodType;
  recurring: boolean;
  recurrence_rule?: string;
  notes?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type CommissionBasis = 'PEDIDO' | 'RECEBIMENTO' | 'MARGEM';

export interface SalesCommissionRule {
  id: string;
  organization_id: string;
  seller_id: string;
  percentage: number;
  active: boolean;
  calculation_basis: CommissionBasis;
  created_at: string;
  updated_at: string;
}

export type CommissionStatus = 'PENDENTE' | 'LIBERADA' | 'PAGA' | 'CANCELADA';

export interface SalesCommission {
  id: string;
  organization_id: string;
  seller_id: string;
  sales_order_id: string;
  receivable_id?: string;
  base_amount: number;
  percentage: number;
  commission_amount: number;
  status: CommissionStatus;
  calculated_at: string;
  paid_at?: string;
  idempotency_key?: string;
  created_at: string;
  updated_at: string;
}

export interface ProductCostHistory {
  id: string;
  organization_id: string;
  product_id: string;
  purchase_receipt_id?: string;
  unit_cost: number;
  quantity: number;
  effective_at: string;
  created_at: string;
}

export interface DatabaseSchema {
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
  // Fase 7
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
  stock_ledger_events?: StockLedgerEvent[];
}

// --------------------------------------------------------------------------
// CONTROLE DE LOTES, VALIDADES E RADAR FEFO
// --------------------------------------------------------------------------
export type BatchStatus = 'ATIVO' | 'QUARENTENA' | 'VENCIDO' | 'ESGOTADO';

export interface StockBatch {
  id: string;
  organization_id: string;
  product_id: string;
  product_nome: string;
  sku: string;
  lote: string; // Ex: 'LOTE-2026-A1'
  data_fabricacao?: string;
  data_validade: string; // YYYY-MM-DD
  quantidade_inicial: number;
  quantidade_atual: number;
  warehouse_id: string;
  warehouse_nome: string;
  location_id?: string;
  location_codigo?: string;
  status: BatchStatus;
  observacoes?: string;
  created_at: string;
  updated_at: string;
}

// --------------------------------------------------------------------------
// INTEGRAÇÕES OMNICHANNEL & SINCRONIZAÇÃO EM TEMPO REAL
// --------------------------------------------------------------------------
export type IntegrationChannel = 'MERCADO_LIVRE' | 'SHOPIFY' | 'BLING' | 'TINY' | 'NUVEMSHOP' | 'PDV' | 'API_CUSTOM';

export interface IntegrationApiKey {
  id: string;
  organization_id: string;
  nome: string; // Ex: 'Mercado Livre Loja Oficial', 'Bling ERP Matriz', 'PDV Caixa 01'
  canal: IntegrationChannel;
  api_key: string;
  ativo: boolean;
  permite_consulta_estoque: boolean;
  permite_criar_pedidos: boolean;
  webhook_url?: string;
  total_requisicoes: number;
  ultimo_acesso?: string;
  created_at: string;
}

// --------------------------------------------------------------------------
// CURVA ABC & SUGESTÃO DE REPOSIÇÃO
// --------------------------------------------------------------------------
export type ABCCategory = 'A' | 'B' | 'C';

export interface ABCProductItem {
  product_id: string;
  sku: string;
  nome: string;
  unidade: string;
  custo: number;
  preco_venda: number;
  estoque_atual: number;
  valor_estoque_custo: number; // Capital imobilizado em R$
  unidades_vendidas_90d: number;
  faturamento_90d: number;
  percentual_faturamento: number;
  percentual_acumulado: number;
  classe_abc: ABCCategory;
  dias_sem_venda: number;
  status_giro: 'ALTO_GIRO' | 'MEDIO_GIRO' | 'BAIXO_GIRO' | 'PARADO_CRITICO';
  sugestao_acao: string;
}

export interface ReplenishmentSuggestionItem {
  product_id: string;
  sku: string;
  nome: string;
  unidade: string;
  estoque_atual: number;
  estoque_minimo: number;
  estoque_maximo?: number;
  lead_time_dias: number;
  consumo_medio_diario: number;
  ponto_pedido: number;
  quantidade_sugerida: number;
  custo_unitario: number;
  investimento_estimado: number;
  status_urgencia: 'URGENTE' | 'ALERTA' | 'NORMAL';
  fornecedor_padrao_id?: string;
  fornecedor_padrao_nome?: string;
}

// --------------------------------------------------------------------------
// PREVISÃO DE RUPTURA & COBERTURA DE ESTOQUE (DOR 5)
// --------------------------------------------------------------------------
export type ForecastRiskLevel = 'RUPTURA_IMINENTE' | 'ESTOQUE_CRITICO' | 'EQUILIBRADO' | 'EXCESSO_PARADO';

export interface StockForecastItem {
  product_id: string;
  sku: string;
  codigo_barras?: string;
  nome: string;
  categoria_nome: string;
  unidade: string;
  custo_unitario: number;
  preco_venda: number;
  estoque_atual: number;
  estoque_minimo: number;
  estoque_maximo: number;
  consumo_medio_diario: number;
  lead_time_fornecedor_dias: number;
  dias_cobertura: number; // Ex: 6 dias ou 74 dias
  nivel_risco: ForecastRiskLevel;
  mensagem_diagnostico: string; // Ex: "Você provavelmente ficará sem este produto em 6 dias." ou "Você tem estoque para aproximadamente 74 dias."
  quantidade_sugerida_compra: number;
  investimento_estimado: number;
  fornecedor_padrao_nome?: string;
  fornecedor_padrao_id?: string;
  classe_abc?: 'A' | 'B' | 'C';
}

export interface StockForecastSummary {
  total_itens_avaliados: number;
  itens_ruptura_iminente: number;
  itens_excesso_parado: number;
  itens_equilibrados: number;
  capital_em_risco_ruptura: number;
  capital_parado_excesso: number;
  sugestao_total_investimento: number;
}

// --------------------------------------------------------------------------
// RASTREABILIDADE & QUEM MEXEU NO ESTOQUE (DOR 4)
// --------------------------------------------------------------------------
export interface MovementAuditCard {
  id: string;
  product_id: string;
  product_nome: string;
  sku: string;
  unidade: string;
  data_hora: string;
  data_formatada: string; // Ex: "08/10 09:42"
  hora_formatada: string;
  quantidade: number;
  sinal: '+' | '-';
  saldo_anterior: number;
  saldo_posterior: number;
  operacao_label: string; // Ex: "Saída para venda", "Ajuste de estoque", "Entrada de compra"
  tipo_movimento: string;
  responsavel_nome: string; // Ex: "João", "Carlos", "Marcos"
  responsavel_id: string;
  deposito_nome: string;
  localizacao_codigo: string;
  referencia?: string;
  observacao?: string;
}

// --------------------------------------------------------------------------
// CENTRAL DE CONFIABILIDADE DO ESTOQUE
// --------------------------------------------------------------------------
export type ReliabilityStatus = 'CONCILIADO' | 'DIVERGENTE' | 'PENDENTE_CONFERENCIA';
export type DivergenceType = 'FALTA' | 'SOBRA' | 'ZERADA' | 'SEM_CONTAGEM';

export interface StockReliabilityItem {
  product_id: string;
  sku: string;
  codigo_barras?: string;
  nome: string;
  categoria_nome: string;
  unidade: string;
  custo: number;
  preco_venda: number;
  
  // Saldos
  estoque_sistema: number;
  estoque_contado: number | null;
  divergencia: number;
  divergencia_tipo: DivergenceType;
  impacto_financeiro: number;
  status_confiabilidade: ReliabilityStatus;
  
  // Auditoria de Contagem
  ultima_contagem_data?: string;
  dias_sem_contagem: number;
  sessao_inventario_id?: string;
  
  // Auditoria da Última Alteração
  ultima_movimentacao_data?: string;
  ultima_movimentacao_tipo?: string;
  ultima_movimentacao_quantidade?: number;
  ultima_movimentacao_usuario?: string;
  ultima_movimentacao_motivo?: string;
  
  // Depósito e Localização
  warehouse_id?: string;
  warehouse_nome?: string;
  location_id?: string;
  location_codigo?: string;
}

export interface StockReliabilitySummary {
  produtos_cadastrados: number;
  produtos_conferidos: number;
  produtos_divergentes: number;
  produtos_conciliados: number;
  produtos_pendentes_conferencia: number;
  precisao_atual_percent: number;
  
  // Financeiro
  valor_total_estoque_sistema: number;
  valor_faltas_em_risco: number; // R$ em faltas (risco de ruptura/venda sem estoque)
  valor_sobras_descontroladas: number; // R$ em sobras físicas
  
  alerta_destaque: string;
  top_divergencias: StockReliabilityItem[];
}

// --------------------------------------------------------------------------
// RASTREAMENTO FÍSICO MULTIDEPÓSITO, VEÍCULOS E ÁREAS OPERACIONAIS
// --------------------------------------------------------------------------
export type StockLocationCategory = 
  | 'DEPOSITO_FISICO' 
  | 'VEICULO' 
  | 'AREA_SEPARACAO' 
  | 'AREA_RECEBIMENTO' 
  | 'AREA_EXPEDICAO' 
  | 'QUARENTENA_AVARIA';

export interface StockLocationItemDetail {
  id: string;
  categoria: StockLocationCategory;
  nome_local: string;        // Ex: "Depósito Principal", "Depósito 2", "Veículo 01", "Área de Separação"
  tipo_detalhe: string;      // Ex: "Galpão Central", "Filial Norte", "Caminhão Mercedes ABC-1234", "Bancada Picking Box 01"
  codigo: string;            // Ex: "DEP-01", "DEP-02", "VEI-01", "LOC-SEP"
  quantidade: number;
  unidade: string;
  disponivel_para_venda: boolean;
  observacao?: string;
  
  // Vínculos físicos
  warehouse_id?: string;
  warehouse_nome?: string;
  location_id?: string;
  location_codigo?: string;
  location_tipo?: string;
  vehicle_id?: string;
  vehicle_placa?: string;
  vehicle_modelo?: string;
  manifest_id?: string;
  manifest_number?: string;
  motorista_nome?: string;
}

export interface ProductStockLocationBreakdown {
  product_id: string;
  sku: string;
  codigo_barras?: string;
  nome: string;
  categoria_nome: string;
  unidade: string;
  preco_venda: number;
  custo: number;
  
  // Saldos consolidados
  estoque_total: number;
  disponivel_venda: number;
  locais_count: number;
  
  // Totais por categoria
  total_em_depositos_fixos: number;
  total_em_veiculos: number;
  total_em_separacao: number;
  total_outros: number; // recebimento, quarentena, etc.
  
  // Lista detalhada de cada ponto físico
  locais: StockLocationItemDetail[];
  
  // Resumos compactos para renderização rápida em pills
  depositos_resumo: { nome: string; quantidade: number; codigo: string }[];
  veiculos_resumo: { nome: string; quantidade: number; placa?: string }[];
  areas_operacionais_resumo: { nome: string; quantidade: number; tipo: string }[];
}

export interface StockLocationsOverviewSummary {
  total_skus: number;
  total_unidades_estoque: number;
  skus_multi_local: number;
  percentual_multi_local: number;
  total_em_depositos_fixos: number;
  total_em_veiculos: number;
  total_em_separacao_operacional: number;
  total_pontos_armazenagem: number;
  veiculos_com_estoque_count: number;
}

// --------------------------------------------------------------------------
// PRODUTOS PARADOS & CAPITAL IMOBILIZADO (DOR 6)
// --------------------------------------------------------------------------
export type StockTurnoverVelocity = 'RAPIDO' | 'MEDIO' | 'BAIXO' | 'PARADO_CRITICO';

export interface StagnantProductItem {
  product_id: string;
  sku: string;
  codigo_barras?: string;
  nome: string;
  categoria_nome: string;
  unidade: string;
  custo_unitario: number;
  preco_venda: number;
  estoque_atual: number;
  valor_total_custo: number; // R$ capital imobilizado
  dias_sem_venda: number;    // Ex: 95 dias, 120 dias
  data_ultima_venda?: string;
  velocidade_giro: StockTurnoverVelocity;
  faixa_giro_label: string;  // "Em giro rápido", "Giro médio", "Baixo giro", "Parado (+90 dias)"
  sugestao_desova: string;   // Ação recomendada (queima de estoque, combo, devolução)
}

export interface StagnantStockSummary {
  valor_total_estoque: number;      // Ex: R$ 184.520
  em_giro_rapido: number;           // Ex: R$ 96.200
  giro_medio: number;               // Ex: R$ 48.320
  baixo_giro: number;               // Ex: R$ 16.000
  parado_mais_90d: number;          // Ex: R$ 24.000
  percentual_parado: number;        // Ex: 13.0%
  total_itens_parados: number;
  total_itens_geral: number;
}

// --------------------------------------------------------------------------
// SAÚDE DAS INTEGRAÇÕES & SINCRONIZAÇÃO OMNICHANNEL (DOR 7)
// --------------------------------------------------------------------------
export type IntegrationSyncStatus = 'SINCRONIZADO' | 'PENDENTE' | 'OFFLINE' | 'ERRO';
export type IntegrationChannelType = 
  | 'LOJA_FISICA' 
  | 'ECOMMERCE' 
  | 'MERCADO_LIVRE' 
  | 'SHOPEE' 
  | 'API_FORNECEDOR' 
  | 'BLING' 
  | 'TINY';

export interface IntegrationChannelHealth {
  id: string;
  organization_id: string;
  nome: string;                 // "Loja física", "E-commerce", "Mercado Livre", "Shopee", "API fornecedor"
  canal: IntegrationChannelType;
  icone_tipo: string;
  status: IntegrationSyncStatus; // 'SINCRONIZADO' (🟢), 'PENDENTE' (🟡), 'OFFLINE' (🔴)
  status_badge: string;         // "Sincronizado", "3 produtos pendentes", "Offline"
  produtos_sincronizados: number;
  produtos_pendentes: number;
  produtos_divergentes: number;
  ultima_sincronizacao: string; // Ex: "08/10/2026 - 09:31"
  latencia_ms: number;
  mensagem_erro?: string;
  is_ativo: boolean;
  endpoint_url?: string;
}

export interface IntegrationProductDiscrepancy {
  product_id: string;
  sku: string;
  nome: string;
  saldo_sistema: number;     // Ex: 10
  saldo_loja_fisica?: number; // Ex: 8
  saldo_ecommerce?: number;   // Ex: 6
  saldo_mercado_livre?: number; // Ex: 7
  saldo_shopee?: number;
  status_sync: 'DIVERGENTE' | 'SINCRONIZADO';
  ultima_tentativa: string;
}

export interface IntegrationHealthSummary {
  total_canais: number;
  canais_sincronizados: number;
  canais_com_pendencia: number;
  canais_offline: number;
  taxa_saude_percent: number;
  ultima_sincronizacao_geral: string;
  canais: IntegrationChannelHealth[];
  divergencias_destaque: IntegrationProductDiscrepancy[];
}

// --------------------------------------------------------------------------
// MOTOR DE EVENTOS IMUTÁVEIS DE ESTOQUE (ANTI-MOVIMENTAÇÃO INVISÍVEL - PONTO 8)
// --------------------------------------------------------------------------
export type StockEventType = 
  | 'ENTRADA' 
  | 'SAIDA' 
  | 'VENDA' 
  | 'DEVOLUCAO' 
  | 'TRANSFERENCIA' 
  | 'AJUSTE' 
  | 'PERDA' 
  | 'AVARIA' 
  | 'INVENTARIO' 
  | 'CANCELAMENTO' 
  | 'RESERVA' 
  | 'LIBERACAO_RESERVA';

export const STOCK_EVENT_LABELS: Record<StockEventType, string> = {
  ENTRADA: 'Entrada de mercadoria',
  SAIDA: 'Saída de estoque',
  VENDA: 'Baixa para venda',
  DEVOLUCAO: 'Devolução de mercadoria',
  TRANSFERENCIA: 'Transferência de estoque',
  AJUSTE: 'Ajuste operacional',
  PERDA: 'Perda / Extravio',
  AVARIA: 'Avaria de produto',
  INVENTARIO: 'Ajuste de inventário',
  CANCELAMENTO: 'Cancelamento / Estorno',
  RESERVA: 'Reserva para pedido',
  LIBERACAO_RESERVA: 'Liberação de reserva'
};

export interface StockLedgerEvent {
  id: string;
  organization_id: string;
  event_number: string;        // Ex: "EVT-2026-000842"
  tipo_evento: StockEventType;
  tipo_label: string;
  product_id: string;
  product_nome: string;
  sku: string;
  unidade: string;
  quantidade: number;
  sinal: '+' | '-' | 'NEUTRO';
  user_id: string;
  user_nome: string;
  origem_nome: string;         // Depósito/Local ou Fornecedor
  destino_nome: string;        // Depósito/Local ou Cliente
  motivo: string;
  documento_referencia?: string; // NF-e, Pedido, Romaneio
  saldo_anterior: number;
  saldo_posterior: number;
  saldo_disponivel_anterior: number;
  saldo_disponivel_posterior: number;
  timestamp: string;           // ISO 8601
  data_formatada: string;      // DD/MM HH:mm
  hash_auditoria: string;      // SHA-like hash garantindo imutabilidade
  observacoes?: string;
}

// --------------------------------------------------------------------------
// COCKPIT DOS 8 PILARES DO ESTOQUE (PONTOS 9 & 10)
// --------------------------------------------------------------------------
export type PillarStatus = 'EXCELENTE' | 'ATENCAO' | 'CRITICO';

export interface SystemPillarItem {
  id: number;
  numero: number;
  titulo: string;               // Ex: "1. Estoque Confiável"
  subtitulo: string;            // Ex: "Saldo físico × sistema"
  descricao: string;
  status: PillarStatus;         // EXCELENTE (🟢), ATENCAO (🟡), CRITICO (🔴)
  status_label: string;         // "96.2% Precisão", "100% Auditável", etc.
  metrica_chave: string;        // "87 divergências", "3 em ruptura", etc.
  href: string;                 // Link para a ferramenta
  icone_tipo: string;
}

export interface SystemPillarsCockpit {
  proposta_valor: string;       // "Saiba exatamente o que entrou, o que saiu, onde está e quem movimentou."
  saude_global_percent: number;
  total_pilares_verdes: number;
  total_pilares_atencao: number;
  pilares: SystemPillarItem[];
  alertas_ativos: {
    tipo: 'FALTA' | 'EXCESSO' | 'VALIDADE' | 'DIVERGENCIA' | 'PARADO';
    mensagem: string;
    urgencia: 'ALTA' | 'MEDIA' | 'BAIXA';
    href: string;
  }[];
}



