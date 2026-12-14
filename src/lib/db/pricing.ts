import { 
  SaaSQuote, 
  QuoteStatus, 
  BillingCycle, 
  SaaSModuleKey, 
  Organization, 
  User 
} from './types';
import { Database } from './database';
import { SaaSService } from './saas';

export const BASIC_MODULES: SaaSModuleKey[] = ['cadastros', 'estoque', 'vendas'];

export const MODULE_PRICES: Record<SaaSModuleKey, number> = {
  cadastros: 0,
  estoque: 0,
  vendas: 0,
  wms: 149,
  logistica: 199,
  financeiro: 149,
  compras: 99,
  relatorios: 99,
};

export const MODULE_LABELS: Record<SaaSModuleKey, string> = {
  cadastros: 'Cadastros Gerais',
  estoque: 'Controle de Estoque & Armazenagem',
  vendas: 'Gestão Comercial & Pedidos',
  wms: 'WMS Avançado & Separação',
  logistica: 'Logística, Frotas & Entregas',
  financeiro: 'Financeiro, Contas & Fluxo de Caixa',
  compras: 'Compras & Gestão de Fornecedores',
  relatorios: 'Relatórios Gerenciais & Indicadores',
};

export interface PricingCalculationParams {
  skus_count: number;
  users_count: number;
  warehouses_count: number;
  modules: SaaSModuleKey[];
  billing_cycle: BillingCycle;
  discount_percent?: number;
  setup_fee?: number;
}

export interface PricingCalculationResult {
  skus_count: number;
  users_count: number;
  warehouses_count: number;
  selected_modules: SaaSModuleKey[];
  billing_cycle: BillingCycle;

  // Faixa de SKUs
  tier_name: string;
  included_users: number;
  included_warehouses: number;
  extra_users: number;
  extra_warehouses: number;

  // Componentes de preço
  base_skus_price: number;
  extra_users_price: number;
  extra_warehouses_price: number;
  modules_price: number;
  modules_breakdown: {
    module: SaaSModuleKey;
    label: string;
    price: number;
    included: boolean;
  }[];

  // Totais e Descontos
  subtotal_monthly: number;
  discount_percent: number;
  commercial_discount_amount: number;
  annual_discount_percent: number;
  annual_discount_amount: number;

  monthly_price: number;
  annual_price: number;
  setup_fee: number;
  annual_savings: number;
}

export interface CreateQuoteInput {
  client_name: string;
  client_trade_name?: string;
  client_document?: string;
  client_email: string;
  client_phone?: string;
  city?: string;
  state?: string;
  skus_count: number;
  users_count: number;
  warehouses_count: number;
  selected_modules: SaaSModuleKey[];
  billing_cycle: BillingCycle;
  discount_percent?: number;
  setup_fee?: number;
  status?: QuoteStatus;
  valid_until?: string;
  notes?: string;
}

