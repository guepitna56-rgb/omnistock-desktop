import { 
  Organization, 
  User, 
  SaaSBroadcastBanner, 
  BroadcastType, 
  TenantHealthScore, 
  HealthStatus, 
  TenantUpsellAlert, 
  SessionData 
} from './types';
import { Database } from './database';
import { SaaSService } from './saas';

export class SaaSAdvancedService {
  // --------------------------------------------------------------------------
  // 1. RADAR DE UPSELL (EXPANSÃO DE RECEITA)
  // --------------------------------------------------------------------------
  static getUpsellAlerts(): TenantUpsellAlert[] {
    const db = (Database as any).getDbInstance();
    const plans = SaaSService.getPlans();
    
    // Todas as distribuidoras ativas/normais (excluindo platform-admin)
    const orgs: Organization[] = (db.organizations || []).filter(
      (o: Organization) => o.id !== 'platform-admin' && o.status !== 'INATIVO' && o.subscription_status !== 'CANCELADO'
    );

    const alerts: TenantUpsellAlert[] = [];

    for (const org of orgs) {
      const plan = plans.find((p) => p.id === org.plan_id) || plans.find((p) => p.id === 'starter');
      
      // Contagem de consumo real
      const skus_current = (db.products || []).filter((p: any) => p.organization_id === org.id).length;
      const users_current = (db.users || []).filter((u: any) => u.organization_id === org.id && u.status === 'ATIVO').length;
      const warehouses_current = (db.warehouses || []).filter((w: any) => w.organization_id === org.id && w.status === 'ATIVO').length;

      // Limites contratados (ou limites customizados na organização)
      const skus_limit = org.max_products !== undefined ? org.max_products : (plan?.max_products ?? 2000);
      const users_limit = org.max_users !== undefined ? org.max_users : (plan?.max_users ?? 3);
      const warehouses_limit = org.max_warehouses !== undefined ? org.max_warehouses : (plan?.max_warehouses ?? 1);

      // Percentuais de uso (limite = 0 significa ilimitado)
      const skus_usage_percent = skus_limit > 0 ? Math.round((skus_current / skus_limit) * 100) : 0;
      const users_usage_percent = users_limit > 0 ? Math.round((users_current / users_limit) * 100) : 0;
      const warehouses_usage_percent = warehouses_limit > 0 ? Math.round((warehouses_current / warehouses_limit) * 100) : 0;

      // Alertas (>= 80% do limite)
      const is_skus_alert = skus_limit > 0 && skus_usage_percent >= 80;
      const is_users_alert = users_limit > 0 && users_usage_percent >= 80;
      const is_warehouses_alert = warehouses_limit > 0 && warehouses_usage_percent >= 80;

      // Recomendação de plano & estimativa de MRR adicional
      let recommended_plan: string | undefined = undefined;
      let estimated_additional_mrr: number | undefined = undefined;

      const hasAlert = is_skus_alert || is_users_alert || is_warehouses_alert;

      if (hasAlert) {
        if (org.plan_id === 'starter' || plan?.id === 'starter') {
          recommended_plan = 'Pro';
          estimated_additional_mrr = 400; // Diferença Pro (699) - Starter (299)
        } else if (org.plan_id === 'pro' || plan?.id === 'pro') {
          recommended_plan = 'Enterprise';
          estimated_additional_mrr = 800; // Diferença Enterprise (1499) - Pro (699)
        } else {
          recommended_plan = 'Pacote Dedicado Adicional';
          estimated_additional_mrr = 350;
        }
      }

      alerts.push({
        tenant_id: org.id,
        tenant_name: org.razao_social,
        trade_name: org.nome_fantasia || org.razao_social,
        plan_id: org.plan_id || 'starter',
        skus_current,
        skus_limit,
        skus_usage_percent,
        users_current,
        users_limit,
        users_usage_percent,
        warehouses_current,
        warehouses_limit,
        warehouses_usage_percent,
        is_skus_alert,
        is_users_alert,
        is_warehouses_alert,
        recommended_plan,
        estimated_additional_mrr,
      });
    }

    return alerts;
  }

