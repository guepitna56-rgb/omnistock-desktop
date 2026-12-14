import { 
  DatabaseSchema, 
  MovementAuditCard, 
  StockMovement, 
  Product,
  Warehouse,
  WarehouseLocation,
  User 
} from './types';
import { Database } from './database';

export class StockAuditTimelineService {
  private static getDb(): DatabaseSchema {
    return Database.getDbInstance();
  }

  private static saveDb(): void {
    Database.saveDbInstance();
  }

  /**
   * Converte tipo interno e motivo para descrição amigável de fácil entendimento:
   * Ex: "Saída para venda", "Ajuste de estoque", "Entrada de compra"
   */
  public static formatOperationLabel(mov: StockMovement): { label: string; sinal: '+' | '-' } {
    const tipo = mov.tipo;
    const motivoLower = (mov.motivo || '').toLowerCase();
    const obsLower = (mov.observacao || '').toLowerCase();

    // Determina sinal
    const isEntrada = tipo === 'ENTRADA' || tipo === 'AJUSTE_ENTRADA' ||
      (tipo === 'INVENTARIO' && mov.saldo_posterior >= mov.saldo_anterior) ||
      (tipo === 'TRANSFERENCIA' && mov.saldo_posterior >= mov.saldo_anterior);
    const sinal: '+' | '-' = isEntrada ? '+' : '-';

    // Rótulos claros conforme solicitado
    if (motivoLower.includes('venda') || obsLower.includes('venda') || mov.referencia?.startsWith('PED-') || mov.referencia?.startsWith('VND-')) {
      return { label: 'Saída para venda', sinal: '-' };
    }

    if (motivoLower.includes('compra') || obsLower.includes('compra') || mov.referencia?.startsWith('PED_COMPRA') || mov.referencia?.startsWith('NF-')) {
      return { label: 'Entrada de compra', sinal: '+' };
    }

    if (tipo === 'INVENTARIO' || motivoLower.includes('inventário') || motivoLower.includes('inventario') || motivoLower.includes('contagem')) {
      return { label: 'Ajuste de inventário', sinal };
    }

    if (motivoLower.includes('ajuste') || obsLower.includes('ajuste') || tipo === 'AJUSTE_ENTRADA' || tipo === 'AJUSTE_SAIDA') {
      return { label: 'Ajuste de estoque', sinal };
    }

    if (tipo === 'TRANSFERENCIA' || motivoLower.includes('transferência') || motivoLower.includes('transferencia')) {
      return { label: sinal === '+' ? 'Entrada por transferência' : 'Saída por transferência', sinal };
    }

    if (tipo === 'ENTRADA') return { label: 'Entrada de estoque', sinal: '+' };
    if (tipo === 'SAIDA') return { label: 'Saída de estoque', sinal: '-' };

    return { label: mov.motivo || 'Movimentação de estoque', sinal };
  }

  /**
   * Formata timestamp para formato brasileiro e compacto:
   * Ex: "08/10 09:42" e "09:42"
   */
  public static formatMovementDate(isoDate: string): { dataFormatada: string; horaFormatada: string } {
    try {
      const d = new Date(isoDate);
      if (isNaN(d.getTime())) {
        return { dataFormatada: 'Data não informada', horaFormatada: '--:--' };
      }
      
      const dia = String(d.getDate()).padStart(2, '0');
      const mes = String(d.getMonth() + 1).padStart(2, '0');
      const horas = String(d.getHours()).padStart(2, '0');
      const minutos = String(d.getMinutes()).padStart(2, '0');

      return {
        dataFormatada: `${dia}/${mes} ${horas}:${minutos}`,
        horaFormatada: `${horas}:${minutos}`
      };
    } catch {
      return { dataFormatada: 'Data não informada', horaFormatada: '--:--' };
    }
  }