export interface SaaSQuoteMetrics {
  total_quotes: number;
  open_quotes: number;
  approved_quotes: number;
  rejected_quotes: number;
  expired_quotes: number;
  pipeline_mrr: number;
  pipeline_annual: number;
  total_converted_mrr: number;
  total_converted_annual: number;
  conversion_rate: number;
  avg_monthly_ticket: number;
}

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export class SaaSPricingService {
  /**
   * 1. Motor de Cálculo de Precificação Dinâmica
   */
  static calculatePricing(params: PricingCalculationParams): PricingCalculationResult {
    const skus = Math.max(0, Number(params.skus_count) || 0);
    const users = Math.max(1, Number(params.users_count) || 1);
    const warehouses = Math.max(1, Number(params.warehouses_count) || 1);
    const billingCycle = params.billing_cycle || 'MENSAL';
    const discountPercent = Math.min(100, Math.max(0, Number(params.discount_percent) || 0));

    // Determinar Faixa de SKUs
    let base_skus_price = 199;
    let included_users = 2;
    let included_warehouses = 1;
    let tier_name = 'Até 1.000 SKUs (Starter)';

    if (skus <= 1000) {
      base_skus_price = 199;
      included_users = 2;
      included_warehouses = 1;
      tier_name = 'Até 1.000 SKUs';
    } else if (skus <= 5000) {
      base_skus_price = 399;
      included_users = 5;
      included_warehouses = 1;
      tier_name = '1.001 a 5.000 SKUs';
    } else if (skus <= 15000) {
      base_skus_price = 699;
      included_users = 10;
      included_warehouses = 2;
      tier_name = '5.001 a 15.000 SKUs';
    } else if (skus <= 50000) {
      base_skus_price = 1199;
      included_users = 20;
      included_warehouses = 3;
      tier_name = '15.001 a 50.000 SKUs';
    } else {
      const extraSkus = skus - 50000;
      base_skus_price = 1199 + extraSkus * 0.02;
      included_users = 20;
      included_warehouses = 3;
      tier_name = 'Acima de 50.000 SKUs (Custom)';
    }

    base_skus_price = roundTwo(base_skus_price);

    // Usuários adicionais: R$ 39/mês por usuário que exceder o incluso
    const extra_users = Math.max(0, users - included_users);
    const extra_users_price = roundTwo(extra_users * 39);

    // Galpões adicionais: R$ 120/mês por galpão que exceder o incluso
    const extra_warehouses = Math.max(0, warehouses - included_warehouses);
    const extra_warehouses_price = roundTwo(extra_warehouses * 120);

    // Módulos adicionais
    const requestedModules = params.modules && Array.isArray(params.modules) ? params.modules : [];
    // Garante que os módulos básicos estão presentes na seleção final
    const selected_modules: SaaSModuleKey[] = Array.from(
      new Set([...BASIC_MODULES, ...requestedModules])
    );

    let modules_price = 0;
    const modules_breakdown = selected_modules.map((mod) => {
      const price = MODULE_PRICES[mod] ?? 0;
      const isBasic = BASIC_MODULES.includes(mod);
      if (!isBasic) {
        modules_price += price;
      }
      return {
        module: mod,
        label: MODULE_LABELS[mod] || mod,
        price,
        included: isBasic,
      };
    });
    modules_price = roundTwo(modules_price);

    // Subtotal Mensal (Preço bruto sem descontos)
    const subtotal_monthly = roundTwo(
      base_skus_price + extra_users_price + extra_warehouses_price + modules_price
    );

    // Desconto Comercial (%)
    const commercial_discount_amount = roundTwo(
      subtotal_monthly * (discountPercent / 100)
    );
    const after_commercial = roundTwo(subtotal_monthly - commercial_discount_amount);

    // Desconto Anual: se ANUAL, 15% de desconto adicional
    const annual_discount_percent = billingCycle === 'ANUAL' ? 15 : 0;
    const annual_discount_amount = billingCycle === 'ANUAL'
      ? roundTwo(after_commercial * 0.15)
      : 0;

    const monthly_price = billingCycle === 'ANUAL'
      ? roundTwo(after_commercial - annual_discount_amount)
      : after_commercial;

    const annual_price = roundTwo(monthly_price * 12);

    // Economia anual se optar pelo plano anual vs mensal
    const regularAnnualCost = roundTwo(after_commercial * 12);
    const annualCostWithDiscount = roundTwo(after_commercial * 0.85 * 12);
    const annual_savings = roundTwo(regularAnnualCost - annualCostWithDiscount);

    // Setup Fee sugerido (pequeno: 800, médio: 1500, grande: 2500)
    let suggestedSetup = 800;
    if (skus > 15000) {
      suggestedSetup = 2500;
    } else if (skus > 5000) {
      suggestedSetup = 1500;
    }

    const setup_fee = typeof params.setup_fee === 'number' && !isNaN(params.setup_fee)
      ? Math.max(0, roundTwo(params.setup_fee))
      : suggestedSetup;

    return {
      skus_count: skus,
      users_count: users,
      warehouses_count: warehouses,
      selected_modules,
      billing_cycle: billingCycle,
      tier_name,
      included_users,
      included_warehouses,
      extra_users,
      extra_warehouses,
      base_skus_price,
      extra_users_price,
      extra_warehouses_price,
      modules_price,
      modules_breakdown,
      subtotal_monthly,
      discount_percent: discountPercent,
      commercial_discount_amount,
      annual_discount_percent,
      annual_discount_amount,
      monthly_price,
      annual_price,
      setup_fee,
      annual_savings,
    };
  }

  /**
   * 2. Gerador de Número de Orçamento sequencial (ORC-YYYY-XXXX)
   */
  static generateQuoteNumber(): string {
    const db = (Database as any).getDbInstance();
    const year = new Date().getFullYear();
    const prefix = `ORC-${year}-`;

    const existingQuotes = (db.saas_quotes || []).filter(
      (q: SaaSQuote) => q.quote_number && q.quote_number.startsWith(prefix)
    );

    let maxNum = 0;
    for (const q of existingQuotes) {
      const parts = q.quote_number.split('-');
      if (parts.length === 3) {
        const num = parseInt(parts[2], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    }

    const nextSeq = maxNum + 1;
    return `${prefix}${String(nextSeq).padStart(4, '0')}`;
  }

  /**
   * 3. Criação de Orçamento
   */
  static createQuote(data: CreateQuoteInput, author: string): SaaSQuote {
    if (!data.client_name || !data.client_name.trim()) {
      throw new Error('A razão social ou nome da distribuidora é obrigatório');
    }
    if (!data.client_email || !data.client_email.trim()) {
      throw new Error('O e-mail de contato da distribuidora é obrigatório');
    }

    const pricing = this.calculatePricing({
      skus_count: data.skus_count,
      users_count: data.users_count,
      warehouses_count: data.warehouses_count,
      modules: data.selected_modules,
      billing_cycle: data.billing_cycle,
      discount_percent: data.discount_percent,
      setup_fee: data.setup_fee,
    });

    const now = new Date();
    const defaultValidUntil = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    const newQuote: SaaSQuote = {
      id: `quote-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      quote_number: this.generateQuoteNumber(),
      client_name: data.client_name.trim(),
      client_trade_name: data.client_trade_name?.trim() || undefined,
      client_document: data.client_document?.trim() || undefined,
      client_email: data.client_email.toLowerCase().trim(),
      client_phone: data.client_phone?.trim() || undefined,
      city: data.city?.trim() || undefined,
      state: data.state?.trim() || undefined,
      skus_count: pricing.skus_count,
      users_count: pricing.users_count,
      warehouses_count: pricing.warehouses_count,
      selected_modules: pricing.selected_modules,
      billing_cycle: pricing.billing_cycle,
      base_skus_price: pricing.base_skus_price,
      extra_users_price: pricing.extra_users_price,
      extra_warehouses_price: pricing.extra_warehouses_price,
      modules_price: pricing.modules_price,
      discount_percent: pricing.discount_percent,
      monthly_price: pricing.monthly_price,
      annual_price: pricing.annual_price,
      setup_fee: pricing.setup_fee,
      status: data.status || 'RASCUNHO',
      valid_until: data.valid_until || defaultValidUntil,
      notes: data.notes?.trim() || undefined,
      created_by: author || 'superadmin',
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    const db = (Database as any).getDbInstance();
    if (!db.saas_quotes) {
      db.saas_quotes = [];
    }
    db.saas_quotes.push(newQuote);
    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: 'platform-admin',
      user_id: author || 'superadmin',
      user_nome: author || 'Super Admin SaaS',
      acao: 'CRIACAO',
      entidade: 'ORGANIZACAO',
      entidade_id: newQuote.id,
      detalhes: `Orçamento ${newQuote.quote_number} gerado para ${newQuote.client_name} (R$ ${newQuote.monthly_price}/mês)`,
    });

    return newQuote;
  }

  /**
   * 4. Listagem de Orçamentos com Filtros
   */
  static getQuotes(filters?: { status?: string; search?: string }): SaaSQuote[] {
    const db = (Database as any).getDbInstance();
    let quotes: SaaSQuote[] = [...(db.saas_quotes || [])];

    if (filters?.status) {
      quotes = quotes.filter((q) => q.status === filters.status);
    }

    if (filters?.search) {
      const term = filters.search.toLowerCase().trim();
      quotes = quotes.filter(
        (q) =>
          q.quote_number?.toLowerCase().includes(term) ||
          q.client_name?.toLowerCase().includes(term) ||
          q.client_trade_name?.toLowerCase().includes(term) ||
          q.client_document?.includes(term) ||
          q.client_email?.toLowerCase().includes(term) ||
          q.city?.toLowerCase().includes(term)
      );
    }

    // Ordenar do mais recente para o mais antigo
    return quotes.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  /**
   * 5. Busca de Orçamento por ID
   */
  static getQuoteById(id: string): SaaSQuote | null {
    const db = (Database as any).getDbInstance();
    return (db.saas_quotes || []).find((q: SaaSQuote) => q.id === id) || null;
  }

  /**
   * 6. Atualização de Orçamento
   */
  static updateQuote(
    id: string,
    data: Partial<CreateQuoteInput> & { status?: QuoteStatus; valid_until?: string },
    author: string
  ): SaaSQuote {
    const db = (Database as any).getDbInstance();
    const index = (db.saas_quotes || []).findIndex((q: SaaSQuote) => q.id === id);
    if (index === -1) {
      throw new Error(`Orçamento com ID ${id} não encontrado`);
    }

    const existing = db.saas_quotes[index];

    const skus_count = data.skus_count !== undefined ? Number(data.skus_count) : existing.skus_count;
    const users_count = data.users_count !== undefined ? Number(data.users_count) : existing.users_count;
    const warehouses_count = data.warehouses_count !== undefined ? Number(data.warehouses_count) : existing.warehouses_count;
    const modules = data.selected_modules !== undefined ? data.selected_modules : existing.selected_modules;
    const billing_cycle = data.billing_cycle !== undefined ? data.billing_cycle : existing.billing_cycle;
    const discount_percent = data.discount_percent !== undefined ? Number(data.discount_percent) : existing.discount_percent;
    const setup_fee = data.setup_fee !== undefined ? Number(data.setup_fee) : existing.setup_fee;

    const pricing = this.calculatePricing({
      skus_count,
      users_count,
      warehouses_count,
      modules,
      billing_cycle,
      discount_percent,
      setup_fee,
    });

    const now = new Date().toISOString();
    const updated: SaaSQuote = {
      ...existing,
      client_name: data.client_name ? data.client_name.trim() : existing.client_name,
      client_trade_name: data.client_trade_name !== undefined ? data.client_trade_name?.trim() : existing.client_trade_name,
      client_document: data.client_document !== undefined ? data.client_document?.trim() : existing.client_document,
      client_email: data.client_email ? data.client_email.toLowerCase().trim() : existing.client_email,
      client_phone: data.client_phone !== undefined ? data.client_phone?.trim() : existing.client_phone,
      city: data.city !== undefined ? data.city?.trim() : existing.city,
      state: data.state !== undefined ? data.state?.trim() : existing.state,
      skus_count,
      users_count,
      warehouses_count,
      selected_modules: pricing.selected_modules,
      billing_cycle,
      base_skus_price: pricing.base_skus_price,
      extra_users_price: pricing.extra_users_price,
      extra_warehouses_price: pricing.extra_warehouses_price,
      modules_price: pricing.modules_price,
      discount_percent: pricing.discount_percent,
      monthly_price: pricing.monthly_price,
      annual_price: pricing.annual_price,
      setup_fee: pricing.setup_fee,
      status: data.status || existing.status,
      valid_until: data.valid_until || existing.valid_until,
      notes: data.notes !== undefined ? data.notes : existing.notes,
      updated_at: now,
    };

    db.saas_quotes[index] = updated;
    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: 'platform-admin',
      user_id: author || 'superadmin',
      user_nome: author || 'Super Admin SaaS',
      acao: 'ATUALIZACAO',
      entidade: 'ORGANIZACAO',
      entidade_id: updated.id,
      detalhes: `Orçamento ${updated.quote_number} atualizado - R$ ${updated.monthly_price}/mês`,
    });

    return updated;
  }

  /**
   * 7. Atualização do Status do Orçamento
   */
  static updateQuoteStatus(id: string, status: QuoteStatus, author: string): SaaSQuote {
    const db = (Database as any).getDbInstance();
    const quote = (db.saas_quotes || []).find((q: SaaSQuote) => q.id === id);
    if (!quote) {
      throw new Error(`Orçamento com ID ${id} não encontrado`);
    }

    const prevStatus = quote.status;
    quote.status = status;
    quote.updated_at = new Date().toISOString();

    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: 'platform-admin',
      user_id: author || 'superadmin',
      user_nome: author || 'Super Admin SaaS',
      acao: 'ATUALIZACAO',
      entidade: 'ORGANIZACAO',
      entidade_id: quote.id,
      detalhes: `Status do orçamento ${quote.quote_number} alterado de ${prevStatus} para ${status}`,
    });

    return quote;
  }

  /**
   * 8. Exclusão de Orçamento
   */
  static deleteQuote(id: string, author?: string): boolean {
    const db = (Database as any).getDbInstance();
    const index = (db.saas_quotes || []).findIndex((q: SaaSQuote) => q.id === id);
    if (index === -1) {
      throw new Error(`Orçamento com ID ${id} não encontrado`);
    }

    const removed = db.saas_quotes.splice(index, 1)[0];
    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: 'platform-admin',
      user_id: author || 'superadmin',
      user_nome: author || 'Super Admin SaaS',
      acao: 'EXCLUSAO',
      entidade: 'ORGANIZACAO',
      entidade_id: removed.id,
      detalhes: `Orçamento ${removed.quote_number} (${removed.client_name}) excluído`,
    });

    return true;
  }

  /**
   * 9. Conversão do Orçamento em Distribuidora Ativa (Tenant Provisioning)
   */
  static convertQuoteToTenant(
    quoteId: string,
    adminData: { name?: string; email?: string; password?: string; telefone?: string },
    author: string
  ): { quote: SaaSQuote; tenant: Organization; admin: User } {
    const db = (Database as any).getDbInstance();
    const quote = (db.saas_quotes || []).find((q: SaaSQuote) => q.id === quoteId);
    if (!quote) {
      throw new Error(`Orçamento com ID ${quoteId} não encontrado`);
    }

    if (quote.converted_to_tenant_id) {
      throw new Error(
        `Este orçamento já foi convertido na distribuidora com ID: ${quote.converted_to_tenant_id}`
      );
    }

    // Selecionar o plano correspondente ao volume
    let planId = 'starter';
    if (quote.skus_count > 15000) {
      planId = 'enterprise';
    } else if (quote.skus_count > 2000) {
      planId = 'pro';
    }

    // Garantir módulos essenciais
    const guaranteedModules: SaaSModuleKey[] = Array.from(
      new Set([...BASIC_MODULES, ...(quote.selected_modules || [])])
    );

    const adminEmail = (adminData.email || quote.client_email).toLowerCase().trim();
    const adminNome = adminData.name?.trim() || quote.client_name.trim();
    const adminPass = adminData.password || 'admin123';

    // Cria a distribuidora e usuário administrador
    const result = SaaSService.createTenantWithAdmin({
      nome_fantasia: quote.client_trade_name?.trim() || quote.client_name.trim(),
      razao_social: quote.client_name.trim(),
      cnpj: quote.client_document?.trim() || '',
      email: quote.client_email.toLowerCase().trim(),
      telefone: quote.client_phone?.trim() || '',
      endereco: '',
      numero: 'S/N',
      bairro: 'Centro',
      cidade: quote.city?.trim() || '',
      estado: quote.state?.trim() || '',
      cep: '',
      plan_id: planId,
      modules: guaranteedModules,
      subscription_status: 'ATIVO',
      max_users: quote.users_count,
      max_warehouses: quote.warehouses_count,
      max_products: quote.skus_count,
      admin_nome: adminNome,
      admin_email: adminEmail,
      admin_password: adminPass,
      admin_telefone: adminData.telefone?.trim() || quote.client_phone?.trim(),
    });

    // Atualiza status do orçamento para APROVADO e salva referência
    quote.converted_to_tenant_id = result.org.id;
    quote.status = 'APROVADO';
    quote.updated_at = new Date().toISOString();

    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: result.org.id,
      user_id: author || 'superadmin',
      user_nome: author || 'Super Admin SaaS',
      acao: 'CRIACAO',
      entidade: 'ORGANIZACAO',
      entidade_id: result.org.id,
      detalhes: `Orçamento ${quote.quote_number} convertido com sucesso na distribuidora ${result.org.nome_fantasia} (${result.org.id})`,
    });

    return {
      quote,
      tenant: result.org,
      admin: result.admin,
    };
  }

  /**
   * 10. Métricas de Performance dos Orçamentos (Pipeline & Conversão)
   */
  static getQuoteMetrics(): SaaSQuoteMetrics {
    const db = (Database as any).getDbInstance();
    const quotes: SaaSQuote[] = db.saas_quotes || [];

    const total_quotes = quotes.length;
    const open_quotes = quotes.filter(
      (q) => q.status === 'RASCUNHO' || q.status === 'ENVIADO'
    );
    const approved_quotes = quotes.filter((q) => q.status === 'APROVADO');
    const rejected_quotes = quotes.filter((q) => q.status === 'RECUSADO');
    const expired_quotes = quotes.filter((q) => q.status === 'EXPIRADO');

    const pipeline_mrr = open_quotes.reduce(
      (acc, q) => acc + (q.monthly_price || 0),
      0
    );
    const pipeline_annual = open_quotes.reduce(
      (acc, q) => acc + (q.annual_price || 0),
      0
    );
    const total_converted_mrr = approved_quotes.reduce(
      (acc, q) => acc + (q.monthly_price || 0),
      0
    );
    const total_converted_annual = approved_quotes.reduce(
      (acc, q) => acc + (q.annual_price || 0),
      0
    );

    const conversion_rate = total_quotes > 0
      ? (approved_quotes.length / total_quotes) * 100
      : 0;

    const avg_monthly_ticket = total_quotes > 0
      ? quotes.reduce((acc, q) => acc + (q.monthly_price || 0), 0) / total_quotes
      : 0;

    return {
      total_quotes,
      open_quotes: open_quotes.length,
      approved_quotes: approved_quotes.length,
      rejected_quotes: rejected_quotes.length,
      expired_quotes: expired_quotes.length,
      pipeline_mrr: roundTwo(pipeline_mrr),
      pipeline_annual: roundTwo(pipeline_annual),
      total_converted_mrr: roundTwo(total_converted_mrr),
      total_converted_annual: roundTwo(total_converted_annual),
      conversion_rate: Math.round(conversion_rate * 10) / 10,
      avg_monthly_ticket: roundTwo(avg_monthly_ticket),
    };
  }
}
