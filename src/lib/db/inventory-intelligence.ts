import { 
  StockBatch, 
  IntegrationApiKey, 
  ABCProductItem, 
  ReplenishmentSuggestionItem, 
  BatchStatus, 
  IntegrationChannel,
  DatabaseSchema 
} from './types';

export class InventoryIntelligenceService {
  private static getDb(): DatabaseSchema {
    // Acessa a instância central via Database
    const { Database } = require('./database');
    return Database.getDbInstance ? Database.getDbInstance() : Database.reloadDatabaseFromDisk();
  }

  private static saveDb(): void {
    const { Database } = require('./database');
    if (Database.saveDbInstance) {
      Database.saveDbInstance();
    } else {
      Database.reloadDatabaseFromDisk();
    }
  }

  // ==========================================================================
  // 1. CONTROLE DE LOTES, VALIDADES E RADAR FEFO
  // ==========================================================================
  static getBatches(orgId: string, filters?: { status?: string; search?: string }): StockBatch[] {
    const db = this.getDb();
    let list = (db.stock_batches || []).filter(b => b.organization_id === orgId);

    if (filters?.status && filters.status !== 'TODOS') {
      list = list.filter(b => b.status === filters.status);
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(b => 
        b.lote.toLowerCase().includes(q) ||
        b.product_nome.toLowerCase().includes(q) ||
        b.sku.toLowerCase().includes(q)
      );
    }

    // Ordena por data de validade ascendente (FEFO - First Expired First Out)
    return list.sort((a, b) => new Date(a.data_validade).getTime() - new Date(b.data_validade).getTime());
  }