  /**
   * Mapeia movimentação bruta para card auditável com quem mexeu e impacto
   */
  private static mapToAuditCard(
    mov: StockMovement,
    productsMap: Map<string, Product>,
    warehousesMap: Map<string, Warehouse>,
    locationsMap: Map<string, WarehouseLocation>,
    usersMap: Map<string, User>
  ): MovementAuditCard {
    const prod = productsMap.get(mov.product_id);
    const wh = warehousesMap.get(mov.warehouse_id);
    const loc = mov.location_id ? locationsMap.get(mov.location_id) : undefined;
    const user = mov.user_id ? usersMap.get(mov.user_id) : undefined;

    const { label, sinal } = this.formatOperationLabel(mov);
    const { dataFormatada, horaFormatada } = this.formatMovementDate(mov.created_at);

    // Prioriza o nome salvo na movimentação, ou busca no usuário, ou fallback
    let operadorNome = mov.user_nome || user?.nome || 'Operador não identificado';
    // Se tiver nome completo (ex: "João da Silva"), pode exibir amigável
    if (operadorNome.includes(' ')) {
      const partes = operadorNome.split(' ');
      operadorNome = `${partes[0]} ${partes[partes.length - 1]}`;
    }

    return {
      id: mov.id,
      product_id: mov.product_id,
      product_nome: prod?.nome || 'Produto não encontrado',
      sku: prod?.sku || '---',
      unidade: prod?.unidade || 'UN',
      data_hora: mov.created_at,
      data_formatada: dataFormatada,
      hora_formatada: horaFormatada,
      quantidade: mov.quantidade,
      sinal: sinal,
      saldo_anterior: mov.saldo_anterior ?? 0,
      saldo_posterior: mov.saldo_posterior ?? (sinal === '+' ? (mov.saldo_anterior || 0) + mov.quantidade : (mov.saldo_anterior || 0) - mov.quantidade),
      operacao_label: label,
      tipo_movimento: mov.tipo,
      responsavel_nome: operadorNome,
      responsavel_id: mov.user_id || 'system',
      deposito_nome: wh?.nome || 'Depósito Principal',
      localizacao_codigo: loc?.codigo || 'GERAL',
      referencia: mov.referencia,
      observacao: mov.observacao || mov.motivo
    };
  }

  /**
   * Obtém a linha do tempo completa de movimentações de um produto específico
   */
  static getProductMovementTimeline(
    orgId: string,
    productId: string,
    filters?: {
      dateFrom?: string;
      dateTo?: string;
      userId?: string;
      tipo?: string;
    }
  ): {
    product: Product | null;
    timeline: MovementAuditCard[];
    summary: {
      total_entradas: number;
      total_saidas: number;
      saldo_atual: number;
      operacoes_count: number;
      ultimo_responsavel?: string;
      ultima_movimentacao?: string;
    };
  } {
    const db = this.getDb();
    const product = (db.products || []).find(p => p.id === productId && p.organization_id === orgId) || null;

    let movements = (db.stock_movements || []).filter(m => m.organization_id === orgId && m.product_id === productId);

    if (filters?.userId && filters.userId !== 'TODOS') {
      movements = movements.filter(m => m.user_id === filters.userId || m.user_nome === filters.userId);
    }

    if (filters?.tipo && filters.tipo !== 'TODOS') {
      movements = movements.filter(m => m.tipo === filters.tipo);
    }

    if (filters?.dateFrom) {
      const fromTime = new Date(filters.dateFrom).getTime();
      movements = movements.filter(m => new Date(m.created_at).getTime() >= fromTime);
    }

    if (filters?.dateTo) {
      const toTime = new Date(filters.dateTo).setHours(23, 59, 59, 999);
      movements = movements.filter(m => new Date(m.created_at).getTime() <= toTime);
    }

    // Ordenar por data decrescente (mais recente primeiro)
    movements.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // Mapeamentos para performance O(1)
    const productsMap = new Map<string, Product>();
    if (product) productsMap.set(product.id, product);

    const warehousesMap = new Map<string, Warehouse>();
    (db.warehouses || []).filter(w => w.organization_id === orgId).forEach(w => warehousesMap.set(w.id, w));

    const locationsMap = new Map<string, WarehouseLocation>();
    (db.warehouse_locations || []).filter(l => l.organization_id === orgId).forEach(l => locationsMap.set(l.id, l));

    const usersMap = new Map<string, User>();
    (db.users || []).forEach(u => usersMap.set(u.id, u));

    const timeline = movements.map(m => this.mapToAuditCard(m, productsMap, warehousesMap, locationsMap, usersMap));

    // Cálculos de resumo
    let totalEntradas = 0;
    let totalSaidas = 0;
    for (const card of timeline) {
      if (card.sinal === '+') totalEntradas += card.quantidade;
      else totalSaidas += card.quantidade;
    }

    // Saldo atual
    const balances = (db.stock_balances || []).filter(b => b.organization_id === orgId && b.product_id === productId);
    const saldoAtual = balances.reduce((acc, b) => acc + b.quantity, 0);

    return {
      product,
      timeline,
      summary: {
        total_entradas: totalEntradas,
        total_saidas: totalSaidas,
        saldo_atual: saldoAtual,
        operacoes_count: timeline.length,
        ultimo_responsavel: timeline[0]?.responsavel_nome,
        ultima_movimentacao: timeline[0]?.data_formatada
      }
    };
  }

