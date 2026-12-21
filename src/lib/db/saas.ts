import { 
  Organization, 
  User, 
  SaaSPlan, 
  SaaSModuleKey, 
  SubscriptionStatus 
} from './types';
import { Database } from './database';
import { hashCredential } from '../auth/crypto';

export const DEFAULT_SAAS_PLANS: SaaSPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'Plano ideal para pequenas distribuidoras com operação enxuta e foco em vendas e estoque',
    price_monthly: 299,
    max_users: 3,
    max_warehouses: 1,
    max_products: 2000,
    modules: ['cadastros', 'estoque', 'vendas'],
    active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'Para distribuidoras em crescimento com gestão integrada de compras, WMS e logística de entregas',
    price_monthly: 699,
    max_users: 10,
    max_warehouses: 3,
    max_products: 15000,
    modules: ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica'],
    active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'Operação de alta complexidade sem limites com todos os módulos, financeiro e relatórios executivos',
    price_monthly: 1499,
    max_users: 0, // 0 = ilimitado
    max_warehouses: 0, // 0 = ilimitado
    max_products: 0, // 0 = ilimitado
    modules: ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica', 'financeiro', 'relatorios'],
    active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export interface TenantWithStats extends Organization {
  users_count: number;
  warehouses_count: number;
  products_count: number;
  orders_count: number;
  plan: SaaSPlan | null;
  admin_user?: {
    id: string;
    nome: string;
    email: string;
    status: string;
    password?: string;
    ultimo_acesso?: string;
  } | null;
}

export interface CreateTenantInput {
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
  plan_id?: string;
  modules?: SaaSModuleKey[];
  subscription_status?: SubscriptionStatus;
  max_users?: number;
  max_warehouses?: number;
  max_products?: number;
  trial_ends_at?: string;
  // Primeiro Administrador
  admin_nome: string;
  admin_email: string;
  admin_password: string;
  admin_telefone?: string;
}

export interface SaaSMetrics {
  total_tenants: number;
  active_tenants: number;
  trial_tenants: number;
  suspended_tenants: number;
  blocked_tenants: number;
  cancelled_tenants: number;
  mrr_estimated: number;
  total_users: number;
  total_products: number;
  total_orders: number;
  plans_distribution: Record<string, { name: string; count: number; mrr: number }>;
}

export class SaaSService {
  // --------------------------------------------------------------------------
  // 1. GESTÃO DE PLANOS SAAS
  // --------------------------------------------------------------------------
  static getDefaultPlans(): SaaSPlan[] {
    return JSON.parse(JSON.stringify(DEFAULT_SAAS_PLANS));
  }

  static getPlans(): SaaSPlan[] {
    const db = (Database as any).getDbInstance();
    if (!db.saas_plans || db.saas_plans.length === 0) {
      db.saas_plans = this.getDefaultPlans();
      (Database as any).saveDbInstance();
    }
    return db.saas_plans;
  }

  static getPlanById(id: string): SaaSPlan | undefined {
    const plans = this.getPlans();
    return plans.find((p) => p.id === id);
  }