  static registerBatch(orgId: string, data: {
    product_id: string;
    lote: string;
    data_fabricacao?: string;
    data_validade: string;
    quantidade: number;
    warehouse_id: string;
    location_id?: string;
    observacoes?: string;
  }): StockBatch {
    const db = this.getDb();
    if (!db.stock_batches) db.stock_batches = [];

    const product = db.products.find(p => p.id === data.product_id && p.organization_id === orgId);
    if (!product) throw new Error('Produto não encontrado');

    const DISCRETE_UNITS = ['UN', 'CX', 'PCT', 'FD'];
    const isDiscrete = DISCRETE_UNITS.includes((product.unidade || 'UN').toUpperCase());
    if (isDiscrete && !Number.isInteger(data.quantidade)) {
      throw new Error(
        `O produto "${product.nome}" possui unidade de medida "${product.unidade}" (discreta) e aceita apenas números inteiros no lote.`
      );
    }
    if (!isDiscrete) {
      data.quantidade = Math.round(data.quantidade * 1000) / 1000;
    }

    const warehouse = db.warehouses.find(w => w.id === data.warehouse_id && w.organization_id === orgId);
    if (!warehouse) throw new Error('Depósito não encontrado');

    let locationCodigo: string | undefined;
    if (data.location_id) {
      const loc = db.warehouse_locations.find(l => l.id === data.location_id);
      locationCodigo = loc?.codigo;
    }

    // Determina status inicial
    const now = new Date();
    const expiry = new Date(data.data_validade);
    let status: BatchStatus = 'ATIVO';
    if (expiry.getTime() < now.getTime()) {
      status = 'VENCIDO';
    }

    const newBatch: StockBatch = {
      id: `batch_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      product_id: product.id,
      product_nome: product.nome,
      sku: product.sku,
      lote: data.lote.trim().toUpperCase(),
      data_fabricacao: data.data_fabricacao,
      data_validade: data.data_validade,
      quantidade_inicial: data.quantidade,
      quantidade_atual: data.quantidade,
      warehouse_id: data.warehouse_id,
      warehouse_nome: warehouse.nome,
      location_id: data.location_id,
      location_codigo: locationCodigo,
      status,
      observacoes: data.observacoes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    db.stock_batches.unshift(newBatch);
    this.saveDb();
    return newBatch;
  }

  static updateBatchStatus(orgId: string, batchId: string, status: BatchStatus): StockBatch {
    const db = this.getDb();
    const batch = (db.stock_batches || []).find(b => b.id === batchId && b.organization_id === orgId);
    if (!batch) throw new Error('Lote não encontrado');

    batch.status = status;
    batch.updated_at = new Date().toISOString();
    this.saveDb();
    return batch;
  }

  static getBatchExpiryRadar(orgId: string) {
    const batches = this.getBatches(orgId);
    const now = new Date();
    const todayMs = now.getTime();
    const dayMs = 24 * 60 * 60 * 1000;

    const vencidos: StockBatch[] = [];
    const vencendo_30d: StockBatch[] = [];
    const vencendo_60d: StockBatch[] = [];
    const seguros: StockBatch[] = [];

    let valorEmRiscoVencimento = 0;
    const db = this.getDb();

    for (const batch of batches) {
      if (batch.quantidade_atual <= 0) continue;

      const product = db.products.find(p => p.id === batch.product_id);
      const custo = product?.custo || 0;
      const expMs = new Date(batch.data_validade).getTime();
      const diffDays = Math.ceil((expMs - todayMs) / dayMs);

      if (diffDays < 0) {
        vencidos.push(batch);
        valorEmRiscoVencimento += batch.quantidade_atual * custo;
      } else if (diffDays <= 30) {
        vencendo_30d.push(batch);
        valorEmRiscoVencimento += batch.quantidade_atual * custo;
      } else if (diffDays <= 60) {
        vencendo_60d.push(batch);
      } else {
        seguros.push(batch);
      }
    }

    return {
      total_lotes_ativos: batches.filter(b => b.quantidade_atual > 0).length,
      vencidos,
      vencendo_30d,
      vencendo_60d,
      seguros,
      valor_em_risco_vencimento: valorEmRiscoVencimento,
    };
  }

  // ==========================================================================
  // 2. CURVA ABC & ANÁLISE DE GIRO / ESTOQUE PARADO (CAPITAL IMOBILIZADO)
  // ==========================================================================
  static getABCAnalysis(orgId: string): {
    resumo: {
      total_produtos: number;
      capital_total_imobilizado: number;
      capital_parado_critico: number;
      faturamento_90d_total: number;
      classe_a_count: number;
      classe_b_count: number;
      classe_c_count: number;
    };
    itens: ABCProductItem[];
  } {
    const db = this.getDb();
    const products = (db.products || []).filter(p => p.organization_id === orgId && p.status === 'ATIVO');
    const now = new Date();
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    // Mapeia vendas dos últimos 90 dias
    const validOrders = (db.sales_orders || []).filter(o => 
      o.organization_id === orgId && 
      o.status !== 'CANCELADO' && 
      new Date(o.created_at) >= ninetyDaysAgo
    );

    const salesByProduct: { [productId: string]: { units: number; revenue: number; lastSaleDate?: Date } } = {};

    for (const order of validOrders) {
      const orderDate = new Date(order.created_at);
      const items = (db.sales_order_items || []).filter(i => i.sales_order_id === order.id);
      for (const item of items) {
        if (!salesByProduct[item.product_id]) {
          salesByProduct[item.product_id] = { units: 0, revenue: 0, lastSaleDate: orderDate };
        }
        salesByProduct[item.product_id].units += item.quantity;
        salesByProduct[item.product_id].revenue += item.subtotal ?? (item.quantity * item.unit_price);
        if (!salesByProduct[item.product_id].lastSaleDate || orderDate > salesByProduct[item.product_id].lastSaleDate!) {
          salesByProduct[item.product_id].lastSaleDate = orderDate;
        }
      }
    }

    // Calcula estoque físico atual consolidado
    const balances = (db.stock_balances || []).filter(b => b.organization_id === orgId);
    const stockByProduct: { [productId: string]: number } = {};
    for (const bal of balances) {
      stockByProduct[bal.product_id] = (stockByProduct[bal.product_id] || 0) + bal.quantity;
    }

    const totalFaturamentoGeral = Object.values(salesByProduct).reduce((sum, s) => sum + s.revenue, 0);

    // Constrói lista de produtos com métricas
    const rawList = products.map(prod => {
      const sale = salesByProduct[prod.id] || { units: 0, revenue: 0 };
      const currentStock = stockByProduct[prod.id] || 0;
      const capitalImobilizado = currentStock * (prod.custo || 0);

      let diasSemVenda = 90;
      if (sale.lastSaleDate) {
        diasSemVenda = Math.max(0, Math.floor((now.getTime() - sale.lastSaleDate.getTime()) / (24 * 60 * 60 * 1000)));
      } else {
        diasSemVenda = 999; // Nunca vendido no período
      }

      return {
        product_id: prod.id,
        sku: prod.sku,
        nome: prod.nome,
        unidade: prod.unidade,
        custo: prod.custo,
        preco_venda: prod.preco_venda,
        estoque_atual: currentStock,
        valor_estoque_custo: capitalImobilizado,
        unidades_vendidas_90d: sale.units,
        faturamento_90d: sale.revenue,
        dias_sem_venda: diasSemVenda,
      };
    });

    // Ordena decrescente por faturamento
    rawList.sort((a, b) => b.faturamento_90d - a.faturamento_90d);

    let acumulado = 0;
    let capitalParadoCritico = 0;
    let classeACount = 0;
    let classeBCount = 0;
    let classeCCount = 0;

    const itens: ABCProductItem[] = rawList.map(item => {
      const percFat = totalFaturamentoGeral > 0 ? (item.faturamento_90d / totalFaturamentoGeral) * 100 : 0;
      acumulado += percFat;

      let classe: 'A' | 'B' | 'C' = 'C';
      if (acumulado <= 80 || (percFat > 0 && acumulado - percFat < 80)) {
        classe = 'A';
        classeACount++;
      } else if (acumulado <= 95 || (percFat > 0 && acumulado - percFat < 95)) {
        classe = 'B';
        classeBCount++;
      } else {
        classe = 'C';
        classeCCount++;
      }

      let statusGiro: ABCProductItem['status_giro'] = 'ALTO_GIRO';
      let sugestao = 'Manter nível ótimo de segurança';

      if (item.unidades_vendidas_90d > 50 && item.dias_sem_venda < 15) {
        statusGiro = 'ALTO_GIRO';
        sugestao = 'Item líder: priorizar reposição para não ocorrer ruptura';
      } else if (item.unidades_vendidas_90d > 10 && item.dias_sem_venda < 45) {
        statusGiro = 'MEDIO_GIRO';
        sugestao = 'Monitorar giro e reabastecer em lotes econômicos';
      } else if (item.dias_sem_venda >= 60 && item.estoque_atual > 0) {
        statusGiro = 'PARADO_CRITICO';
        sugestao = 'Capital preso: criar promoção, queima ou frear compras';
        capitalParadoCritico += item.valor_estoque_custo;
      } else {
        statusGiro = 'BAIXO_GIRO';
        sugestao = 'Evitar estoque elevado; compras sob demanda';
      }

      return {
        ...item,
        percentual_faturamento: Number(percFat.toFixed(2)),
        percentual_acumulado: Number(acumulado.toFixed(2)),
        classe_abc: classe,
        status_giro: statusGiro,
        sugestao_acao: sugestao,
      };
    });

    const capitalTotalImobilizado = itens.reduce((sum, i) => sum + i.valor_estoque_custo, 0);

    return {
      resumo: {
        total_produtos: products.length,
        capital_total_imobilizado: capitalTotalImobilizado,
        capital_parado_critico: capitalParadoCritico,
        faturamento_90d_total: totalFaturamentoGeral,
        classe_a_count: classeACount,
        classe_b_count: classeBCount,
        classe_c_count: classeCCount,
      },
      itens,
    };
  }

  // ==========================================================================
  // 3. SUGESTÃO INTELIGENTE DE REPOSIÇÃO (COMPRAS GUIADAS POR GIRO)
  // ==========================================================================
  static getReplenishmentSuggestions(orgId: string): ReplenishmentSuggestionItem[] {
    const db = this.getDb();
    const products = (db.products || []).filter(p => p.organization_id === orgId && p.status === 'ATIVO');
    const balances = (db.stock_balances || []).filter(b => b.organization_id === orgId);
    
    // Vendas dos últimos 30 dias para consumo diário
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const orders30d = (db.sales_orders || []).filter(o => 
      o.organization_id === orgId && 
      o.status !== 'CANCELADO' && 
      new Date(o.created_at) >= thirtyDaysAgo
    );

    const consumption30d: { [productId: string]: number } = {};
    for (const order of orders30d) {
      const items = (db.sales_order_items || []).filter(i => i.sales_order_id === order.id);
      for (const item of items) {
        consumption30d[item.product_id] = (consumption30d[item.product_id] || 0) + item.quantity;
      }
    }

    const suggestions: ReplenishmentSuggestionItem[] = [];

    for (const prod of products) {
      const stock = balances
        .filter(b => b.product_id === prod.id)
        .reduce((sum, b) => sum + b.available_quantity, 0);

      const minStock = prod.estoque_minimo || 5;
      const maxStock = prod.estoque_maximo || (minStock * 3);
      const totalConsumed30d = consumption30d[prod.id] || 0;
      const consumoDiario = Math.max(0.1, Number((totalConsumed30d / 30).toFixed(2)));

      // Lead time padrão de 7 dias se não especificado
      const leadTime = 7;
      const pontoPedido = Math.ceil((consumoDiario * leadTime) + (minStock * 0.5));

      // Se o estoque atual estiver no ou abaixo do ponto de pedido ou do mínimo
      if (stock <= minStock || stock <= pontoPedido) {
        const qtdSugerida = Math.max(minStock, maxStock - stock);
        const custoUnit = prod.custo || 0;
        const investimento = qtdSugerida * custoUnit;

        let urgencia: 'URGENTE' | 'ALERTA' | 'NORMAL' = 'NORMAL';
        if (stock === 0) {
          urgencia = 'URGENTE';
        } else if (stock <= minStock) {
          urgencia = 'ALERTA';
        }

        // Procura fornecedor padrão
        const prodSup = (db.product_suppliers || []).find(ps => ps.product_id === prod.id && ps.active);
        let supNome: string | undefined;
        if (prodSup) {
          const sup = (db.suppliers || []).find(s => s.id === prodSup.supplier_id);
          supNome = sup?.nome_fantasia || sup?.razao_social;
        }

        suggestions.push({
          product_id: prod.id,
          sku: prod.sku,
          nome: prod.nome,
          unidade: prod.unidade,
          estoque_atual: stock,
          estoque_minimo: minStock,
          estoque_maximo: maxStock,
          lead_time_dias: leadTime,
          consumo_medio_diario: consumoDiario,
          ponto_pedido: pontoPedido,
          quantidade_sugerida: qtdSugerida,
          custo_unitario: custoUnit,
          investimento_estimado: investimento,
          status_urgencia: urgencia,
          fornecedor_padrao_id: prodSup?.supplier_id,
          fornecedor_padrao_nome: supNome,
        });
      }
    }

    // Ordena por urgência (URGENTE primeiro)
    const priorityOrder = { URGENTE: 0, ALERTA: 1, NORMAL: 2 };
    return suggestions.sort((a, b) => priorityOrder[a.status_urgencia] - priorityOrder[b.status_urgencia]);
  }

  // ==========================================================================
  // 4. INTEGRAÇÕES OMNICHANNEL & SINCRONIZAÇÃO EM TEMPO REAL
  // ==========================================================================
  static getIntegrationApiKeys(orgId: string): IntegrationApiKey[] {
    const db = this.getDb();
    return (db.integration_api_keys || []).filter(k => k.organization_id === orgId);
  }

  static createIntegrationApiKey(orgId: string, data: {
    nome: string;
    canal: IntegrationChannel;
    permite_consulta_estoque?: boolean;
    permite_criar_pedidos?: boolean;
    webhook_url?: string;
  }): IntegrationApiKey {
    const db = this.getDb();
    if (!db.integration_api_keys) db.integration_api_keys = [];

    // Gera chave segura no formato omni_live_...
    const rawKey = `omni_${data.canal.toLowerCase()}_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;

    const newKey: IntegrationApiKey = {
      id: `key_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      nome: data.nome.trim(),
      canal: data.canal,
      api_key: rawKey,
      ativo: true,
      permite_consulta_estoque: data.permite_consulta_estoque !== false,
      permite_criar_pedidos: Boolean(data.permite_criar_pedidos),
      webhook_url: data.webhook_url?.trim(),
      total_requisicoes: 0,
      created_at: new Date().toISOString(),
    };

    db.integration_api_keys.unshift(newKey);
    this.saveDb();
    return newKey;
  }

  static deleteIntegrationApiKey(orgId: string, id: string): boolean {
    const db = this.getDb();
    if (!db.integration_api_keys) return false;
    const initialLen = db.integration_api_keys.length;
    db.integration_api_keys = db.integration_api_keys.filter(k => !(k.id === id && k.organization_id === orgId));
    if (db.integration_api_keys.length < initialLen) {
      this.saveDb();
      return true;
    }
    return false;
  }

  static validateIntegrationApiKey(apiKey: string): { valid: boolean; key?: IntegrationApiKey; orgId?: string } {
    const db = this.getDb();
    const found = (db.integration_api_keys || []).find(k => k.api_key === apiKey && k.ativo);
    if (!found) return { valid: false };

    found.total_requisicoes = (found.total_requisicoes || 0) + 1;
    found.ultimo_acesso = new Date().toISOString();
    this.saveDb();

    return { valid: true, key: found, orgId: found.organization_id };
  }

  static getConsolidatedStockForIntegration(orgId: string) {
    const db = this.getDb();
    const products = (db.products || []).filter(p => p.organization_id === orgId && p.status === 'ATIVO');
    const balances = (db.stock_balances || []).filter(b => b.organization_id === orgId);

    return products.map(prod => {
      const prodBalances = balances.filter(b => b.product_id === prod.id);
      const totalPhysical = prodBalances.reduce((sum, b) => sum + b.quantity, 0);
      const totalReserved = prodBalances.reduce((sum, b) => sum + b.reserved_quantity, 0);
      const totalAvailable = prodBalances.reduce((sum, b) => sum + b.available_quantity, 0);

      return {
        sku: prod.sku,
        codigo_barras: prod.codigo_barras || null,
        nome: prod.nome,
        unidade: prod.unidade,
        preco_venda: prod.preco_venda,
        estoque_fisico: totalPhysical,
        estoque_reservado: totalReserved,
        estoque_disponivel: Math.max(0, totalAvailable),
        status: totalAvailable > 0 ? 'EM_ESTOQUE' : 'ESGOTADO',
        atualizado_em: new Date().toISOString(),
      };
    });
  }

  // ==========================================================================
  // 5. LINHA DO TEMPO / RASTREABILIDADE TOTAL DO PRODUTO (QUEM ALTEROU O ESTOQUE)
  // ==========================================================================
  static getProductMovementTimeline(orgId: string, productId: string) {
    const db = this.getDb();
    const product = (db.products || []).find(p => p.id === productId && p.organization_id === orgId);
    if (!product) return null;

    const movements = (db.stock_movements || [])
      .filter(m => m.organization_id === orgId && m.product_id === productId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const enriched = movements.map(m => {
      const wh = (db.warehouses || []).find(w => w.id === m.warehouse_id);
      const loc = (db.warehouse_locations || []).find(l => l.id === m.location_id);

      return {
        id: m.id,
        tipo: m.tipo,
        quantidade: m.quantidade,
        saldo_anterior: m.saldo_anterior,
        saldo_posterior: m.saldo_posterior,
        diferenca: m.saldo_posterior - m.saldo_anterior,
        motivo: m.motivo,
        observacao: m.observacao,
        referencia: m.referencia,
        responsavel: m.user_nome || 'Sistema',
        deposito: wh ? wh.nome : 'Depósito',
        localizacao: loc ? loc.codigo : 'N/A',
        data_hora: m.created_at,
      };
    });

    return {
      product,
      total_movimentacoes: enriched.length,
      movimentacoes: enriched,
    };
  }
}
