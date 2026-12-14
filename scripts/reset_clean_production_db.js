const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'database.json');

const now = new Date().toISOString();

const cleanDatabase = {
  organizations: [
    {
      id: 'platform-admin',
      nome_fantasia: 'OmniStock SaaS Platform',
      razao_social: 'OmniStock Tecnologia e Gestão SaaS Ltda',
      cnpj: '00.000.000/0001-00',
      email: 'superadmin@omnistock.com.br',
      telefone: '(11) 99999-9999',
      endereco: 'Av. Paulista',
      numero: '1000',
      bairro: 'Bela Vista',
      cidade: 'São Paulo',
      estado: 'SP',
      cep: '01310-100',
      status: 'ATIVO',
      plan_id: 'enterprise',
      subscription_status: 'ATIVO',
      modules: [
        'cadastros',
        'estoque',
        'compras',
        'vendas',
        'wms',
        'logistica',
        'financeiro',
        'relatorios'
      ],
      created_at: now,
      updated_at: now
    }
  ],
  users: [
    {
      id: 'usr-superadmin-master',
      organization_id: 'platform-admin',
      nome: 'Super Administrador OmniStock',
      email: 'superadmin@omnistock.com.br',
      telefone: '(11) 99999-9999',
      cargo: 'Super Administrador SaaS',
      perfil: 'SUPER_ADMIN',
      status: 'ATIVO',
      senha_hash: 'admin123',
      password_hash: 'admin123',
      is_super_admin: true,
      created_at: now,
      updated_at: now
    }
  ],
  saas_plans: [
    {
      id: 'starter',
      name: 'Starter (Pequeno Estoque)',
      description: 'Ideal para pequenas distribuidoras e operações locais em fase inicial.',
      price_monthly: 299,
      max_users: 3,
      max_warehouses: 1,
      max_products: 2000,
      modules: ['cadastros', 'estoque', 'vendas'],
      active: true,
      created_at: now,
      updated_at: now
    },
    {
      id: 'pro',
      name: 'Pro (Médio Estoque)',
      description: 'Para distribuidoras regionais com separação física (WMS), rotas de entrega e compras.',
      price_monthly: 699,
      max_users: 10,
      max_warehouses: 3,
      max_products: 15000,
      modules: ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica'],
      active: true,
      created_at: now,
      updated_at: now
    },
    {
      id: 'enterprise',
      name: 'Enterprise (Grande Distribuidora)',
      description: 'Operação completa sem limites com WMS, Logística, Financeiro e DRE de Margem.',
      price_monthly: 1499,
      max_users: 0,
      max_warehouses: 0,
      max_products: 0,
      modules: ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica', 'financeiro', 'relatorios'],
      active: true,
      created_at: now,
      updated_at: now
    }
  ],
  saas_quotes: [],
  saas_broadcasts: [],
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
  picking_tasks: [],
  picking_task_items: [],
  picking_discrepancies: [],
  checking_tasks: [],
  checking_task_items: [],
  checking_discrepancies: [],
  shipments: [],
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
  product_cost_history: []
};

fs.writeFileSync(dbPath, JSON.stringify(cleanDatabase, null, 2), 'utf-8');
console.log('✅ Banco de dados data/database.json foi limpo com sucesso para PRODUÇÃO!');
console.log('Total organizações mantidas:', cleanDatabase.organizations.length, '(platform-admin)');
console.log('Total usuários mantidos:', cleanDatabase.users.length, '(superadmin)');
console.log('Total planos oficiais mantidos:', cleanDatabase.saas_plans.length);