  static getUpsellMetrics() {
    const alerts = this.getUpsellAlerts();
    const activeAlerts = alerts.filter(a => a.is_skus_alert || a.is_users_alert || a.is_warehouses_alert);
    const potentialMRR = activeAlerts.reduce((acc, curr) => acc + (curr.estimated_additional_mrr || 0), 0);

    return {
      total_tenants: alerts.length,
      alerts_count: activeAlerts.length,
      potential_expansion_mrr: potentialMRR,
      skus_alerts_count: alerts.filter(a => a.is_skus_alert).length,
      users_alerts_count: alerts.filter(a => a.is_users_alert).length,
      warehouses_alerts_count: alerts.filter(a => a.is_warehouses_alert).length,
    };
  }

  // --------------------------------------------------------------------------
  // 2. HEALTH SCORE & PREVENÇÃO DE CHURN
  // --------------------------------------------------------------------------
  static getTenantHealthScores(): TenantHealthScore[] {
    const db = (Database as any).getDbInstance();
    const orgs: Organization[] = (db.organizations || []).filter(
      (o: Organization) => o.id !== 'platform-admin' && o.status !== 'INATIVO'
    );

    const now = new Date();
    const scores: TenantHealthScore[] = [];

    for (const org of orgs) {
      // 1. Dias de inatividade de login
      const orgUsers: User[] = (db.users || []).filter((u: User) => u.organization_id === org.id);
      let lastLoginDate: Date | null = null;
      let lastLoginStr: string | undefined = undefined;

      for (const user of orgUsers) {
        if (user.ultimo_acesso) {
          const accessDate = new Date(user.ultimo_acesso);
          if (!isNaN(accessDate.getTime()) && (!lastLoginDate || accessDate > lastLoginDate)) {
            lastLoginDate = accessDate;
            lastLoginStr = user.ultimo_acesso;
          }
        }
      }

      const orgCreationDate = new Date(org.created_at || now.toISOString());
      let days_inactive_login: number;
      if (lastLoginDate) {
        days_inactive_login = Math.max(0, Math.floor((now.getTime() - lastLoginDate.getTime()) / (1000 * 60 * 60 * 24)));
      } else {
        // Se ninguém logou, considerar tempo desde o cadastro da empresa
        days_inactive_login = Math.max(0, Math.floor((now.getTime() - orgCreationDate.getTime()) / (1000 * 60 * 60 * 24)));
      }

      // 2. Dias de inatividade de pedidos de venda
      const orgOrders = (db.sales_orders || []).filter((o: any) => o.organization_id === org.id);
      let lastOrderDate: Date | null = null;
      let lastOrderStr: string | undefined = undefined;
      let orders_count_30d = 0;
      const thirtyDaysAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;

      for (const order of orgOrders) {
        const orderDate = new Date(order.created_at);
        if (!isNaN(orderDate.getTime())) {
          if (!lastOrderDate || orderDate > lastOrderDate) {
            lastOrderDate = orderDate;
            lastOrderStr = order.created_at;
          }
          if (orderDate.getTime() >= thirtyDaysAgo) {
            orders_count_30d++;
          }
        }
      }

      let days_inactive_orders: number;
      if (lastOrderDate) {
        days_inactive_orders = Math.max(0, Math.floor((now.getTime() - lastOrderDate.getTime()) / (1000 * 60 * 60 * 24)));
      } else {
        days_inactive_orders = Math.max(0, Math.floor((now.getTime() - orgCreationDate.getTime()) / (1000 * 60 * 60 * 24)));
      }

      // 3. Dias de inatividade de movimentações de estoque
      const orgMovements = (db.stock_movements || []).filter((m: any) => m.organization_id === org.id);
      let lastMovementDate: Date | null = null;
      let lastMovementStr: string | undefined = undefined;

      for (const mov of orgMovements) {
        const movDate = new Date(mov.created_at);
        if (!isNaN(movDate.getTime())) {
          if (!lastMovementDate || movDate > lastMovementDate) {
            lastMovementDate = movDate;
            lastMovementStr = mov.created_at;
          }
        }
      }

      let days_inactive_movement: number;
      if (lastMovementDate) {
        days_inactive_movement = Math.max(0, Math.floor((now.getTime() - lastMovementDate.getTime()) / (1000 * 60 * 60 * 24)));
      } else {
        days_inactive_movement = Math.max(0, Math.floor((now.getTime() - orgCreationDate.getTime()) / (1000 * 60 * 60 * 24)));
      }

      // 4. Algoritmo de score (0 a 100)
      // Login: até 40 pontos
      let loginScore = 0;
      if (days_inactive_login <= 1) loginScore = 40;
      else if (days_inactive_login <= 3) loginScore = 30;
      else if (days_inactive_login <= 7) loginScore = 15;
      else loginScore = 0;

      // Pedidos: até 35 pontos
      let ordersScore = 0;
      if (lastOrderDate) {
        if (days_inactive_orders <= 2) ordersScore = 35;
        else if (days_inactive_orders <= 7) ordersScore = 20;
        else if (days_inactive_orders <= 15) ordersScore = 10;
        else ordersScore = 0;
      } else {
        ordersScore = 0;
      }

      // Estoque: até 25 pontos
      let stockScore = 0;
      if (lastMovementDate) {
        if (days_inactive_movement <= 3) stockScore = 25;
        else if (days_inactive_movement <= 7) stockScore = 15;
        else stockScore = 0;
      } else {
        stockScore = 0;
      }

      const totalScore = Math.min(100, Math.max(0, loginScore + ordersScore + stockScore));

      // Classificação
      let status: HealthStatus = 'HEALTHY';
      if (totalScore < 40) {
        status = 'AT_RISK';
      } else if (totalScore < 70) {
        status = 'WARNING';
      } else {
        status = 'HEALTHY';
      }

      // Fatores de risco identificados
      const risk_factors: string[] = [];
      if (days_inactive_login > 7) {
        risk_factors.push(`Equipe sem logar no sistema há mais de ${days_inactive_login} dias`);
      } else if (days_inactive_login > 3) {
        risk_factors.push('Equipe sem acessar o sistema há mais de 3 dias');
      }

      if (!lastOrderDate) {
        risk_factors.push('Nenhum pedido de venda registrado na conta');
      } else if (days_inactive_orders > 15) {
        risk_factors.push(`Sem emissão de pedidos há mais de ${days_inactive_orders} dias`);
      } else if (days_inactive_orders > 7) {
        risk_factors.push('Sem pedidos de venda registrados há mais de 7 dias');
      }

      if (!lastMovementDate) {
        risk_factors.push('Nenhuma movimentação de estoque registrada');
      } else if (days_inactive_movement > 7) {
        risk_factors.push(`Sem movimentações de estoque recentes (${days_inactive_movement} dias)`);
      }

      if (orders_count_30d === 0) {
        risk_factors.push('Nenhum pedido emitido nos últimos 30 dias');
      } else if (orders_count_30d < 5) {
        risk_factors.push(`Baixo volume de vendas nos últimos 30 dias (${orders_count_30d} pedidos)`);
      }

      if (org.subscription_status === 'SUSPENSO') {
        risk_factors.push('Assinatura da distribuidora está suspensa');
      } else if (org.subscription_status === 'BLOQUEADO') {
        risk_factors.push('Acesso da distribuidora está temporariamente bloqueado');
      }

      scores.push({
        tenant_id: org.id,
        tenant_name: org.razao_social,
        trade_name: org.nome_fantasia || org.razao_social,
        plan_id: org.plan_id || 'starter',
        subscription_status: org.subscription_status || 'ATIVO',
        score: totalScore,
        status,
        last_login_at: lastLoginStr,
        last_order_at: lastOrderStr,
        last_movement_at: lastMovementStr,
        days_inactive_login,
        days_inactive_orders,
        orders_count_30d,
        risk_factors,
      });
    }

    // Ordena do menor score para o maior (mais críticos primeiro)
    return scores.sort((a, b) => a.score - b.score);
  }