  /**
   * Extrato global de auditoria "Quem mexeu no estoque?" com filtros por operador, produto e período
   */
  static getRecentMovementsAudit(
    orgId: string,
    filters?: {
      search?: string;
      userId?: string;
      productId?: string;
      tipo?: string;
      dateFrom?: string;
      dateTo?: string;
      limit?: number;
    }
  ): {
    timeline: MovementAuditCard[];
    total: number;
    operadores: { id: string; nome: string; count: number }[];
    produtos: { id: string; nome: string; sku: string }[];
  } {
    const db = this.getDb();
    let movements = (db.stock_movements || []).filter(m => m.organization_id === orgId);

    // Mapeamentos
    const productsMap = new Map<string, Product>();
    (db.products || []).filter(p => p.organization_id === orgId).forEach(p => productsMap.set(p.id, p));

    const warehousesMap = new Map<string, Warehouse>();
    (db.warehouses || []).filter(w => w.organization_id === orgId).forEach(w => warehousesMap.set(w.id, w));

    const locationsMap = new Map<string, WarehouseLocation>();
    (db.warehouse_locations || []).filter(l => l.organization_id === orgId).forEach(l => locationsMap.set(l.id, l));

    const usersMap = new Map<string, User>();
    (db.users || []).forEach(u => usersMap.set(u.id, u));

    // Filtros
    if (filters?.productId && filters.productId !== 'TODOS') {
      movements = movements.filter(m => m.product_id === filters.productId);
    }

    if (filters?.userId && filters.userId !== 'TODOS') {
      movements = movements.filter(m => m.user_id === filters.userId || m.user_nome === filters.userId);
    }

    if (filters?.tipo && filters.tipo !== 'TODOS') {
      movements = movements.filter(m => m.tipo === filters.tipo);
    }

    if (filters?.dateFrom) {
      const fromTime = new Date(filters.dateFrom).getTime();
      movements = movements.filter(m => new Date(m.created_at).getTime() >= fromTime);
    }

    if (filters?.dateTo) {
      const toTime = new Date(filters.dateTo).setHours(23, 59, 59, 999);
      movements = movements.filter(m => new Date(m.created_at).getTime() <= toTime);
    }

    // Busca por termo (nome do produto, sku ou operador)
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      movements = movements.filter(m => {
        const prod = productsMap.get(m.product_id);
        const userNome = m.user_nome || usersMap.get(m.user_id)?.nome || '';
        return (
          prod?.nome.toLowerCase().includes(q) ||
          prod?.sku.toLowerCase().includes(q) ||
          userNome.toLowerCase().includes(q) ||
          (m.motivo || '').toLowerCase().includes(q) ||
          (m.observacao || '').toLowerCase().includes(q) ||
          (m.referencia || '').toLowerCase().includes(q)
        );
      });
    }

    // Ordenação decrescente por data
    movements.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const total = movements.length;

    // Paginação ou limite
    const limit = filters?.limit || 50;
    const paginatedMovements = movements.slice(0, limit);

    const timeline = paginatedMovements.map(m => this.mapToAuditCard(m, productsMap, warehousesMap, locationsMap, usersMap));

    // Lista consolidada de operadores presentes no histórico da organização
    const operadorCountMap = new Map<string, { nome: string; count: number }>();
    (db.stock_movements || [])
      .filter(m => m.organization_id === orgId)
      .forEach(m => {
        const userId = m.user_id || 'system';
        const userNome = m.user_nome || usersMap.get(m.user_id)?.nome || 'Operador';
        const current = operadorCountMap.get(userId) || { nome: userNome, count: 0 };
        current.count += 1;
        operadorCountMap.set(userId, current);
      });

    const operadores = Array.from(operadorCountMap.entries()).map(([id, info]) => ({
      id,
      nome: info.nome,
      count: info.count
    })).sort((a, b) => b.count - a.count);

    // Lista de produtos ativos para seleção rápida
    const produtos = Array.from(productsMap.values()).map(p => ({
      id: p.id,
      nome: p.nome,
      sku: p.sku
    })).sort((a, b) => a.nome.localeCompare(b.nome));

