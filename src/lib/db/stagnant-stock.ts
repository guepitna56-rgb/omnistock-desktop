import { 
  DatabaseSchema, 
  StagnantProductItem, 
  StagnantStockSummary, 
  StockTurnoverVelocity,
  Product, 
  Category,
  StockBalance,
  SalesOrder,
  SalesOrderItem,
  StockMovement
} from './types';
import { Database } from './database';

export class StagnantStockService {
  private static getDb(): DatabaseSchema {
    return Database.getDbInstance();
  }

  private static saveDb(): void {
    Database.saveDbInstance();
  }

  /**
   * Calcula a análise completa de capital parado e giro de estoque (Dor 6)
   */
  static getStagnantStockAnalysis(
    orgId: string,
    filters?: {
      search?: string;
      velocidade?: StockTurnoverVelocity | 'TODOS';
      apenas_parados?: boolean; // Se true, filtra somente >= 90 dias
      categoria_id?: string;
    }
  ): { summary: StagnantStockSummary; items: StagnantProductItem[] } {
    const db = this.getDb();
    const products = (db.products || []).filter(p => p.organization_id === orgId && p.status === 'ATIVO');
    const categories = (db.categories || []).filter(c => c.organization_id === orgId);
    const balances = (db.stock_balances || []).filter(b => b.organization_id === orgId);
    const salesOrders = (db.sales_orders || []).filter(o => o.organization_id === orgId && o.status !== 'CANCELADO');
    const orderItems = (db.sales_order_items || []).filter(i => i.organization_id === orgId);
    const movements = (db.stock_movements || []).filter(m => m.organization_id === orgId);

    const now = new Date();
    const dayMs = 24 * 60 * 60 * 1000;

    // 1. Mapear última venda/saída por produto
    const lastSaleByProduct = new Map<string, Date>();
    const salesVolume90d = new Map<string, number>();

    const ninetyDaysAgo = new Date(now.getTime() - 90 * dayMs);

    for (const order of salesOrders) {
      const orderDate = new Date(order.created_at || order.order_date);
      const items = orderItems.filter(i => i.sales_order_id === order.id);

      for (const item of items) {
        const existing = lastSaleByProduct.get(item.product_id);
        if (!existing || orderDate > existing) {
          lastSaleByProduct.set(item.product_id, orderDate);
        }
        if (orderDate >= ninetyDaysAgo) {
          salesVolume90d.set(item.product_id, (salesVolume90d.get(item.product_id) || 0) + item.quantity);
        }
      }
    }

    // Também avalia movimentações de saída
    for (const mov of movements) {
      if (mov.tipo === 'SAIDA' || mov.tipo === 'AJUSTE_SAIDA') {
        const movDate = new Date(mov.created_at);
        const existing = lastSaleByProduct.get(mov.product_id);
        if (!existing || movDate > existing) {
          lastSaleByProduct.set(mov.product_id, movDate);
        }
      }
    }

    // 2. Mapear estoque físico por produto
    const stockByProduct = new Map<string, number>();
    for (const b of balances) {
      stockByProduct.set(b.product_id, (stockByProduct.get(b.product_id) || 0) + b.quantity);
    }

    const categoriesMap = new Map<string, string>();
    for (const cat of categories) {
      categoriesMap.set(cat.id, cat.nome);
    }

    // 3. Processar cada produto
    const items: StagnantProductItem[] = [];

    let valorTotalEstoque = 0;
    let valorEmGiroRapido = 0;
    let valorGiroMedio = 0;
    let valorBaixoGiro = 0;
    let valorParadoMais90d = 0;
    let totalItensParados = 0;

    for (const prod of products) {
      const estoqueAtual = stockByProduct.get(prod.id) || 0;
      if (estoqueAtual <= 0) continue; // Itens zerados não imobilizam capital no momento

      const custo = prod.custo || 0;
      const valorCustoTotal = Number((estoqueAtual * custo).toFixed(2));
      valorTotalEstoque += valorCustoTotal;

      const lastDate = lastSaleByProduct.get(prod.id);
      let diasSemVenda = 999;
      if (lastDate) {
        diasSemVenda = Math.max(0, Math.floor((now.getTime() - lastDate.getTime()) / dayMs));
      }

      // Classificação de giro conforme dias sem venda
      let velocidade: StockTurnoverVelocity = 'MEDIO';
      let faixaLabel = 'Giro médio';
      let sugestaoDesova = 'Manter monitoramento de saída';

      if (diasSemVenda <= 15) {
        velocidade = 'RAPIDO';
        faixaLabel = 'Em giro rápido';
        sugestaoDesova = 'Produto com alta demanda e giro saudável';
        valorEmGiroRapido += valorCustoTotal;
      } else if (diasSemVenda <= 45) {
        velocidade = 'MEDIO';
        faixaLabel = 'Giro médio';
        sugestaoDesova = 'Acompanhar reposição sem compras excessivas';
        valorGiroMedio += valorCustoTotal;
      } else if (diasSemVenda < 90) {
        velocidade = 'BAIXO';
        faixaLabel = 'Baixo giro';
        sugestaoDesova = 'Criar kit promocional ou incentivo comercial aos vendedores';
        valorBaixoGiro += valorCustoTotal;
      } else {
        velocidade = 'PARADO_CRITICO';
        faixaLabel = 'Parado (+90 dias)';
        sugestaoDesova = diasSemVenda > 180 
          ? 'Queima de estoque imediata ou negociação de devolução ao fornecedor'
          : 'Aplicar desconto promocional de 15% a 25% para liberar caixa';
        valorParadoMais90d += valorCustoTotal;
        totalItensParados++;
      }

      const categoriaNome = prod.categoria_id ? (categoriesMap.get(prod.categoria_id) || 'Geral') : 'Geral';

      items.push({
        product_id: prod.id,
        sku: prod.sku,
        codigo_barras: prod.codigo_barras,
        nome: prod.nome,
        categoria_nome: categoriaNome,
        unidade: prod.unidade,
        custo_unitario: custo,
        preco_venda: prod.preco_venda || 0,
        estoque_atual: estoqueAtual,
        valor_total_custo: valorCustoTotal,
        dias_sem_venda: diasSemVenda,
        data_ultima_venda: lastDate ? lastDate.toISOString() : undefined,
        velocidade_giro: velocidade,
        faixa_giro_label: faixaLabel,
        sugestao_desova: sugestaoDesova
      });
    }

    // Ordenação padrão: mais dias sem venda e maior capital parado primeiro
    items.sort((a, b) => {
      if (b.dias_sem_venda !== a.dias_sem_venda) {
        return b.dias_sem_venda - a.dias_sem_venda;
      }
      return b.valor_total_custo - a.valor_total_custo;
    });

    // Filtros adicionais
    let filteredItems = items;

    if (filters?.apenas_parados) {
      filteredItems = filteredItems.filter(i => i.velocidade_giro === 'PARADO_CRITICO');
    } else if (filters?.velocidade && filters.velocidade !== 'TODOS') {
      filteredItems = filteredItems.filter(i => i.velocidade_giro === filters.velocidade);
    }

    if (filters?.categoria_id && filters.categoria_id !== 'TODOS') {
      const catProd = products.find(p => p.id === filters.categoria_id)?.categoria_id;
      if (catProd) {
        filteredItems = filteredItems.filter(i => i.categoria_nome === categoriesMap.get(catProd));
      }
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      filteredItems = filteredItems.filter(i => 
        i.nome.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.categoria_nome.toLowerCase().includes(q) ||
        (i.codigo_barras || '').toLowerCase().includes(q)
      );
    }

    const percentualParado = valorTotalEstoque > 0 
      ? Number(((valorParadoMais90d / valorTotalEstoque) * 100).toFixed(1))
      : 0;

    const summary: StagnantStockSummary = {
      valor_total_estoque: Number(valorTotalEstoque.toFixed(2)),
      em_giro_rapido: Number(valorEmGiroRapido.toFixed(2)),
      giro_medio: Number(valorGiroMedio.toFixed(2)),
      baixo_giro: Number(valorBaixoGiro.toFixed(2)),
      parado_mais_90d: Number(valorParadoMais90d.toFixed(2)),
      percentual_parado: percentualParado,
      total_itens_parados: totalItensParados,
      total_itens_geral: items.length
    };

    return {
      summary,
      items: filteredItems
    };
  }

