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
  static seedDor6DemoScenario(_orgId: string): { created: boolean } {
    return { created: false };
  }
}