    return {
      timeline,
      total,
      operadores,
      produtos
    };
  }

  /**
   * Garante a existência do cenário demonstrativo solicitado pelo usuário:
   * PRODUTO: Parafuso 8mm
   * Histórico:
   * - 08/10 09:42: -20 unidades, Saída para venda, João
   * - 08/10 10:13: -10 unidades, Ajuste de estoque, Carlos
   * - 08/10 11:05: +50 unidades, Entrada de compra, Marcos
   */
  static seedDor4DemoScenario(orgId: string): { product: Product; created: boolean } {
    const db = this.getDb();
    if (!db.products) db.products = [];
    if (!db.stock_movements) db.stock_movements = [];
    if (!db.stock_balances) db.stock_balances = [];
    if (!db.warehouses) db.warehouses = [];
    if (!db.warehouse_locations) db.warehouse_locations = [];

    // Depósito e Local padrão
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

    // Busca ou cria o produto "Parafuso 8mm"
    let product = db.products.find(p => 
      p.organization_id === orgId && 
      p.nome.toLowerCase().includes('parafuso 8mm')
    );

    let created = false;
    if (!product) {
      const now = new Date();
      product = {
        id: `prd-parafuso-${Date.now()}`,
        organization_id: orgId,
        sku: 'FIX-PAR-8MM',
        codigo_barras: '7898521479632',
        nome: 'Parafuso 8mm',
        descricao: 'Parafuso Sextavado de Aço Carbono 8mm x 50mm para fixação pesada',
        marca: 'Ciser',
        unidade: 'UN',
        custo: 0.85,
        preco_venda: 2.20,
        estoque_minimo: 50,
        estoque_maximo: 500,
        status: 'ATIVO',
        created_at: new Date(now.getFullYear(), 9, 7, 8, 0, 0).toISOString(),
        updated_at: new Date().toISOString()
      };
      db.products.push(product);
      created = true;
    }

    // Verifica se já existem as 3 movimentações demonstrativas para não duplicar
    const existingMovs = db.stock_movements.filter(m => m.organization_id === orgId && m.product_id === product!.id);
    if (existingMovs.length < 3) {
      const currentYear = new Date().getFullYear();
      
      // Cenário exato:
      // Segunda-feira inicial: 150 unidades
      // 08/10 09:42: -20 unidades, Saída para venda, João (saldo vai de 150 para 130)
      // 08/10 10:13: -10 unidades, Ajuste de estoque, Carlos (saldo vai de 130 para 120)
      // 08/10 11:05: +50 unidades, Entrada de compra, Marcos (saldo vai de 120 para 170)
      
      const mov1: StockMovement = {
        id: `mov-demo-joao-${Date.now()}`,
        organization_id: orgId,
        product_id: product.id,
        warehouse_id: warehouse.id,
        location_id: location.id,
        tipo: 'SAIDA',
        quantidade: 20,
        saldo_anterior: 150,
        saldo_posterior: 130,
        referencia: 'PED-VND-4089',
        motivo: 'Saída para venda',
        observacao: 'Faturamento de balcão pedido #4089',
        user_id: 'usr-joao',
        user_nome: 'João',
        created_at: new Date(currentYear, 9, 8, 9, 42, 0).toISOString() // 08/10 09:42
      };

      const mov2: StockMovement = {
        id: `mov-demo-carlos-${Date.now() + 1}`,
        organization_id: orgId,
        product_id: product.id,
        warehouse_id: warehouse.id,
        location_id: location.id,
        tipo: 'AJUSTE_SAIDA',
        quantidade: 10,
        saldo_anterior: 130,
        saldo_posterior: 120,
        referencia: 'AJU-2026-042',
        motivo: 'Ajuste de estoque',
        observacao: 'Ajuste operacional - avaria identificada na caixa',
        user_id: 'usr-carlos',
        user_nome: 'Carlos',
        created_at: new Date(currentYear, 9, 8, 10, 13, 0).toISOString() // 08/10 10:13
      };

      const mov3: StockMovement = {
        id: `mov-demo-marcos-${Date.now() + 2}`,
        organization_id: orgId,
        product_id: product.id,
        warehouse_id: warehouse.id,
        location_id: location.id,
        tipo: 'ENTRADA',
        quantidade: 50,
        saldo_anterior: 120,
        saldo_posterior: 170,
        referencia: 'NF-COMPRA-88912',
        motivo: 'Entrada de compra',
        observacao: 'Recebimento de compra NF-e 88912 - Fornecedor Parafusos Brasil',
        user_id: 'usr-marcos',
        user_nome: 'Marcos',
        created_at: new Date(currentYear, 9, 8, 11, 5, 0).toISOString() // 08/10 11:05
      };

      db.stock_movements.push(mov1, mov2, mov3);

      // Atualiza saldo físico para 170
      let balance = db.stock_balances.find(b => 
        b.organization_id === orgId && 
        b.product_id === product!.id && 
        b.warehouse_id === warehouse!.id
      );

      if (balance) {
        balance.quantity = 170;
        balance.updated_at = new Date().toISOString();
      } else {
        db.stock_balances.push({
          id: `bal-seed-${Date.now()}`,
          organization_id: orgId,
          product_id: product.id,
          warehouse_id: warehouse.id,
          location_id: location.id,
          quantity: 170,
          available_quantity: 170,
          reserved_quantity: 0,
          updated_at: new Date().toISOString()
        });
      }

      this.saveDb();
    }

    return { product, created };
  }
}