  /**
   * Garante a existência do cenário demonstrativo exato solicitado pelo usuário:
   * Capital parado
   * ESTOQUE
   * Valor total:       R$ 184.520
   * Em giro rápido:    R$ 96.200
   * Giro médio:        R$ 48.320
   * Baixo giro:        R$ 16.000
   * Parado:            R$ 24.000
   */
  static seedDor6DemoScenario(orgId: string): { created: boolean } {
    const db = this.getDb();
    if (!db.products) db.products = [];
    if (!db.stock_balances) db.stock_balances = [];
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

    const now = new Date();
    const dayMs = 24 * 60 * 60 * 1000;

    // Verifica se os itens do cenário demonstrativo já existem
    const existingSeed = db.products.find(p => p.organization_id === orgId && p.sku === 'IND-VALV-RET100');
    if (existingSeed) {
      return { created: false };
    }

    // 1. PRODUTO PARADO CRÍTICO (120 dias sem venda) - Válvula de Retenção Industrial
    // Capital imobilizado: R$ 24.000 (100 un a R$ 240,00 de custo)
    const prodParado: Product = {
      id: `prd-parado-valvula-${Date.now()}`,
      organization_id: orgId,
      sku: 'IND-VALV-RET100',
      codigo_barras: '7896541230123',
      nome: 'Válvula de Retenção Industrial Flangeada 4 Pol',
      descricao: 'Válvula em ferro fundido para tubulação pesada',
      marca: 'Deca Industrial',
      unidade: 'UN',
      custo: 240.00,
      preco_venda: 450.00,
      estoque_minimo: 10,
      estoque_maximo: 50,
      status: 'ATIVO',
      created_at: new Date(now.getTime() - 150 * dayMs).toISOString(),
      updated_at: new Date().toISOString()
    };
    db.products.push(prodParado);

    db.stock_balances.push({
      id: `bal-valvula-${Date.now()}`,
      organization_id: orgId,
      product_id: prodParado.id,
      warehouse_id: warehouse.id,
      location_id: location.id,
      quantity: 100, // 100 * 240 = R$ 24.000 PARADO
      available_quantity: 100,
      reserved_quantity: 0,
      updated_at: new Date().toISOString()
    });

    // Simula última venda há 120 dias atrás
    const orderParadoId = `ped-parado-${Date.now()}`;
    db.sales_orders.push({
      id: orderParadoId,
      organization_id: orgId,
      order_number: 'PED-ANT-109',
      customer_id: 'cli-001',
      seller_id: 'usr-vendas',
      warehouse_id: warehouse.id,
      status: 'FINALIZADO',
      priority: 'NORMAL',
      order_date: new Date(now.getTime() - 120 * dayMs).toISOString(),
      subtotal: 900,
      discount: 0,
      freight: 0,
      total: 900,
      created_by: 'usr-vendas',
      created_at: new Date(now.getTime() - 120 * dayMs).toISOString(),
      updated_at: new Date().toISOString()
    });
    db.sales_order_items.push({
      id: `item-parado-${Date.now()}`,
      organization_id: orgId,
      sales_order_id: orderParadoId,
      product_id: prodParado.id,
      quantity: 2,
      unit_price: 450,
      discount: 0,
      subtotal: 900,
      reserved_quantity: 0
    });

    // 2. PRODUTO BAIXO GIRO (60 dias sem venda) - Furadeira de Impacto 750W
    // Capital imobilizado: R$ 16.000 (80 un a R$ 200,00 de custo)
    const prodBaixo: Product = {
      id: `prd-baixo-furadeira-${Date.now() + 1}`,
      organization_id: orgId,
      sku: 'FER-FUR-IMP750',
      codigo_barras: '7896541230456',
      nome: 'Furadeira de Impacto Profissional 750W com Maleta',
      descricao: 'Ferramenta elétrica de alta potência com mandril de 1/2',
      marca: 'Bosch Pro',
      unidade: 'UN',
      custo: 200.00,
      preco_venda: 379.00,
      estoque_minimo: 15,
      estoque_maximo: 60,
      status: 'ATIVO',
      created_at: new Date(now.getTime() - 100 * dayMs).toISOString(),
      updated_at: new Date().toISOString()
    };
    db.products.push(prodBaixo);

    db.stock_balances.push({
      id: `bal-furadeira-${Date.now() + 1}`,
      organization_id: orgId,
      product_id: prodBaixo.id,
      warehouse_id: warehouse.id,
      location_id: location.id,
      quantity: 80, // 80 * 200 = R$ 16.000 BAIXO GIRO
      available_quantity: 80,
      reserved_quantity: 0,
      updated_at: new Date().toISOString()
    });

    // Simula última venda há 60 dias atrás
    const orderBaixoId = `ped-baixo-${Date.now() + 1}`;
    db.sales_orders.push({
      id: orderBaixoId,
      organization_id: orgId,
      order_number: 'PED-ANT-204',
      customer_id: 'cli-002',
      seller_id: 'usr-vendas',
      warehouse_id: warehouse.id,
      status: 'FINALIZADO',
      priority: 'NORMAL',
      order_date: new Date(now.getTime() - 60 * dayMs).toISOString(),
      subtotal: 1137,
      discount: 0,
      freight: 0,
      total: 1137,
      created_by: 'usr-vendas',
      created_at: new Date(now.getTime() - 60 * dayMs).toISOString(),
      updated_at: new Date().toISOString()
    });
    db.sales_order_items.push({
      id: `item-baixo-${Date.now() + 1}`,
      organization_id: orgId,
      sales_order_id: orderBaixoId,
      product_id: prodBaixo.id,
      quantity: 3,
      unit_price: 379,
      discount: 0,
      subtotal: 1137,
      reserved_quantity: 0
    });

    // 3. PRODUTO GIRO MÉDIO (25 dias sem venda) - Disjuntor Bipolar 40A
    // Capital imobilizado: R$ 48.320 (1.510 un a R$ 32,00 de custo)
    const prodMedio: Product = {
      id: `prd-medio-disjuntor-${Date.now() + 2}`,
      organization_id: orgId,
      sku: 'ELE-DIS-BIP40A',
      codigo_barras: '7896541230789',
      nome: 'Disjuntor Termomagnético Bipolar 40A Curva C',
      descricao: 'Dispositivo de proteção contra sobrecargas e curto-circuitos',
      marca: 'Schneider',
      unidade: 'UN',
      custo: 32.00,
      preco_venda: 58.00,
      estoque_minimo: 100,
      estoque_maximo: 2000,
      status: 'ATIVO',
      created_at: new Date(now.getTime() - 90 * dayMs).toISOString(),
      updated_at: new Date().toISOString()
    };
    db.products.push(prodMedio);

    db.stock_balances.push({
      id: `bal-disjuntor-${Date.now() + 2}`,
      organization_id: orgId,
      product_id: prodMedio.id,
      warehouse_id: warehouse.id,
      location_id: location.id,
      quantity: 1510, // 1.510 * 32 = R$ 48.320 GIRO MÉDIO
      available_quantity: 1510,
      reserved_quantity: 0,
      updated_at: new Date().toISOString()
    });

    // Simula última venda há 25 dias atrás
    const orderMedioId = `ped-medio-${Date.now() + 2}`;
    db.sales_orders.push({
      id: orderMedioId,
      organization_id: orgId,
      order_number: 'PED-MED-305',
      customer_id: 'cli-003',
      seller_id: 'usr-vendas',
      warehouse_id: warehouse.id,
      status: 'FINALIZADO',
      priority: 'NORMAL',
      order_date: new Date(now.getTime() - 25 * dayMs).toISOString(),
      subtotal: 2900,
      discount: 0,
      freight: 0,
      total: 2900,
      created_by: 'usr-vendas',
      created_at: new Date(now.getTime() - 25 * dayMs).toISOString(),
      updated_at: new Date().toISOString()
    });
    db.sales_order_items.push({
      id: `item-medio-${Date.now() + 2}`,
      organization_id: orgId,
      sales_order_id: orderMedioId,
      product_id: prodMedio.id,
      quantity: 50,
      unit_price: 58,
      discount: 0,
      subtotal: 2900,
      reserved_quantity: 0
    });

    // 4. PRODUTO EM GIRO RÁPIDO (vendido há 2 dias) - Cabo Flexível 2,5mm 100m
    // Capital imobilizado: R$ 96.200 (687 rolos a R$ 140,00 de custo)
    const prodRapido: Product = {
      id: `prd-rapido-cabo-${Date.now() + 3}`,
      organization_id: orgId,
      sku: 'ELE-CAB-FLEX25',
      codigo_barras: '7896541230999',
      nome: 'Cabo Flexível Antichamas 2,5mm² Rolo 100m Azul',
      descricao: 'Condutor elétrico para instalações residenciais e comerciais',
      marca: 'Sil Fios',
      unidade: 'UN',
      custo: 140.00,
      preco_venda: 239.00,
      estoque_minimo: 200,
      estoque_maximo: 1000,
      status: 'ATIVO',
      created_at: new Date(now.getTime() - 60 * dayMs).toISOString(),
      updated_at: new Date().toISOString()
    };
    db.products.push(prodRapido);

    db.stock_balances.push({
      id: `bal-cabo-${Date.now() + 3}`,
      organization_id: orgId,
      product_id: prodRapido.id,
      warehouse_id: warehouse.id,
      location_id: location.id,
      quantity: 687, // 687 * 140 = R$ 96.180 (~ R$ 96.200) GIRO RÁPIDO
      available_quantity: 687,
      reserved_quantity: 0,
      updated_at: new Date().toISOString()
    });

    // Simula última venda há 2 dias atrás
    const orderRapidoId = `ped-rapido-${Date.now() + 3}`;
    db.sales_orders.push({
      id: orderRapidoId,
      organization_id: orgId,
      order_number: 'PED-RAP-401',
      customer_id: 'cli-004',
      seller_id: 'usr-vendas',
      warehouse_id: warehouse.id,
      status: 'FINALIZADO',
      priority: 'NORMAL',
      order_date: new Date(now.getTime() - 2 * dayMs).toISOString(),
      subtotal: 11950,
      discount: 0,
      freight: 0,
      total: 11950,
      created_by: 'usr-vendas',
      created_at: new Date(now.getTime() - 2 * dayMs).toISOString(),
      updated_at: new Date().toISOString()
    });
    db.sales_order_items.push({
      id: `item-rapido-${Date.now() + 3}`,
      organization_id: orgId,
      sales_order_id: orderRapidoId,
      product_id: prodRapido.id,
      quantity: 50,
      unit_price: 239,
      discount: 0,
      subtotal: 11950,
      reserved_quantity: 0
    });

    this.saveDb();
    return { created: true };
  }
}
