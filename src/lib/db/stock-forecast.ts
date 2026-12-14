import { 
  DatabaseSchema, 
  StockForecastItem, 
  StockForecastSummary, 
  ForecastRiskLevel, 
  Product, 
  Category,
  Supplier,
  ProductSupplier
} from './types';
import { Database } from './database';

export class StockForecastService {
  private static getDb(): DatabaseSchema {
    return Database.getDbInstance();
  }

  private static saveDb(): void {
    Database.saveDbInstance();
  }

  /**
   * Calcula o diagnóstico de previsão de ruptura e cobertura de dias de todo o estoque
   */
  static getStockForecastData(
    orgId: string,
    filters?: {
      search?: string;
      nivel_risco?: ForecastRiskLevel | 'TODOS';
      categoria_id?: string;
      fornecedor_id?: string;
    }
  ): { summary: StockForecastSummary; items: StockForecastItem[] } {
    const db = this.getDb();
    const products = (db.products || []).filter(p => p.organization_id === orgId && p.status === 'ATIVO');
    const categories = (db.categories || []).filter(c => c.organization_id === orgId);
    const balances = (db.stock_balances || []).filter(b => b.organization_id === orgId);
    const suppliers = (db.suppliers || []).filter(s => s.organization_id === orgId);
    const productSuppliers = (db.product_suppliers || []).filter(ps => ps.organization_id === orgId);

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    // 1. Mapear vendas dos últimos 30 e 90 dias por produto
    const validOrders = (db.sales_orders || []).filter(o => 
      o.organization_id === orgId && 
      o.status !== 'CANCELADO' && 
      new Date(o.created_at) >= ninetyDaysAgo
    );

    const sales30dByProduct: { [productId: string]: number } = {};
    const sales90dByProduct: { [productId: string]: number } = {};

    for (const order of validOrders) {
      const orderDate = new Date(order.created_at);
      const is30d = orderDate >= thirtyDaysAgo;
      const items = (db.sales_order_items || []).filter(i => i.sales_order_id === order.id);

      for (const item of items) {
        sales90dByProduct[item.product_id] = (sales90dByProduct[item.product_id] || 0) + item.quantity;
        if (is30d) {
          sales30dByProduct[item.product_id] = (sales30dByProduct[item.product_id] || 0) + item.quantity;
        }
      }
    }

    // 2. Mapear saídas de estoque por movimentação caso não haja pedidos formais cadastrados
    const movements = (db.stock_movements || []).filter(m => 
      m.organization_id === orgId && 
      (m.tipo === 'SAIDA' || m.tipo === 'AJUSTE_SAIDA') && 
      new Date(m.created_at) >= thirtyDaysAgo
    );
    for (const mov of movements) {
      // Se não tiver registro em vendas, agrega movimentação física
      if (!sales30dByProduct[mov.product_id]) {
        sales30dByProduct[mov.product_id] = (sales30dByProduct[mov.product_id] || 0) + mov.quantidade;
      }
    }

    // 3. Mapear estoque físico por produto
    const stockByProduct: { [productId: string]: number } = {};
    for (const bal of balances) {
      stockByProduct[bal.product_id] = (stockByProduct[bal.product_id] || 0) + bal.quantity;
    }

    // 4. Mapear fornecedores por produto
    const supplierByProduct: { [productId: string]: { supplierId: string; supplierNome: string; leadTime: number } } = {};
    for (const ps of productSuppliers) {
      const sup = suppliers.find(s => s.id === ps.supplier_id);
      if (sup) {
        supplierByProduct[ps.product_id] = {
          supplierId: sup.id,
          supplierNome: sup.razao_social || sup.nome_fantasia || 'Fornecedor Cadastrado',
          leadTime: ps.lead_time_days || 7
        };
      }
    }

    const categoriesMap = new Map<string, string>();
    for (const cat of categories) {
      categoriesMap.set(cat.id, cat.nome);
    }

    // 5. Processar cada produto e gerar o diagnóstico exato
    const items: StockForecastItem[] = [];

    let totalRupturaIminente = 0;
    let totalExcessoParado = 0;
    let totalEquilibrados = 0;
    let capitalRuptura = 0;
    let capitalParado = 0;
    let sugestaoInvestimento = 0;

    for (const prod of products) {
      const estoqueAtual = stockByProduct[prod.id] || 0;
      const vendas30d = sales30dByProduct[prod.id] || 0;
      
      // Consumo diário baseado nos últimos 30 dias (ou se 0 mas com 90d, divide por 90)
      let consumoDiario = vendas30d > 0 ? Number((vendas30d / 30).toFixed(2)) : 0;
      if (consumoDiario === 0 && sales90dByProduct[prod.id]) {
        consumoDiario = Number((sales90dByProduct[prod.id] / 90).toFixed(2));
      }

      const supInfo = supplierByProduct[prod.id];
      const leadTime = supInfo?.leadTime || 7; // Padrão de 7 dias úteis de reposição

      // Cálculo de dias de cobertura
      let diasCobertura = 0;
      if (consumoDiario > 0) {
        diasCobertura = Math.floor(estoqueAtual / consumoDiario);
      } else {
        diasCobertura = estoqueAtual > 0 ? 999 : 0;
      }

      // Classificação de Risco
      let nivelRisco: ForecastRiskLevel = 'EQUILIBRADO';
      let mensagemDiagnostico = '';
      let qtdSugerida = 0;

      const estoqueMin = prod.estoque_minimo || Math.ceil(consumoDiario * leadTime) || 10;
      const estoqueMax = prod.estoque_maximo || Math.max(estoqueMin * 3, Math.ceil(consumoDiario * 30));

      if (estoqueAtual === 0) {
        nivelRisco = 'RUPTURA_IMINENTE';
        mensagemDiagnostico = 'Produto esgotado! Ruptura ativa no estoque físico.';
        qtdSugerida = estoqueMax;
        capitalRuptura += qtdSugerida * (prod.custo || 0);
        totalRupturaIminente++;
      } else if (consumoDiario > 0 && diasCobertura <= leadTime) {
        nivelRisco = 'RUPTURA_IMINENTE';
        // Redação humana exata requerida pelo usuário:
        // "Você provavelmente ficará sem este produto em 6 dias."
        mensagemDiagnostico = `Você provavelmente ficará sem este produto em ${diasCobertura} ${diasCobertura === 1 ? 'dia' : 'dias'}.`;
        qtdSugerida = Math.max(0, estoqueMax - estoqueAtual);
        capitalRuptura += estoqueAtual * (prod.custo || 0);
        totalRupturaIminente++;
      } else if (consumoDiario > 0 && diasCobertura <= (leadTime * 1.5)) {
        nivelRisco = 'ESTOQUE_CRITICO';
        mensagemDiagnostico = `Estoque em nível crítico: cobertura para apenas ${diasCobertura} dias (próximo do prazo de entrega do fornecedor de ${leadTime} dias).`;
        qtdSugerida = Math.max(0, estoqueMax - estoqueAtual);
        totalRupturaIminente++;
      } else if (diasCobertura >= 60 || (consumoDiario === 0 && estoqueAtual > 0)) {
        nivelRisco = 'EXCESSO_PARADO';
        // Redação humana exata requerida pelo usuário:
        // "Você tem estoque para aproximadamente 74 dias."
        const diasFormatados = diasCobertura === 999 ? 'mais de 180' : diasCobertura;
        mensagemDiagnostico = `Você tem estoque para aproximadamente ${diasFormatados} dias.`;
        qtdSugerida = 0;
        capitalParado += estoqueAtual * (prod.custo || 0);
        totalExcessoParado++;
      } else {
        nivelRisco = 'EQUILIBRADO';
        mensagemDiagnostico = `Estoque equilibrado para aproximadamente ${diasCobertura} dias de giro regular.`;
        qtdSugerida = 0;
        totalEquilibrados++;
      }

      const investimento = qtdSugerida * (prod.custo || 0);
      sugestaoInvestimento += investimento;

      const categoriaNome = prod.categoria_id ? (categoriesMap.get(prod.categoria_id) || 'Geral') : 'Geral';

      items.push({
        product_id: prod.id,
        sku: prod.sku,
        codigo_barras: prod.codigo_barras,
        nome: prod.nome,
        categoria_nome: categoriaNome,
        unidade: prod.unidade,
        custo_unitario: prod.custo || 0,
        preco_venda: prod.preco_venda || 0,
        estoque_atual: estoqueAtual,
        estoque_minimo: estoqueMin,
        estoque_maximo: estoqueMax,
        consumo_medio_diario: consumoDiario,
        lead_time_fornecedor_dias: leadTime,
        dias_cobertura: diasCobertura,
        nivel_risco: nivelRisco,
        mensagem_diagnostico: mensagemDiagnostico,
        quantidade_sugerida_compra: qtdSugerida,
        investimento_estimado: investimento,
        fornecedor_padrao_nome: supInfo?.supplierNome || 'Fornecedor Principal',
        fornecedor_padrao_id: supInfo?.supplierId
      });
    }

    // Ordenação padrão: Rupturas primeiro, depois excesso, depois equilibrados
    const priorityOrder: Record<ForecastRiskLevel, number> = {
      'RUPTURA_IMINENTE': 1,
      'ESTOQUE_CRITICO': 2,
      'EXCESSO_PARADO': 3,
      'EQUILIBRADO': 4
    };

    items.sort((a, b) => {
      const pDiff = priorityOrder[a.nivel_risco] - priorityOrder[b.nivel_risco];
      if (pDiff !== 0) return pDiff;
      return a.dias_cobertura - b.dias_cobertura;
    });

    // Filtros adicionais
    let filteredItems = items;

    if (filters?.nivel_risco && filters.nivel_risco !== 'TODOS') {
      filteredItems = filteredItems.filter(i => i.nivel_risco === filters.nivel_risco);
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      filteredItems = filteredItems.filter(i => 
        i.nome.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        (i.codigo_barras || '').toLowerCase().includes(q) ||
        i.categoria_nome.toLowerCase().includes(q)
      );
    }

    const summary: StockForecastSummary = {
      total_itens_avaliados: items.length,
      itens_ruptura_iminente: totalRupturaIminente,
      itens_excesso_parado: totalExcessoParado,
      itens_equilibrados: totalEquilibrados,
      capital_em_risco_ruptura: Number(capitalRuptura.toFixed(2)),
      capital_parado_excesso: Number(capitalParado.toFixed(2)),
      sugestao_total_investimento: Number(sugestaoInvestimento.toFixed(2))
    };

    return {
      summary,
      items: filteredItems
    };
  }