  static getHealthMetrics() {
    const scores = this.getTenantHealthScores();
    const total = scores.length;
    const healthy = scores.filter(s => s.status === 'HEALTHY').length;
    const warning = scores.filter(s => s.status === 'WARNING').length;
    const atRisk = scores.filter(s => s.status === 'AT_RISK').length;
    const avgScore = total > 0 ? Math.round(scores.reduce((acc, curr) => acc + curr.score, 0) / total) : 0;

    return {
      total_tenants: total,
      healthy_count: healthy,
      warning_count: warning,
      at_risk_count: atRisk,
      average_score: avgScore,
    };
  }

  // --------------------------------------------------------------------------
  // 3. CENTRAL DE COMUNICADOS / BROADCASTS
  // --------------------------------------------------------------------------
  static getBroadcasts(filters?: { activeOnly?: boolean; targetPlan?: string }): SaaSBroadcastBanner[] {
    const db = (Database as any).getDbInstance();
    let banners: SaaSBroadcastBanner[] = db.saas_broadcasts || [];

    if (filters?.activeOnly) {
      const now = new Date().getTime();
      banners = banners.filter((b) => {
        if (!b.is_active) return false;
        if (b.expires_at) {
          const exp = new Date(b.expires_at).getTime();
          if (!isNaN(exp) && exp < now) return false;
        }
        return true;
      });
    }

    if (filters?.targetPlan) {
      banners = banners.filter((b) => {
        if (!b.target_plans || b.target_plans.length === 0) return true;
        return b.target_plans.includes(filters.targetPlan!);
      });
    }

    return [...banners].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  static createBroadcast(
    data: {
      title: string;
      message: string;
      type: BroadcastType;
      target_plans?: string[];
      link_url?: string;
      link_text?: string;
      is_active?: boolean;
      expires_at?: string;
    },
    author: { id: string; nome: string } | string
  ): SaaSBroadcastBanner {
    const db = (Database as any).getDbInstance();
    if (!db.saas_broadcasts) {
      db.saas_broadcasts = [];
    }

    const authorName = typeof author === 'string' ? author : author.nome;
    const authorId = typeof author === 'string' ? 'usr-superadmin-master' : author.id;
    const now = new Date().toISOString();

    const banner: SaaSBroadcastBanner = {
      id: `brd-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: data.title.trim(),
      message: data.message.trim(),
      type: data.type || 'INFO',
      target_plans: Array.isArray(data.target_plans) ? data.target_plans : [],
      link_url: data.link_url?.trim() || undefined,
      link_text: data.link_text?.trim() || undefined,
      is_active: data.is_active !== undefined ? data.is_active : true,
      expires_at: data.expires_at || undefined,
      created_by: authorName,
      created_at: now,
      updated_at: now,
    };

    db.saas_broadcasts.push(banner);
    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: 'platform-admin',
      user_id: authorId,
      user_nome: authorName,
      acao: 'CRIAR_BROADCAST',
      entidade: 'SAAS_BROADCAST',
      entidade_id: banner.id,
      detalhes: `Super Admin criou comunicado: "${banner.title}" (Tipo: ${banner.type})`,
    });

    return banner;
  }

  static updateBroadcast(
    id: string,
    data: Partial<SaaSBroadcastBanner>,
    author: { id: string; nome: string } | string
  ): SaaSBroadcastBanner {
    const db = (Database as any).getDbInstance();
    if (!db.saas_broadcasts) db.saas_broadcasts = [];

    const index = db.saas_broadcasts.findIndex((b: SaaSBroadcastBanner) => b.id === id);
    if (index === -1) {
      throw new Error(`Comunicado com ID ${id} não encontrado.`);
    }

    const authorName = typeof author === 'string' ? author : author.nome;
    const authorId = typeof author === 'string' ? 'usr-superadmin-master' : author.id;
    const now = new Date().toISOString();

    const existing = db.saas_broadcasts[index];
    const updated: SaaSBroadcastBanner = {
      ...existing,
      ...data,
      id: existing.id,
      created_at: existing.created_at,
      created_by: existing.created_by,
      updated_at: now,
    };

    db.saas_broadcasts[index] = updated;
    (Database as any).saveDbInstance();

    Database.logAudit({
      organization_id: 'platform-admin',
      user_id: authorId,
      user_nome: authorName,
      acao: 'EDITAR_BROADCAST',
      entidade: 'SAAS_BROADCAST',
      entidade_id: updated.id,
      detalhes: `Super Admin atualizou comunicado: "${updated.title}"`,
    });

    return updated;
  }

  static toggleBroadcast(
    id: string,
    is_active: boolean,
    author: { id: string; nome: string } | string
  ): SaaSBroadcastBanner {
    return this.updateBroadcast(id, { is_active }, author);
  }

  static deleteBroadcast(id: string, author: { id: string; nome: string } | string): boolean {
    const db = (Database as any).getDbInstance();
    if (!db.saas_broadcasts) db.saas_broadcasts = [];

    const index = db.saas_broadcasts.findIndex((b: SaaSBroadcastBanner) => b.id === id);
    if (index === -1) {
      throw new Error(`Comunicado com ID ${id} não encontrado.`);
    }

    const banner = db.saas_broadcasts[index];
    db.saas_broadcasts.splice(index, 1);
    (Database as any).saveDbInstance();

    const authorName = typeof author === 'string' ? author : author.nome;
    const authorId = typeof author === 'string' ? 'usr-superadmin-master' : author.id;

    Database.logAudit({
      organization_id: 'platform-admin',
      user_id: authorId,
      user_nome: authorName,
      acao: 'EXCLUIR_BROADCAST',
      entidade: 'SAAS_BROADCAST',
      entidade_id: id,
      detalhes: `Super Admin removeu comunicado: "${banner.title}"`,
    });

    return true;
  }

  // --------------------------------------------------------------------------
  // 4. IMPERSONAÇÃO / SUPORTE MASTER
  // --------------------------------------------------------------------------
  static impersonateTenant(tenantId: string, superAdminUser: User): {
    session: Omit<SessionData, 'exp'>;
    org: Organization;
    targetUser: User;
  } {
    const isSuper = Boolean(superAdminUser.is_super_admin || superAdminUser.perfil === 'SUPER_ADMIN');
    if (!isSuper) {
      throw new Error('Apenas o Super Administrador pode impersonar uma distribuidora.');
    }

    const db = (Database as any).getDbInstance();
    const org = (db.organizations || []).find((o: Organization) => o.id === tenantId);
    if (!org) {
      throw new Error(`Distribuidora com ID "${tenantId}" não foi encontrada.`);
    }

    // Busca usuário administrador ou qualquer usuário ativo na empresa
    const orgUsers = (db.users || []).filter((u: User) => u.organization_id === tenantId);
    let targetUser = orgUsers.find((u: User) => u.perfil === 'ADMIN' && u.status === 'ATIVO') ||
                     orgUsers.find((u: User) => u.status === 'ATIVO') ||
                     orgUsers[0];

    if (!targetUser) {
      // Cria uma representação virtual de operador administrador para o tenant
      targetUser = {
        id: `usr-suporte-virt-${tenantId}`,
        organization_id: tenantId,
        nome: `${superAdminUser.nome} (Suporte Master)`,
        email: superAdminUser.email,
        cargo: 'Suporte Master OmniStock',
        perfil: 'ADMIN',
        status: 'ATIVO',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }

    // Registra no log de auditoria global
    Database.logAudit({
      organization_id: org.id,
      user_id: superAdminUser.id,
      user_nome: superAdminUser.nome,
      acao: 'IMPERSONATION_START',
      entidade: 'ORGANIZACAO',
      entidade_id: org.id,
      detalhes: `Super Admin ${superAdminUser.nome} (${superAdminUser.email}) iniciou sessão de impersonação na empresa "${org.nome_fantasia || org.razao_social}" (${org.id})`,
    });

    const sessionPayload: Omit<SessionData, 'exp'> = {
      user_id: targetUser.id,
      organization_id: org.id,
      nome: `${targetUser.nome} (Suporte Master)`,
      email: targetUser.email,
      perfil: targetUser.perfil,
      is_super_admin: false,
      modules: org.modules,
      plan_id: org.plan_id,
      subscription_status: org.subscription_status,
      is_impersonating: true,
      original_user_id: superAdminUser.id,
      original_user_name: superAdminUser.nome,
    };

    return {
      session: sessionPayload,
      org,
      targetUser,
    };
  }

  static stopImpersonation(superAdminUserId: string): {
    session: Omit<SessionData, 'exp'>;
    superAdminUser: User;
  } {
    const db = (Database as any).getDbInstance();
    let superAdmin = (db.users || []).find((u: User) => u.id === superAdminUserId);
    
    // Se não encontrou por ID, tenta por super admin master padrão
    if (!superAdmin) {
      superAdmin = (db.users || []).find(
        (u: User) => u.is_super_admin || u.perfil === 'SUPER_ADMIN'
      );
    }

    if (!superAdmin) {
      throw new Error(`Usuário Super Admin com ID "${superAdminUserId}" não encontrado.`);
    }

    Database.logAudit({
      organization_id: 'platform-admin',
      user_id: superAdmin.id,
      user_nome: superAdmin.nome,
      acao: 'IMPERSONATION_END',
      entidade: 'ORGANIZACAO',
      entidade_id: 'platform-admin',
      detalhes: `Super Admin ${superAdmin.nome} encerrou a sessão de suporte master / impersonação e retornou ao painel Super Admin.`,
    });

    const sessionPayload: Omit<SessionData, 'exp'> = {
      user_id: superAdmin.id,
      organization_id: superAdmin.organization_id || 'platform-admin',
      nome: superAdmin.nome,
      email: superAdmin.email,
      perfil: 'SUPER_ADMIN',
      is_super_admin: true,
      is_impersonating: false,
    };

    return {
      session: sessionPayload,
      superAdminUser: superAdmin,
    };
  }
}