  static savePlan(data: Partial<SaaSPlan> & { name: string }): SaaSPlan {
    const db = (Database as any).getDbInstance();
    if (!db.saas_plans) {
      db.saas_plans = this.getDefaultPlans();
    }

    const now = new Date().toISOString();

    if (data.id) {
      const index = db.saas_plans.findIndex((p: SaaSPlan) => p.id === data.id);
      if (index !== -1) {
        const updated: SaaSPlan = {
          ...db.saas_plans[index],
          ...data,
          updated_at: now,
        };
        db.saas_plans[index] = updated;
        (Database as any).saveDbInstance();
        return updated;
      }
    }

    // Criar novo plano
    const newPlan: SaaSPlan = {
      id: data.id || `plan-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: data.name,
      description: data.description || '',
      price_monthly: typeof data.price_monthly === 'number' ? data.price_monthly : 299,
      max_users: typeof data.max_users === 'number' ? data.max_users : 5,
      max_warehouses: typeof data.max_warehouses === 'number' ? data.max_warehouses : 1,
      max_products: typeof data.max_products === 'number' ? data.max_products : 5000,
      modules: data.modules && data.modules.length > 0 
        ? data.modules 
        : ['cadastros', 'estoque', 'vendas'],
      active: data.active !== undefined ? data.active : true,
      created_at: now,
      updated_at: now,
    };

    db.saas_plans.push(newPlan);
    (Database as any).saveDbInstance();
    return newPlan;
  }

  // --------------------------------------------------------------------------
  // 2. GESTÃO DE TENANTS / DISTRIBUIDORAS
  // --------------------------------------------------------------------------
  static getTenants(filters?: {
    status?: string;
    subscription_status?: string;
    search?: string;
    plan_id?: string;
  }): TenantWithStats[] {
    const db = (Database as any).getDbInstance();
    const plans = this.getPlans();

    // Filtra organizações normais (excluindo a plataforma master de super admin)
    let orgs: Organization[] = (db.organizations || []).filter(
      (o: Organization) => o.id !== 'platform-admin'
    );

    if (filters?.search) {
      const term = filters.search.toLowerCase().trim();
      orgs = orgs.filter(
        (o) =>
          o.nome_fantasia?.toLowerCase().includes(term) ||
          o.razao_social?.toLowerCase().includes(term) ||
          o.cnpj?.includes(term) ||
          o.email?.toLowerCase().includes(term) ||
          o.cidade?.toLowerCase().includes(term)
      );
    }

    if (filters?.status) {
      orgs = orgs.filter((o) => o.status === filters.status);
    }

    if (filters?.subscription_status) {
      orgs = orgs.filter((o) => (o.subscription_status || 'ATIVO') === filters.subscription_status);
    }

    if (filters?.plan_id) {
      orgs = orgs.filter((o) => (o.plan_id || 'starter') === filters.plan_id);
    }

    return orgs.map((org) => {
      const plan = plans.find((p) => p.id === (org.plan_id || 'starter')) || null;
      const orgUsers = (db.users || []).filter((u: User) => u.organization_id === org.id);
      const adminUser = orgUsers.find((u: User) => u.perfil === 'ADMIN');

      return {
        ...org,
        subscription_status: org.subscription_status || (org.status === 'ATIVO' ? 'ATIVO' : 'SUSPENSO'),
        plan_id: org.plan_id || 'starter',
        modules: org.modules || (plan ? plan.modules : ['cadastros', 'estoque', 'vendas']),
        users_count: orgUsers.length,
        warehouses_count: (db.warehouses || []).filter((w: any) => w.organization_id === org.id).length,
        products_count: (db.products || []).filter((p: any) => p.organization_id === org.id).length,
        orders_count: (db.sales_orders || []).filter((o: any) => o.organization_id === org.id).length,
        plan,
        admin_user: adminUser
          ? {
              id: adminUser.id,
              nome: adminUser.nome,
              email: adminUser.email,
              status: adminUser.status,
              password: adminUser.password_hash || adminUser.senha_hash || '',
              ultimo_acesso: adminUser.ultimo_acesso,
            }
          : null,
      };
    });
  }

  static getTenantById(id: string): TenantWithStats | null {
    const db = (Database as any).getDbInstance();
    const org = (db.organizations || []).find((o: Organization) => o.id === id);
    if (!org) return null;

    const plans = this.getPlans();
    const plan = plans.find((p) => p.id === (org.plan_id || 'starter')) || null;
    const orgUsers = (db.users || []).filter((u: User) => u.organization_id === org.id);
    const adminUser = orgUsers.find((u: User) => u.perfil === 'ADMIN');

    return {
      ...org,
      subscription_status: org.subscription_status || (org.status === 'ATIVO' ? 'ATIVO' : 'SUSPENSO'),
      plan_id: org.plan_id || 'starter',
      modules: org.modules || (plan ? plan.modules : ['cadastros', 'estoque', 'vendas']),
      users_count: orgUsers.length,
      warehouses_count: (db.warehouses || []).filter((w: any) => w.organization_id === org.id).length,
      products_count: (db.products || []).filter((p: any) => p.organization_id === org.id).length,
      orders_count: (db.sales_orders || []).filter((o: any) => o.organization_id === org.id).length,
      plan,
      admin_user: adminUser
        ? {
            id: adminUser.id,
            nome: adminUser.nome,
            email: adminUser.email,
            status: adminUser.status,
            password: adminUser.password_hash || adminUser.senha_hash || '',
            ultimo_acesso: adminUser.ultimo_acesso,
          }
        : null,
    };
  }

  static createTenantWithAdmin(data: CreateTenantInput): { org: Organization; admin: User } {
    const db = (Database as any).getDbInstance();

    // Validação de e-mail existente para o administrador
    const emailExistente = (db.users || []).some(
      (u: User) => u.email.toLowerCase() === data.admin_email.toLowerCase()
    );
    if (emailExistente) {
      throw new Error(`Já existe um usuário cadastrado com o e-mail: ${data.admin_email}`);
    }

    // Validação de CNPJ existente
    const cleanCnpj = (data.cnpj || '').replace(/\D/g, '');
    const cnpjExistente = (db.organizations || []).some(
      (o: Organization) => (o.cnpj || '').replace(/\D/g, '') === cleanCnpj && o.id !== 'platform-admin'
    );
    if (cleanCnpj && cnpjExistente) {
      throw new Error(`Já existe uma distribuidora cadastrada com o CNPJ: ${data.cnpj}`);
    }

    // Buscar configurações do plano contratado
    const selectedPlanId = data.plan_id || 'starter';
    const plan = this.getPlanById(selectedPlanId) || this.getPlanById('starter') || DEFAULT_SAAS_PLANS[0];

    const now = new Date().toISOString();
    const orgId = `org-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    const newOrg: Organization = {
      id: orgId,
      nome_fantasia: data.nome_fantasia,
      razao_social: data.razao_social || data.nome_fantasia,
      cnpj: data.cnpj,
      email: data.email,
      telefone: data.telefone,
      logo: data.logo,
      endereco: data.endereco,
      numero: data.numero,
      complemento: data.complemento,
      bairro: data.bairro,
      cidade: data.cidade,
      estado: data.estado,
      cep: data.cep,
      status: 'ATIVO',
      plan_id: plan.id,
      subscription_status: data.subscription_status || 'ATIVO',
      modules: data.subscription_status === 'TRIAL'
        ? ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica', 'financeiro', 'relatorios']
        : (data.modules && data.modules.length > 0 ? data.modules : plan.modules),
      max_users: typeof data.max_users === 'number' ? data.max_users : plan.max_users,
      max_warehouses: typeof data.max_warehouses === 'number' ? data.max_warehouses : plan.max_warehouses,
      max_products: typeof data.max_products === 'number' ? data.max_products : plan.max_products,
      trial_ends_at: data.trial_ends_at || (data.subscription_status === 'TRIAL' ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString() : undefined),
      created_at: now,
      updated_at: now,
    };

    // Cria o usuário administrador geral da distribuidora
    const newAdmin: User = {
      id: `usr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      nome: data.admin_nome,
      email: data.admin_email.toLowerCase().trim(),
      telefone: data.admin_telefone || data.telefone,
      cargo: 'Administrador Geral',
      perfil: 'ADMIN',
      status: 'ATIVO',
      senha_hash: hashCredential(data.admin_password),
      password_hash: hashCredential(data.admin_password),
      is_super_admin: false,
      created_at: now,
      updated_at: now,
    };

    db.organizations.push(newOrg);
    db.users.push(newAdmin);

    // Cria galpão inicial padrão para o novo tenant
    try {
      Database.createWarehouse(
        {
          organization_id: orgId,
          nome: 'Armazém Principal',
          codigo: 'ARM-01',
          tipo_deposito: 'FISICO',
          status: 'ATIVO',
          endereco: data.endereco ? `${data.endereco}, ${data.cidade || ''} - ${data.estado || ''}` : `${data.cidade || 'São Paulo'} - ${data.estado || 'SP'}`,
        },
        { id: newAdmin.id, nome: newAdmin.nome }
      );
    } catch {
      // segue silencioso
    }

    // Auditoria
    Database.logAudit({
      organization_id: orgId,
      user_id: 'superadmin',
      user_nome: 'Super Admin SaaS',
      acao: 'CRIACAO',
      entidade: 'ORGANIZACAO',
      entidade_id: orgId,
      detalhes: `Distribuidora criada via SaaS (${newOrg.nome_fantasia}) com plano ${plan.name} e admin ${newAdmin.email}`,
    });

    (Database as any).saveDbInstance();
    return { org: newOrg, admin: newAdmin };
  }

  static updateTenant(
    id: string, 
    data: Partial<Organization> & { 
      modules?: SaaSModuleKey[];
      subscription_status?: SubscriptionStatus;
    }
  ): Organization {
    const db = (Database as any).getDbInstance();
    const index = (db.organizations || []).findIndex((o: Organization) => o.id === id);
    if (index === -1) {
      throw new Error(`Distribuidora com ID ${id} não encontrada`);
    }

    const currentOrg = db.organizations[index];
    const now = new Date().toISOString();

    // Se mudou de plano e não foram especificados novos módulos, adote os módulos do novo plano
    let newModules = data.modules ?? currentOrg.modules;
    let newMaxUsers = data.max_users ?? currentOrg.max_users;
    let newMaxWarehouses = data.max_warehouses ?? currentOrg.max_warehouses;
    let newMaxProducts = data.max_products ?? currentOrg.max_products;

    if (data.plan_id && data.plan_id !== currentOrg.plan_id) {
      const targetPlan = this.getPlanById(data.plan_id);
      if (targetPlan) {
        if (!data.modules) newModules = targetPlan.modules;
        if (data.max_users === undefined) newMaxUsers = targetPlan.max_users;
        if (data.max_warehouses === undefined) newMaxWarehouses = targetPlan.max_warehouses;
        if (data.max_products === undefined) newMaxProducts = targetPlan.max_products;
      }
    }

    const updatedOrg: Organization = {
      ...currentOrg,
      ...data,
      modules: newModules,
      max_users: newMaxUsers,
      max_warehouses: newMaxWarehouses,
      max_products: newMaxProducts,
      updated_at: now,
    };

    db.organizations[index] = updatedOrg;
    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: id,
      user_id: 'superadmin',
      user_nome: 'Super Admin SaaS',
      acao: 'ATUALIZACAO',
      entidade: 'ORGANIZACAO',
      entidade_id: id,
      detalhes: `Distribuidora atualizada via SaaS (${updatedOrg.nome_fantasia}). Status da assinatura: ${updatedOrg.subscription_status || 'ATIVO'}`,
    });

    return updatedOrg;
  }

  static updateTenantStatus(id: string, status: SubscriptionStatus): Organization {
    const db = (Database as any).getDbInstance();
    const index = (db.organizations || []).findIndex((o: Organization) => o.id === id);
    if (index === -1) {
      throw new Error(`Distribuidora com ID ${id} não encontrada`);
    }

    const org = db.organizations[index];
    org.subscription_status = status;
    org.updated_at = new Date().toISOString();

    // Se estiver bloqueado ou cancelado, inativa a organização no sistema
    if (status === 'BLOQUEADO' || status === 'CANCELADO') {
      org.status = 'INATIVO';
    } else if (status === 'ATIVO' || status === 'TRIAL') {
      org.status = 'ATIVO';
    }

    db.organizations[index] = org;
    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: id,
      user_id: 'superadmin',
      user_nome: 'Super Admin SaaS',
      acao: 'STATUS',
      entidade: 'ORGANIZACAO',
      entidade_id: id,
      detalhes: `Status da assinatura alterado para ${status}`,
    });

    return org;
  }

  // --------------------------------------------------------------------------
  // 3. MÉTRICAS GLOBAIS DO SAAS (SUPER ADMIN)
  // --------------------------------------------------------------------------
  static getSaaSMetrics(): SaaSMetrics {
    const db = (Database as any).getDbInstance();
    const plans = this.getPlans();

    // Filtra organizações de clientes (ignora a plataforma master de super admin)
    const clientOrgs: Organization[] = (db.organizations || []).filter(
      (o: Organization) => o.id !== 'platform-admin'
    );

    let activeTenants = 0;
    let trialTenants = 0;
    let suspendedTenants = 0;
    let blockedTenants = 0;
    let cancelledTenants = 0;
    let mrrEstimated = 0;

    const plansDistribution: Record<string, { name: string; count: number; mrr: number }> = {};
    for (const plan of plans) {
      plansDistribution[plan.id] = { name: plan.name, count: 0, mrr: 0 };
    }

    for (const org of clientOrgs) {
      const subStatus = org.subscription_status || (org.status === 'ATIVO' ? 'ATIVO' : 'SUSPENSO');
      const plan = plans.find((p) => p.id === (org.plan_id || 'starter')) || plans[0];

      if (subStatus === 'ATIVO') {
        activeTenants++;
        if (plan) {
          mrrEstimated += plan.price_monthly;
          if (plansDistribution[plan.id]) {
            plansDistribution[plan.id].count += 1;
            plansDistribution[plan.id].mrr += plan.price_monthly;
          }
        }
      } else if (subStatus === 'TRIAL') {
        trialTenants++;
        if (plan && plansDistribution[plan.id]) {
          plansDistribution[plan.id].count += 1;
        }
      } else if (subStatus === 'SUSPENSO') {
        suspendedTenants++;
      } else if (subStatus === 'BLOQUEADO') {
        blockedTenants++;
      } else if (subStatus === 'CANCELADO') {
        cancelledTenants++;
      }
    }

    // Contagem de usuários, produtos e pedidos de clientes
    const clientOrgIds = new Set(clientOrgs.map((o) => o.id));
    const totalUsers = (db.users || []).filter((u: User) => clientOrgIds.has(u.organization_id)).length;
    const totalProducts = (db.products || []).filter((p: any) => clientOrgIds.has(p.organization_id)).length;
    const totalOrders = (db.sales_orders || []).filter((o: any) => clientOrgIds.has(o.organization_id)).length;

    return {
      total_tenants: clientOrgs.length,
      active_tenants: activeTenants,
      trial_tenants: trialTenants,
      suspended_tenants: suspendedTenants,
      blocked_tenants: blockedTenants,
      cancelled_tenants: cancelledTenants,
      mrr_estimated: mrrEstimated,
      total_users: totalUsers,
      total_products: totalProducts,
      total_orders: totalOrders,
      plans_distribution: plansDistribution,
    };
  }

  // --------------------------------------------------------------------------
  // 4. SEED DO SUPER ADMIN DO SAAS
  // --------------------------------------------------------------------------
  static ensureSuperAdmin(): { user: User; org: Organization } {
    // Desktop offline mode: desativado para nunca criar org/usuários SaaS
    return { user: {} as User, org: {} as Organization };
  }
  private static _unusedEnsureSuperAdmin(): { user: User; org: Organization } {
    const db = (Database as any).getDbInstance();

    // 1. Garantir organização da plataforma OmniStock
    let platformOrg = (db.organizations || []).find((o: Organization) => o.id === 'platform-admin');
    const now = new Date().toISOString();

    if (!platformOrg) {
      platformOrg = {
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
        modules: ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica', 'financeiro', 'relatorios'],
        created_at: now,
        updated_at: now,
      };
      db.organizations.unshift(platformOrg);
    }

    // 2. Garantir usuários Super Admin da Plataforma SaaS
    const superAdminsConfig = [
      {
        id: 'usr-superadmin-aisyncweb',
        email: 'aisyncweb@gmail.com',
        nome: 'Super Administrador SaaS',
        password: 'sehospedeadmin@2828',
      },
      {
        id: 'usr-superadmin-master',
        email: 'superadmin@omnistock.com.br',
        nome: 'Super Administrador OmniStock',
        password: 'admin123',
      },
    ];

    let returnedUser: User | null = null;

    for (const adminCfg of superAdminsConfig) {
      let adminUser = (db.users || []).find(
        (u: User) => u.email.toLowerCase() === adminCfg.email.toLowerCase()
      );

      const passHash = hashCredential(adminCfg.password);

      if (!adminUser) {
        adminUser = {
          id: adminCfg.id,
          organization_id: 'platform-admin',
          nome: adminCfg.nome,
          email: adminCfg.email,
          telefone: '(11) 99999-9999',
          cargo: 'Super Administrador SaaS',
          perfil: 'SUPER_ADMIN',
          status: 'ATIVO',
          senha_hash: passHash,
          password_hash: passHash,
          is_super_admin: true,
          created_at: now,
          updated_at: now,
        };
        db.users.unshift(adminUser);
      } else {
        adminUser.perfil = 'SUPER_ADMIN';
        adminUser.is_super_admin = true;
        adminUser.status = 'ATIVO';
        adminUser.organization_id = 'platform-admin';
        adminUser.password_hash = passHash;
        adminUser.senha_hash = passHash;
        adminUser.updated_at = now;
      }

      if (!returnedUser || adminCfg.email === 'aisyncweb@gmail.com') {
        returnedUser = adminUser;
      }
    }

    const superAdminUser = returnedUser!;

    // 3. Garantir distribuidora de demonstração e usuários padrão operacionais
    let demoOrg = (db.organizations || []).find((o: Organization) => o.id === 'distribuidora-demo');
    if (!demoOrg) {
      demoOrg = {
        id: 'distribuidora-demo',
        nome_fantasia: 'Distribuidora Central Brasil',
        razao_social: 'Distribuidora Central Brasil de Alimentos e Bebidas Ltda',
        cnpj: '12.345.678/0001-90',
        email: 'contato@distribuidora.com.br',
        telefone: '(11) 3456-7890',
        endereco: 'Rodovia Anhanguera',
        numero: 'KM 18',
        bairro: 'Distrito Industrial',
        cidade: 'São Paulo',
        estado: 'SP',
        cep: '05120-000',
        status: 'ATIVO',
        plan_id: 'enterprise',
        subscription_status: 'ATIVO',
        modules: ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica', 'financeiro', 'relatorios'],
        created_at: now,
        updated_at: now,
      };
      db.organizations.push(demoOrg);
    }

    const demoUsers = [
      {
        id: 'usr-demo-admin',
        organization_id: 'distribuidora-demo',
        nome: 'Carlos Eduardo Mendes',
        email: 'admin@distribuidora.com.br',
        telefone: '(11) 98888-1111',
        cargo: 'Gerente Geral / Administrador',
        perfil: 'ADMIN' as const,
        status: 'ATIVO' as const,
        senha_hash: 'admin123',
        password_hash: 'admin123',
        pin: '123456',
      },
      {
        id: 'usr-demo-operador',
        organization_id: 'distribuidora-demo',
        nome: 'João Silva',
        email: 'operador@distribuidora.com.br',
        telefone: '(11) 98888-2222',
        cargo: 'Encarregado de Estoque & WMS',
        perfil: 'OPERADOR' as const,
        status: 'ATIVO' as const,
        senha_hash: 'operador123',
        password_hash: 'operador123',
        pin: '123456',
      },
      {
        id: 'usr-demo-financeiro',
        organization_id: 'distribuidora-demo',
        nome: 'Mariana Costa',
        email: 'financeiro@distribuidora.com.br',
        telefone: '(11) 98888-3333',
        cargo: 'Gestora Financeira & Faturamento',
        perfil: 'FINANCEIRO' as const,
        status: 'ATIVO' as const,
        senha_hash: 'financeiro123',
        password_hash: 'financeiro123',
        pin: '123456',
      },
      {
        id: 'usr-demo-vendas',
        organization_id: 'distribuidora-demo',
        nome: 'Ricardo Alves',
        email: 'vendas@distribuidora.com.br',
        telefone: '(11) 98888-4444',
        cargo: 'Representante Comercial',
        perfil: 'VENDEDOR' as const,
        status: 'ATIVO' as const,
        senha_hash: 'vendas123',
        password_hash: 'vendas123',
        pin: '123456',
      },
    ];

    for (const du of demoUsers) {
      const existing = (db.users || []).find((u: User) => u.email.toLowerCase() === du.email.toLowerCase());
      if (!existing) {
        db.users.push({
          ...du,
          created_at: now,
          updated_at: now,
        });
      } else {
        existing.password_hash = du.password_hash;
        existing.senha_hash = du.senha_hash;
        existing.pin = du.pin;
        existing.perfil = du.perfil;
        existing.status = 'ATIVO';
        existing.organization_id = du.organization_id;
      }
    }

    (Database as any).saveDbInstance();
    return { user: superAdminUser, org: platformOrg };
  }

  // --------------------------------------------------------------------------
  // 5. VALIDAÇÃO DE ACESSO A MÓDULO POR PLANO
  // --------------------------------------------------------------------------
  static checkModuleAccess(orgId: string, moduleKey: SaaSModuleKey): boolean {
    if (!orgId) return false;
    if (orgId === 'platform-admin') return true;

    const db = (Database as any).getDbInstance();
    const org = (db.organizations || []).find((o: Organization) => o.id === orgId);
    if (!org) return false;

    // Se a organização estiver suspensa ou bloqueada, bloqueia acesso a módulos
    if (org.subscription_status === 'SUSPENSO' || org.subscription_status === 'BLOQUEADO' || org.subscription_status === 'CANCELADO') {
      return false;
    }

    // Se módulos foram customizados na organização
    if (org.modules && Array.isArray(org.modules)) {
      return org.modules.includes(moduleKey);
    }

    // Fallback: verificar módulos do plano contratado
    const plan = this.getPlanById(org.plan_id || 'starter');
    if (plan && plan.modules) {
      return plan.modules.includes(moduleKey);
    }

    // Se não tiver configuração alguma (organização pré-existente legado), libera módulos básicos
    return ['cadastros', 'estoque', 'vendas'].includes(moduleKey);
  }

  // --------------------------------------------------------------------------
  // 6. GESTÃO DE SENHA DO SUPER ADMIN & CREDENCIAIS DE BACKUP DE TENANTS
  // --------------------------------------------------------------------------
  static changeSuperAdminPassword(newPassword: string, currentPassword?: string, superAdminId?: string): void {
    const db = (Database as any).getDbInstance();
    const adminUser = (db.users || []).find(
      (u: User) => (superAdminId && u.id === superAdminId) || u.email.toLowerCase() === 'superadmin@omnistock.com.br' || u.perfil === 'SUPER_ADMIN'
    );

    if (!adminUser) {
      throw new Error('Usuário Super Administrador não encontrado');
    }

    if (currentPassword) {
      const stored = adminUser.password_hash || adminUser.senha_hash || '';
      if (stored !== currentPassword) {
        throw new Error('Senha atual incorreta');
      }
    }

    if (!newPassword || newPassword.trim().length < 4) {
      throw new Error('A nova senha deve ter no mínimo 4 caracteres');
    }

    adminUser.password_hash = newPassword.trim();
    adminUser.senha_hash = newPassword.trim();
    adminUser.updated_at = new Date().toISOString();

    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: 'platform-admin',
      user_id: adminUser.id,
      user_nome: adminUser.nome,
      acao: 'ALTERACAO_SENHA_SUPER_ADMIN',
      entidade: 'USUARIO',
      entidade_id: adminUser.id,
      detalhes: 'Senha do Super Administrador SaaS foi alterada com sucesso',
    });
  }

  static resetTenantAdminPassword(tenantId: string, newPassword: string, author: { id: string; nome: string }): { user: User; newPassword: string } {
    const db = (Database as any).getDbInstance();
    const org = (db.organizations || []).find((o: Organization) => o.id === tenantId);
    if (!org) {
      throw new Error('Distribuidora não encontrada');
    }

    const adminUser = (db.users || []).find(
      (u: User) => u.organization_id === tenantId && (u.perfil === 'ADMIN' || u.cargo.toLowerCase().includes('admin'))
    );

    if (!adminUser) {
      throw new Error('Usuário administrador da distribuidora não foi encontrado');
    }

    if (!newPassword || newPassword.trim().length < 4) {
      throw new Error('A nova senha deve ter no mínimo 4 caracteres');
    }

    const hashedPassword = hashCredential(newPassword.trim());
    adminUser.password_hash = hashedPassword;
    adminUser.senha_hash = hashedPassword;
    adminUser.updated_at = new Date().toISOString();

    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: tenantId,
      user_id: author.id,
      user_nome: author.nome,
      acao: 'REDEFINICAO_SENHA_TENANT',
      entidade: 'USUARIO',
      entidade_id: adminUser.id,
      detalhes: `Senha do administrador da distribuidora "${org.nome_fantasia || org.razao_social}" foi redefinida pelo Super Admin`,
    });

    return { user: adminUser, newPassword: newPassword.trim() };
  }

  static exportTenantCredentials(): Array<{
    tenant_id: string;
    razao_social: string;
    nome_fantasia: string;
    cnpj: string;
    email_empresa: string;
    telefone: string;
    plano: string;
    status_assinatura: string;
    admin_nome: string;
    admin_email: string;
    admin_senha: string;
    criado_em: string;
  }> {
    const tenants = this.getTenants();
    return tenants.map((t) => ({
      tenant_id: t.id,
      razao_social: t.razao_social || t.nome_fantasia,
      nome_fantasia: t.nome_fantasia,
      cnpj: t.cnpj || '',
      email_empresa: t.email || '',
      telefone: t.telefone || '',
      plano: t.plan?.name || t.plan_id || 'Starter',
      status_assinatura: t.subscription_status || t.status,
      admin_nome: t.admin_user?.nome || 'Não vinculado',
      admin_email: t.admin_user?.email || '',
      admin_senha: t.admin_user?.password || '',
      criado_em: t.created_at || '',
    }));
  }
}