  /**
   * Garante a existência dos cenários demonstrativos exatos da Dor 5:
   * 1. Fita Adesiva Empacotamento 45x100m -> 150 un em estoque, consumo de 25 un/dia -> 6 dias de cobertura.
   *    Diagnóstico: "Você provavelmente ficará sem este produto em 6 dias."
   * 2. Chave Inglesa Ajustável Profissional 12 Pol -> 37 un em estoque, consumo de 0.5 un/dia -> 74 dias de cobertura.
   *    Diagnóstico: "Você tem estoque para aproximadamente 74 dias."
   */
  static seedDor5DemoScenario(orgId: string): { created: boolean } {
    const db = this.getDb();
    if (!db.products) db.products = [];
    if (!db.stock_balances) db.stock_balances = [];
    if (!db.stock_movements) db.stock_movements = [];
    if (!db.sales_orders) db.sales_orders = [];
    if (!db.sales_order_items) db.sales_order_items = [];
    if (!db.warehouses) db.warehouses = [];
    if (!db.warehouse_locations) db.warehouse_locations = [];

    let warehouse = db.warehouses.find(w => w.organization_id === orgId);
    if (!warehouse) {
      warehouse = {
        id: `wh-seed-${Date.now()}`,
        organization_id: orgId,
        nome: 'Depósito Central',
        codigo: 'DEP-01',
        tipo_deposito: 'FISICO',
        status: 'ATIVO',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      db.warehouses.push(warehouse);
    }

    let location = db.warehouse_locations.find(l => l.organization_id === orgId && l.warehouse_id === warehouse!.id);
    if (!location) {
      location = {
        id: `loc-seed-${Date.now()}`,
        organization_id: orgId,
        warehouse_id: warehouse.id,
        codigo: 'RUA-01-A',
        nome: 'Prateleira A1',
        tipo: 'armazenagem',
        status: 'ATIVO',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      db.warehouse_locations.push(location);
    }

    let createdAny = false;
    const now = new Date();

    // 1. PRODUTO COM 6 DIAS DE COBERTURA: Fita Adesiva Empacotamento 45x100m
    // Estoque: 150 un. Vendas nos últimos 30 dias: 750 un -> 25 un/dia -> 150 / 25 = 6 dias
    let prod6Dias = db.products.find(p => p.organization_id === orgId && p.sku === 'SUP-FIT-45100');
    if (!prod6Dias) {
      const newProd6: Product = {
        id: `prd-fita-adesiva-${Date.now()}`,
        organization_id: orgId,
        sku: 'SUP-FIT-45100',
        codigo_barras: '7891234567890',
        nome: 'Fita Adesiva Empacotamento 45mm x 100m Marrom',
        descricao: 'Fita adesiva acrílica para fechamento de caixas e embalagens comerciais',
        marca: 'Adere',
        unidade: 'UN',
        custo: 4.80,
        preco_venda: 9.90,
        estoque_minimo: 200,
        estoque_maximo: 800,
        status: 'ATIVO',
        created_at: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
        updated_at: new Date().toISOString()
      };
      db.products.push(newProd6);
      prod6Dias = newProd6;
      createdAny = true;

      // Saldo de 150 unidades
      db.stock_balances.push({
        id: `bal-fita-${Date.now()}`,
        organization_id: orgId,
        product_id: newProd6.id,
        warehouse_id: warehouse.id,
        location_id: location.id,
        quantity: 150,
        available_quantity: 150,
        reserved_quantity: 0,
        updated_at: new Date().toISOString()
      });

      // Simula saídas de vendas nos últimos 30 dias totalizando 750 unidades (25 un/dia)
      const orderId = `ped-simul-6d-${Date.now()}`;
      db.sales_orders.push({
        id: orderId,
        organization_id: orgId,
        order_number: 'PED-SUP-901',
        customer_id: 'cli-001',
        seller_id: 'usr-vendas',
        warehouse_id: warehouse.id,
        status: 'FINALIZADO',
        priority: 'NORMAL',
        order_date: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        subtotal: 7425,
        discount: 0,
        freight: 0,
        total: 7425,
        created_by: 'usr-vendas',
        created_at: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      });

      db.sales_order_items.push({
        id: `item-simul-6d-${Date.now()}`,
        organization_id: orgId,
        sales_order_id: orderId,
        product_id: newProd6.id,
        quantity: 750,
        unit_price: 9.90,
        discount: 0,
        subtotal: 7425,
        reserved_quantity: 0
      });
    }

    // 2. PRODUTO COM 74 DIAS DE COBERTURA: Chave Inglesa Ajustável Profissional 12 Pol
    // Estoque: 37 un. Vendas nos últimos 30 dias: 15 un -> 0.5 un/dia -> 37 / 0.5 = 74 dias
    let prod74Dias = db.products.find(p => p.organization_id === orgId && p.sku === 'FER-CHV-ING12');
    if (!prod74Dias) {
      const newProd74: Product = {
        id: `prd-chave-inglesa-${Date.now() + 1}`,
        organization_id: orgId,
        sku: 'FER-CHV-ING12',
        codigo_barras: '7899876543210',
        nome: 'Chave Inglesa Ajustável Profissional 12 Polegadas',
        descricao: 'Ferramenta forjada em cromo-vanádio com abertura regulável até 34mm',
        marca: 'Tramontina Pro',
        unidade: 'UN',
        custo: 58.00,
        preco_venda: 119.00,
        estoque_minimo: 10,
        estoque_maximo: 30,
        status: 'ATIVO',
        created_at: new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString(),
        updated_at: new Date().toISOString()
      };
      db.products.push(newProd74);
      prod74Dias = newProd74;
      createdAny = true;

      // Saldo de 37 unidades
      db.stock_balances.push({
        id: `bal-chave-${Date.now() + 1}`,
        organization_id: orgId,
        product_id: newProd74.id,
        warehouse_id: warehouse.id,
        location_id: location.id,
        quantity: 37,
        available_quantity: 37,
        reserved_quantity: 0,
        updated_at: new Date().toISOString()
      });

      // Simula saídas de vendas nos últimos 30 dias totalizando 15 unidades (0.5 un/dia)
      const orderId2 = `ped-simul-74d-${Date.now() + 1}`;
      db.sales_orders.push({
        id: orderId2,
        organization_id: orgId,
        order_number: 'PED-FER-442',
        customer_id: 'cli-002',
        seller_id: 'usr-vendas',
        warehouse_id: warehouse.id,
        status: 'FINALIZADO',
        priority: 'NORMAL',
        order_date: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        subtotal: 1785,
        discount: 0,
        freight: 0,
        total: 1785,
        created_by: 'usr-vendas',
        created_at: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      });

      db.sales_order_items.push({
        id: `item-simul-74d-${Date.now() + 1}`,
        organization_id: orgId,
        sales_order_id: orderId2,
        product_id: newProd74.id,
        quantity: 15,
        unit_price: 119.00,
        discount: 0,
        subtotal: 1785,
        reserved_quantity: 0
      });
    }

    if (createdAny) {
      this.saveDb();
    }

    return { created: createdAny };
  }
}
